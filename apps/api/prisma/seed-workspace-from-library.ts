/**
 * Loads real RFP packages from RFP_LIBRARY_ROOT into the workspace document store.
 * Run via prisma/seed.ts after org + admin exist.
 */
import * as fs from 'fs/promises';
import * as path from 'path';
import { Prisma, PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { extractUploadText } from '../src/common/utils/extract-upload-text';
import {
  heuristicRequirementsFromText,
  parseExcelBuffer,
  type ParsedRequirementRow,
} from '../src/modules/workspace/ingest/spreadsheet.parser';
import { calculateRfpProgress } from '../src/modules/workspace/core/rfp-progress.calculator';

function expandDenseRequirements(
  rows: ParsedRequirementRow[],
): ParsedRequirementRow[] {
  const out: ParsedRequirementRow[] = [];
  for (const row of rows) {
    const text = String(row.text ?? '').trim();
    if (text.length < 2200) {
      out.push(row);
      continue;
    }
    const parts = text
      .split(/(?=\b\d+\.\d+(?:\.\d+)?\.?\s)/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 20);
    if (parts.length <= 1) {
      out.push(row);
      continue;
    }
    parts.forEach((part, i) => {
      out.push({
        ...row,
        ref: row.ref ? `${row.ref}.${i + 1}` : '',
        text: part,
        row: (row.row ?? 0) + i,
      });
    });
  }
  return out;
}

const RFPS_COLLECTION = 'rfps';

type SeedRfpSpec = {
  buyer: string;
  title: string;
  tenderNo?: string;
  dueDate: string;
  summary: string;
  deal?: Record<string, unknown>;
  files: string[];
  stage?: string;
};

const DEAL_SPECS: SeedRfpSpec[] = [
  {
    buyer: 'Partner — Cameroon retail bank',
    title: 'CMR Bank partner capability brief (XpediOo response)',
    tenderNo: 'PARTNER-CMR-2026',
    dueDate: '2026-04-15',
    summary:
      'Partner-led pre-RFP brief: ITSM, ITAM, and service desk footprint for a Cameroon bank opportunity.',
    deal: { sourceType: 'Partner', sourceName: 'Regional SI partner' },
    files: [
      'Cameroon Bank (Partner Brief)/CMR_Bank_Partner_Brief_XpediOo_Response_FINAL.docx',
      'Cameroon Bank (Partner Brief)/RFP Documents/Partner_Capability_Assessment_Brief.docx',
      'Cameroon Bank (Partner Brief)/CMR_Bank_XpediOo_Capability_Matrix_DRAFT.xlsx',
    ],
  },
  {
    buyer: 'Circana',
    title: 'ITSM and ITAM RFP 2026',
    tenderNo: 'CIR-ITSM-2026',
    dueDate: '2026-09-08',
    summary: 'Enterprise ITSM + ITAM renewal — compliance matrix and narrative responses.',
    deal: { sourceType: 'Direct', sourceName: 'Circana procurement' },
    files: [
      'Circana/ITSM and ITAM RFP_2026_v4_FINAL.docx',
      'Circana/Circana_RFP_Filled_7July26_Final.xlsx',
    ],
  },
  {
    buyer: 'Government of Goa — SOC',
    title: 'IT service management platform (Goa SOC 18.3)',
    tenderNo: 'GOA-SOC-18.3',
    dueDate: '2026-06-30',
    summary: 'State SOC platform RFP — ITSM module among infrastructure lots.',
    deal: { sourceType: 'Government', sourceName: 'Goa SOC' },
    files: ['Goa SOC/RFP Documents/Goa_SOC_18_3_IT_Service_Management_Platform.docx'],
  },
  {
    buyer: 'Bank of Maharashtra',
    title: 'BoM RFP34 — Annexure H compliance (XpediOo)',
    tenderNo: 'BoM-RFP34',
    dueDate: '2026-05-20',
    summary: 'Public-sector bank compliance matrix and bidder declarations.',
    deal: { sourceType: 'Bank', sourceName: 'Bank of Maharashtra' },
    files: ['Bank of Maharashtra/BoM_RFP34_AnnexureH_Compliance_DRAFT.xlsx'],
  },
];

function generateEntityId(): string {
  return randomUUID().replace(/-/g, '').slice(0, 12);
}

function requirementDocumentId(index: number): string {
  return `q${String(index + 1).padStart(4, '0')}`;
}

function reqsCollectionPath(rfpId: string): string {
  return `rfps/${rfpId}/reqs`;
}

async function parseLibraryFile(
  root: string,
  relative: string,
): Promise<{ sourceFile: string; requirements: ParsedRequirementRow[] }> {
  const full = path.join(root, relative);
  const buffer = await fs.readFile(full);
  const name = path.basename(full);
  const lower = name.toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const workbook = await parseExcelBuffer(buffer, name);
    return { sourceFile: relative, requirements: workbook.requirements };
  }
  const text = await extractUploadText({
    buffer,
    originalname: name,
    mimetype: '',
  } as Express.Multer.File);
  let requirements = heuristicRequirementsFromText(text);
  if (!requirements.length && text.length > 200) {
    requirements = text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length >= 24)
      .slice(0, 120)
      .map((line, index) => ({
        ref: '',
        section: '',
        text: line,
        mandatory: /\b(shall|must)\b/i.test(line),
        row: index + 1,
        sheet: 'text',
      }));
  }
  return { sourceFile: relative, requirements };
}

async function mergeSpecsFiles(
  root: string,
  spec: SeedRfpSpec,
): Promise<{ requirements: ParsedRequirementRow[]; sourceFile: string }> {
  const merged: ParsedRequirementRow[] = [];
  const sources: string[] = [];
  for (const rel of spec.files) {
    try {
      const parsed = await parseLibraryFile(root, rel);
      sources.push(parsed.sourceFile);
      for (const row of parsed.requirements) {
        if (merged.length >= 400) break;
        const dupe = merged.some(
          (m) => m.text.slice(0, 80) === row.text.slice(0, 80),
        );
        if (!dupe) merged.push(row);
      }
    } catch (error) {
      console.warn('Skip file', rel, error instanceof Error ? error.message : error);
    }
  }
  return {
    requirements: merged,
    sourceFile: sources.join(' + ') || spec.files[0],
  };
}

export async function seedWorkspaceFromLibrary(
  prisma: PrismaClient,
  organizationId: string,
  ownerUserId: string,
): Promise<void> {
  const configured = process.env.RFP_LIBRARY_ROOT?.trim();
  const root = configured
    ? path.resolve(configured)
    : path.resolve(__dirname, '../../RFP');
  try {
    await fs.access(root);
  } catch {
    console.warn('RFP library root not found, skipping workspace seed:', root);
    return;
  }

  const refresh = process.env.SEED_WORKSPACE_REFRESH === 'true';
  const existing = await prisma.workspaceDocument.count({
    where: { organizationId },
  });
  if (existing > 0 && !refresh) {
    console.log(
      `Workspace already has ${existing} document(s); skip library seed. Set SEED_WORKSPACE_REFRESH=true to replace.`,
    );
    return;
  }
  if (refresh && existing > 0) {
    await prisma.workspaceDocument.deleteMany({ where: { organizationId } });
    console.log('Cleared workspace documents for library re-import.');
  }

  let created = 0;
  for (const spec of DEAL_SPECS) {
    let { requirements, sourceFile } = await mergeSpecsFiles(root, spec);
    requirements = expandDenseRequirements(requirements);
    if (!requirements.length) {
      console.warn('No requirements parsed for', spec.title);
      continue;
    }

    const rfpId = generateEntityId();
    const summary = calculateRfpProgress(
      requirements.map(() => ({ status: 'new', answer: '' })),
    );
    const now = Date.now();
    const header = {
      buyer: spec.buyer,
      title: spec.title,
      tenderNo: spec.tenderNo ?? '',
      dueDate: spec.dueDate,
      summary: spec.summary,
      deal: spec.deal ?? {},
      stage: spec.stage ?? 'Qualify',
      ownerId: ownerUserId,
      createdAt: now,
      updatedAt: now,
      sourceFile,
      stats: {
        total: summary.total,
        approved: 0,
        drafted: 0,
        needs: summary.total,
      },
      pricing: { items: [], gst: 18, discLimit: 15 },
      eligibility: [],
      checklist: [],
    };

    await prisma.workspaceDocument.create({
      data: {
        organizationId,
        collectionPath: RFPS_COLLECTION,
        documentId: rfpId,
        payload: header as Prisma.InputJsonValue,
        createdByUserId: ownerUserId,
        updatedByUserId: ownerUserId,
      },
    });

    await Promise.all(
      requirements.map((row, index) =>
        prisma.workspaceDocument.create({
          data: {
            organizationId,
            collectionPath: reqsCollectionPath(rfpId),
            documentId: requirementDocumentId(index),
            payload: {
              n: index + 1,
              ref: row.ref ?? '',
              section: row.section ?? '',
              text: String(row.text).slice(0, 6000),
              mandatory: Boolean(row.mandatory),
              row: row.row ?? null,
              sheet: row.sheet ?? '',
              answer: '',
              compliance: '',
              confidence: '',
              status: 'new',
            } as Prisma.InputJsonValue,
            createdByUserId: ownerUserId,
            updatedByUserId: ownerUserId,
          },
        }),
      ),
    );

    created += 1;
    console.log(`Seeded RFP "${spec.title}" (${requirements.length} requirements)`);
  }

  if (created) {
    await seedKnowledgeFromChangeLogs(prisma, organizationId, ownerUserId, root);
  }
}

async function seedKnowledgeFromChangeLogs(
  prisma: PrismaClient,
  organizationId: string,
  ownerUserId: string,
  root: string,
): Promise<void> {
  const logs = [
    'Cameroon Bank (Partner Brief)/CMR_Bank_Change_Log.md',
    'Goa SOC/Goa_SOC_1888_Change_Log.md',
    'Bank of Maharashtra/BoM_RFP34_Change_Log.md',
  ].filter(Boolean);

  const factsPath = 'facts';
  let n = 0;
  for (const rel of logs) {
    const full = path.join(root, rel);
    try {
      const text = await fs.readFile(full, 'utf8');
      const lines = text.split(/\n+/).filter((l) => l.trim().startsWith('-'));
      for (const line of lines.slice(0, 12)) {
        const id = `fact-${generateEntityId()}`;
        await prisma.workspaceDocument.create({
          data: {
            organizationId,
            collectionPath: factsPath,
            documentId: id,
            payload: {
              title: line.replace(/^-\s*/, '').slice(0, 120),
              text: line.replace(/^-\s*/, ''),
              updatedAt: Date.now(),
            },
            createdByUserId: ownerUserId,
            updatedByUserId: ownerUserId,
          },
        });
        n += 1;
      }
    } catch {
      // optional
    }
  }
  if (n) console.log(`Seeded ${n} knowledge facts from change logs`);
}