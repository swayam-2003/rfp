import { Injectable } from '@nestjs/common';
import { extractUploadText } from '../../../common/utils/extract-upload-text';
import type { AuthUser } from '../../../common/types/auth-user';
import { RfpAiCompletionService } from '../ai/rfp-ai-completion.service';
import { RfpWorkspaceService } from '../rfp-workspace/rfp-workspace.service';
import { CreateRfpFromUploadDto } from './dto/create-rfp-from-upload.dto';
import {
  dedupeRequirements,
  dedupeRequirementsBySource,
  expandOversizedRequirements,
  looksLumpedRequirements,
  sourceScopeForMergedRow,
} from './requirement-split.util';
import { isMeaningfulBidderAnswer } from '../core/vendor-answer.util';
import type { RfpCardFields } from './workbook-card.extract';
import {
  heuristicRequirementsFromText,
  parseExcelBuffer,
} from './spreadsheet.parser';
import { normalizeRfpCardRecord } from './normalize-rfp-card.util';
import { filterToTechnicalBidRequirements } from './technical-requirement-filter.util';
import type { ExtractionBundle } from './extract/document-unit';
import { ExtractionEngineService } from './extract/extraction-engine.service';
import { runIngestExtractionEngine } from './extract/ingest-extraction-bridge.util';

type ParsedReq = {
  ref: string;
  section: string;
  text: string;
  mandatory: boolean;
  answer: string;
  compliance: string;
  row: number;
  sheet: string;
};

export type IngestParseResponse = {
  kind: 'excel' | 'text';
  fileName: string;
  card: Record<string, string>;
  libraryPairs: Array<{
    q: string;
    a: string;
    tags: string[];
    section: string;
  }>;
  requirements: Array<{
    ref?: string;
    section?: string;
    text: string;
    mandatory?: boolean;
    answer?: string;
    compliance?: string;
    row?: number;
    sheet?: string;
  }>;
  previewRows: string[];
  extraction?: ExtractionBundle;
};

@Injectable()
export class RfpIngestService {
  constructor(
    private readonly workspace: RfpWorkspaceService,
    private readonly aiCompletion: RfpAiCompletionService,
    private readonly extractionEngine: ExtractionEngineService,
  ) {}

  async parseFileBuffer(
    buffer: Buffer,
    fileName: string,
    user?: AuthUser,
    mimeType?: string,
  ): Promise<IngestParseResponse> {
    const file = {
      buffer,
      originalname: fileName,
      mimetype: mimeType ?? '',
    } as Express.Multer.File;
    return this.parseUploadedFile(file, user);
  }

  async parseUploadedFile(
    file: Express.Multer.File,
    user?: AuthUser,
  ): Promise<IngestParseResponse> {
    const name = file.originalname ?? 'upload';
    const lower = name.toLowerCase();
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      return this.parseExcelUpload(file, name, user);
    }
    return this.parseTextUpload(file, name, user);
  }

  mergeParseResults(results: IngestParseResponse[]): IngestParseResponse {
    if (!results.length) {
      throw new Error('No files to merge');
    }
    if (results.length === 1) return results[0];

    let card: Record<string, string> = {};
    const libraryPairs: IngestParseResponse['libraryPairs'] = [];
    const requirements: IngestParseResponse['requirements'] = [];

    for (const result of results) {
      card = this.mergeCardRecords(card, result.card ?? {});
      libraryPairs.push(...(result.libraryPairs ?? []));
      const fileLabel = result.fileName.replace(/\.[^.]+$/, '');
      for (const row of result.requirements) {
        const sheetName = row.sheet?.trim() || 'main';
        requirements.push({
          ...row,
          section: row.section?.trim() ? row.section : fileLabel,
          sheet: `${fileLabel}::${sheetName}`,
        });
      }
    }

    const mergedReqs = dedupeRequirementsBySource(
      requirements,
      sourceScopeForMergedRow,
    );
    return {
      kind: results.some((r) => r.kind === 'excel') ? 'excel' : 'text',
      fileName: results.map((r) => r.fileName).join(', '),
      card,
      libraryPairs,
      requirements: mergedReqs,
      previewRows: mergedReqs.slice(0, 4).map((r) => r.text),
    };
  }

  private async parseExcelUpload(
    file: Express.Multer.File,
    name: string,
    user?: AuthUser,
  ) {
    const workbook = await parseExcelBuffer(file.buffer, name);
    const excelReqs = expandOversizedRequirements(
      workbook.requirements.map((r) => ({
        ...r,
        answer: r.answer ?? '',
        compliance: r.compliance ?? '',
      })),
    );

    let card = this.cardFieldsToRecord(workbook.card);
    if (user) {
      card = await this.enrichCardFromWorkbook(user, workbook.cardContext, card);
    }

    let libraryPairs: Array<{
      q: string;
      a: string;
      tags: string[];
      section: string;
    }> = [];

    const dataRowEstimate = workbook.sheets.reduce(
      (sum, s) => sum + Math.max(0, s.rowCount - 3),
      0,
    );
    const sparseMatrix =
      excelReqs.length < 40 &&
      dataRowEstimate > 80 &&
      excelReqs.length * 5 < dataRowEstimate;

    if (user) {
      const engine = await runIngestExtractionEngine(
        this.extractionEngine,
        user,
        name,
        file.buffer,
        file.mimetype,
        5,
      );
      if (
        engine &&
        engine.requirements.length >= 5 &&
        !looksLumpedRequirements(engine.requirements)
      ) {
        return this.excelParseResult(
          name,
          card,
          libraryPairs,
          engine.requirements,
          engine.bundle,
        );
      }
    }

    if (user && (excelReqs.length < 8 || sparseMatrix)) {
      const asText = excelReqs
        .slice(0, 250)
        .map((r, i) => `${i + 1}. [${r.ref || ''}] ${r.section || ''} :: ${r.text}`)
        .join('\n');
      try {
        const extracted =
          await this.aiCompletion.extractUploadedDocumentClassic(
            user,
            name,
            `${workbook.cardContext}\n\n---\nRequirements sample:\n${asText}`,
          );
        const aiReqs = dedupeRequirements(
          expandOversizedRequirements(extracted.requirements),
        );
        card = this.mergeCardRecords(
          card,
          extracted.card as Record<string, string>,
        );
        libraryPairs = extracted.libraryPairs;
        if (
          aiReqs.length >= Math.max(5, excelReqs.length) &&
          !looksLumpedRequirements(aiReqs)
        ) {
          return this.excelParseResult(name, card, libraryPairs, aiReqs);
        }
      } catch {
        // use structured excel rows
      }
    }

    return this.excelParseResult(name, card, libraryPairs, excelReqs);
  }

  private cardFieldsToRecord(card: RfpCardFields): Record<string, string> {
    return { ...card };
  }

  private mergeCardRecords(
    base: Record<string, string>,
    overlay: Record<string, string>,
  ): Record<string, string> {
    const out = { ...base };
    for (const [key, value] of Object.entries(overlay)) {
      const v = String(value ?? '').trim();
      if (v && !String(out[key] ?? '').trim()) out[key] = v;
    }
    return out;
  }

  private async enrichCardFromWorkbook(
    user: AuthUser,
    cardContext: string,
    base: Record<string, string>,
  ): Promise<Record<string, string>> {
    const verticalNames = await this.aiCompletion.listVerticalNames(
      user.organizationId,
    );
    const normalizedBase = normalizeRfpCardRecord(base, verticalNames);
    if (cardContext.length < 40) return normalizedBase;
    try {
      const aiCard = await this.aiCompletion.extractCardFromText(user, cardContext);
      const merged = this.mergeCardRecords(
        normalizedBase,
        aiCard as Record<string, string>,
      );
      return normalizeRfpCardRecord(merged, verticalNames);
    } catch {
      return normalizedBase;
    }
  }

  private excelParseResult(
    fileName: string,
    card: Record<string, string>,
    libraryPairs: Array<{
      q: string;
      a: string;
      tags: string[];
      section: string;
    }>,
    requirements: Array<{
      ref?: string;
      section?: string;
      text: string;
      mandatory?: boolean;
      answer?: string;
      compliance?: string;
      row?: number;
      sheet?: string;
    }>,
    extraction?: ExtractionBundle,
  ) {
    const rows = requirements.map((r, index) => ({
      ref: r.ref ?? '',
      section: r.section ?? '',
      text: r.text,
      mandatory: Boolean(r.mandatory),
      answer: String(r.answer ?? ''),
      compliance: String(r.compliance ?? ''),
      row: r.row ?? index + 1,
      sheet: r.sheet ?? 'sheet',
    }));
    const library =
      libraryPairs.length > 0
        ? libraryPairs
        : rows
            .filter((r) => isMeaningfulBidderAnswer(r.answer, r.text))
            .map((r) => ({
              q: r.text,
              a: r.answer,
              tags: [r.section, 'from RFP'].filter(Boolean),
              section: r.section,
            }));
    return {
      kind: 'excel' as const,
      fileName,
      card,
      libraryPairs: library,
      requirements: rows,
      previewRows: rows.slice(0, 4).map((r) => r.text),
      extraction,
    };
  }

  private async parseTextUpload(
    file: Express.Multer.File,
    name: string,
    user?: AuthUser,
  ) {
    const text = await extractUploadText(file);
    let requirements: ParsedReq[] = expandOversizedRequirements(
      heuristicRequirementsFromText(text).map((r) => ({
        ref: r.ref,
        section: r.section,
        text: r.text,
        mandatory: r.mandatory,
        row: r.row,
        sheet: r.sheet,
        answer: '',
        compliance: '',
      })),
    );
    let card: Record<string, string> = {};
    let libraryPairs: Array<{
      q: string;
      a: string;
      tags: string[];
      section: string;
    }> = [];

    let extraction: ExtractionBundle | undefined;
    if (user && text.length > 200) {
      const engine = await runIngestExtractionEngine(
        this.extractionEngine,
        user,
        name,
        file.buffer,
        file.mimetype,
        3,
      );
      if (
        engine &&
        engine.requirements.length >= 3 &&
        !looksLumpedRequirements(engine.requirements)
      ) {
        extraction = engine.bundle;
        requirements = engine.requirements.map((row, index) => ({
          ref: row.ref ?? '',
          section: row.section ?? '',
          text: row.text,
          mandatory: Boolean(row.mandatory),
          answer: String(row.answer ?? ''),
          compliance: String(row.compliance ?? ''),
          row: row.row ?? index + 1,
          sheet: row.sheet ?? 'extract',
        }));
      }

      if (!extraction) {
        try {
        const extracted =
          await this.aiCompletion.extractUploadedDocumentClassic(
            user,
            name,
            text,
          );
        card = extracted.card;
        libraryPairs = extracted.libraryPairs;
        const aiReqs = dedupeRequirements(
          filterToTechnicalBidRequirements(
            expandOversizedRequirements(extracted.requirements),
          ),
        );
        if (aiReqs.length > 0 && !looksLumpedRequirements(aiReqs)) {
          requirements = aiReqs.map((row, index) => ({
            ref: row.ref,
            section: row.section,
            text: row.text,
            mandatory: row.mandatory,
            answer: row.answer,
            compliance: row.compliance,
            row: index + 1,
            sheet: 'ai',
          }));
        } else if (aiReqs.length && looksLumpedRequirements(aiReqs)) {
          const split = expandOversizedRequirements(aiReqs);
          if (split.length > aiReqs.length) {
            requirements = split.map((row, index) => ({
              ref: row.ref ?? '',
              section: row.section ?? '',
              text: row.text,
              mandatory: Boolean(row.mandatory),
              answer: row.answer ?? '',
              compliance: row.compliance ?? '',
              row: index + 1,
              sheet: 'ai-split',
            }));
          }
        }
        } catch {
          // keep heuristic results
        }
      }
    }

    if (user && text.length > 200 && !Object.keys(card).some((k) => String(card[k] ?? '').trim())) {
      try {
        const verticalNames = await this.aiCompletion.listVerticalNames(
          user.organizationId,
        );
        const aiCard = await this.aiCompletion.extractCardFromText(user, text);
        card = normalizeRfpCardRecord(
          { ...card, ...(aiCard as Record<string, string>) },
          verticalNames,
        );
      } catch {
        // card optional
      }
    }

    requirements = expandOversizedRequirements(requirements);

    return {
      kind: 'text' as const,
      fileName: name,
      card,
      libraryPairs,
      requirements,
      previewRows: requirements.slice(0, 4).map((r) => r.text),
      extraction,
    };
  }

  async createRfpFromUpload(user: AuthUser, dto: CreateRfpFromUploadDto) {
    const verticalNames = await this.aiCompletion.listVerticalNames(
      user.organizationId,
    );
    const card = normalizeRfpCardRecord(
      {
        buyer: dto.buyer ?? '',
        title: dto.title ?? '',
        tenderNo: dto.tenderNo ?? '',
        dueDate: dto.dueDate ?? '',
        summary: dto.summary ?? '',
        segment: dto.segment ?? '',
        vertical: String(dto.card?.vertical ?? dto.vertical ?? ''),
        value: dto.value ?? '',
        emd: dto.emd ?? '',
        issueDate: dto.issueDate ?? '',
        preBidDate: dto.preBidDate ?? '',
        mode: dto.mode ?? '',
        contact: dto.contact ?? '',
        validity: dto.validity ?? '',
        ...Object.fromEntries(
          Object.entries(dto.card ?? {}).map(([k, v]) => [k, String(v ?? '')]),
        ),
      },
      verticalNames,
    );
    return this.workspace.createRfpFromRequirements(user, {
      card,
      deal: dto.deal,
      sourceFile: dto.sourceFile,
      requirements: dto.requirements,
      libraryPairs: dto.libraryPairs,
    });
  }

  async createRfpFromUploadWithProgress(
    user: AuthUser,
    dto: CreateRfpFromUploadDto,
    onProgress: (done: number, total: number) => void,
  ) {
    const verticalNames = await this.aiCompletion.listVerticalNames(
      user.organizationId,
    );
    const card = normalizeRfpCardRecord(
      {
        buyer: dto.buyer ?? '',
        title: dto.title ?? '',
        tenderNo: dto.tenderNo ?? '',
        dueDate: dto.dueDate ?? '',
        summary: dto.summary ?? '',
        segment: dto.segment ?? '',
        vertical: String(dto.card?.vertical ?? dto.vertical ?? ''),
        value: dto.value ?? '',
        emd: dto.emd ?? '',
        issueDate: dto.issueDate ?? '',
        preBidDate: dto.preBidDate ?? '',
        mode: dto.mode ?? '',
        contact: dto.contact ?? '',
        validity: dto.validity ?? '',
        ...Object.fromEntries(
          Object.entries(dto.card ?? {}).map(([k, v]) => [k, String(v ?? '')]),
        ),
      },
      verticalNames,
    );
    return this.workspace.createRfpFromRequirements(user, {
      card,
      deal: dto.deal,
      sourceFile: dto.sourceFile,
      requirements: dto.requirements,
      libraryPairs: dto.libraryPairs,
      onWriteProgress: onProgress,
    });
  }
}