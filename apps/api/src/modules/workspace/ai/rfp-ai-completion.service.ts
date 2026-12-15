import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../../../common/types/auth-user';
import { AiService } from '../../ai/ai.service';
import { WorkspaceCollections } from '../core/workspace-collections';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import {
  LIBRARY_FROM_SOURCE_SYSTEM,
  RFP_DOCUMENT_EXTRACT_SYSTEM,
} from './rfp-document-extract.prompt';
import {
  buildXpediOoAssistantSystemPrompt,
  type XpediOoAssistantContext,
} from './xpedioo-assistant.prompt';
import {
  buildDraftReqsPrompt,
  DRAFT_REQS_SYSTEM,
  buildTutorAskSystemPrompt,
  buildAssessPrompt,
  buildRegretLetterPrompt,
  buildGenApproachPrompt,
  buildGenEmailsPrompt,
  buildExtractCardPrompt,
  buildReqsFromTextPrompt,
  REQS_FROM_TEXT_SYSTEM,
  buildKbChunks,
  kbContext,
  type DraftReqsInput,
  type Fact,
  type KbChunk,
  normaliseCompliance,
  normaliseConfidence,
  deriveAnswerStatus,
  type ComplianceKey,
  type ConfidenceLevel,
  type AnswerStatus,
  type EmailTeam,
} from './prompts';

const CHUNK_SIZE = 9_000;
const CHUNK_OVERLAP = 300;
const MAX_REQ_TEXT_CHARS = 1_200;

function chunkDocumentText(text: string): string[] {
  if (!text) return [];
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += CHUNK_SIZE) {
    chunks.push(text.slice(i, i + CHUNK_SIZE + CHUNK_OVERLAP));
  }
  return chunks;
}

function dedupeRequirements<
  T extends { ref?: string; section?: string; text: string },
>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = row.text.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 160);
    if (key.length < 8 || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Split narrative briefs that were returned as one giant "requirement". */
function expandOversizedRequirements<
  T extends {
    ref?: string;
    section?: string;
    text: string;
    mandatory?: boolean;
    answer?: string;
    compliance?: string;
  },
>(rows: T[]): T[] {
  const out: T[] = [];
  for (const row of rows) {
    const text = row.text.trim();
    if (text.length <= MAX_REQ_TEXT_CHARS) {
      out.push(row);
      continue;
    }
    const parts = text.split(
      /\n(?=(?:[A-Z][A-Z0-9 &–—-]{3,}|[A-C]\.\s|Workstream\s+\d|PARTNER BRIEF|PURPOSE|Scope|Executive summary|Confidentiality))/,
    );
    const usable = parts.map((p) => p.trim()).filter((p) => p.length >= 20);
    if (usable.length <= 1) {
      const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter((p) => p.length >= 40);
      if (paras.length > 1) {
        paras.forEach((para, idx) => {
          out.push({
            ...row,
            ref: row.ref || String(idx + 1),
            section: row.section || inferSectionFromText(para),
            text: para.slice(0, MAX_REQ_TEXT_CHARS),
          });
        });
        continue;
      }
    }
    usable.forEach((para, idx) => {
      if (para.length < 15) return;
      out.push({
        ...row,
        ref: row.ref || String(idx + 1),
        section: row.section || inferSectionFromText(para),
        text: para.length > MAX_REQ_TEXT_CHARS ? para.slice(0, MAX_REQ_TEXT_CHARS) : para,
      });
    });
  }
  return out.length ? out : rows;
}

function inferSectionFromText(text: string): string {
  const head = text.split('\n')[0]?.trim() ?? '';
  if (/^Workstream\s+[A-C]/i.test(head)) return head.slice(0, 80);
  if (/^[A-C]\.\s/.test(head)) return head.slice(0, 80);
  if (head.length < 60) return head;
  return '';
}

const extractedReqSchema = z.object({
  ref: z.string().optional().default(''),
  section: z.string().optional().default(''),
  text: z.string().min(8),
  mandatory: z.boolean().optional().default(false),
  answer: z.string().optional().default(''),
  compliance: z.string().optional().default(''),
});

const libraryPairSchema = z.object({
  q: z.string().min(4),
  a: z.string().min(1),
  tags: z.array(z.string()).optional().default([]),
  section: z.string().optional().default(''),
});

export type ExtractedRfpDocument = {
  card: {
    buyer: string;
    title: string;
    tenderNo: string;
    segment: string;
    value: string;
    emd: string;
    issueDate: string;
    dueDate: string;
    preBidDate: string;
    mode: string;
    contact: string;
    validity: string;
    summary: string;
  };
  requirements: Array<{
    ref: string;
    section: string;
    text: string;
    mandatory: boolean;
    answer: string;
    compliance: string;
  }>;
  libraryPairs: Array<{
    q: string;
    a: string;
    tags: string[];
    section: string;
  }>;
};

@Injectable()
export class RfpAiCompletionService {
  constructor(
    private readonly ai: AiService,
    private readonly documents: DocumentRecordRepository,
  ) {}

  private async loadFacts(organizationId: string): Promise<Fact[]> {
    const rows = await this.documents.listDocuments(
      organizationId,
      WorkspaceCollections.facts,
    );
    return rows
      .map((row) => ({
        name: String(row.data.name ?? row.data.fact ?? ''),
        value: String(row.data.value ?? ''),
      }))
      .filter((f) => f.name && f.value);
  }

  private async loadLibraryChunks(
    organizationId: string,
    query: string,
    budget = 5_000,
  ): Promise<{ chunks: KbChunk[]; packed: string }> {
    const rows = await this.documents.listDocuments(
      organizationId,
      WorkspaceCollections.library,
    );
    const qTokens = new Set(
      query
        .toLowerCase()
        .match(/[a-z0-9]{3,}/g)
        ?.filter((w) => w.length > 2) ?? [],
    );
    // Pre-filter to the best ~120 matches so assess/draft stay fast with 1k+ library rows.
    const scored = rows
      .map((row) => {
        const q = String(row.data.q ?? '');
        const a = String(row.data.a ?? '');
        const hay = `${q} ${a}`.toLowerCase();
        let score = 0;
        for (const t of qTokens) {
          if (hay.includes(t)) score += 1;
        }
        return { q, a, score };
      })
      .sort((x, y) => y.score - x.score)
      .slice(0, 120)
      .filter((row) => row.score > 0 || qTokens.size === 0);
    const library =
      scored.length > 0
        ? scored
        : rows.slice(0, 80).map((row) => ({
            q: String(row.data.q ?? ''),
            a: String(row.data.a ?? ''),
          }));
    const chunks = buildKbChunks(library, []);
    return { chunks, packed: kbContext(chunks, query, budget) };
  }

  async draftRequirementAnswer(
    user: AuthUser,
    requirementText: string,
    buyer?: string,
    draftInput?: Partial<DraftReqsInput>,
  ): Promise<{
    answer: string;
    compliance: ComplianceKey;
    confidence: ConfidenceLevel;
    status: AnswerStatus;
    source: string;
  }> {
    const schema = z.object({
      answer: z.string(),
      compliance: z.string(),
      confidence: z.string().optional().default('Low'),
      source: z.string().optional().default(''),
    });

    const facts =
      draftInput?.facts && draftInput.facts.length > 0
        ? draftInput.facts
        : await this.loadFacts(user.organizationId);
    const kb =
      draftInput?.kbText && draftInput.kbText.trim()
        ? { packed: draftInput.kbText }
        : await this.loadLibraryChunks(
            user.organizationId,
            requirementText,
            6_500,
          );

    const system = DRAFT_REQS_SYSTEM || (
      'You draft RFP bidder responses for XpediOo. Write a clear answer body like the Knowledge hub Answer library (concise, professional). compliance is one of: Fully Compliant, Partially Compliant, Customisation, Third-party, Roadmap, Not Compliant, Needs input. confidence: High = knowledge states it directly; Medium = reasonably inferred; Low = weak support. Return JSON with: answer, compliance, confidence, source.'
    );

    const userMsg = buildDraftReqsPrompt({
      company: draftInput?.company || 'XpediOo',
      product: draftInput?.product || 'XpediOo',
      buyer: draftInput?.buyer ?? buyer ?? 'unknown',
      segment: draftInput?.segment ?? 'enterprise',
      rfpTitle: draftInput?.rfpTitle ?? '',
      dealNotes: draftInput?.dealNotes,
      competitors: draftInput?.competitors,
      themes: draftInput?.themes ?? [],
      vertical: draftInput?.vertical,
      verticalName: draftInput?.verticalName,
      approachEmphasis: draftInput?.approachEmphasis,
      tone: draftInput?.tone ?? 'clear, confident and specific',
      facts,
      certs: draftInput?.certs ?? [],
      kbText: kb.packed || '(no matching knowledge found)',
      requirements: [{ id: 'req', ref: '', text: requirementText }],
      instruction: draftInput?.instruction,
    });

    const result = await this.ai.generateJson({
      system,
      user: userMsg,
      schema,
      purpose: 'workspace-draft-requirement',
      organizationId: user.organizationId,
      userId: user.userId,
    });

    const compliance = normaliseCompliance(result.compliance);
    const confidence = normaliseConfidence(result.confidence);
    const status = deriveAnswerStatus(confidence, compliance);

    return {
      answer: result.answer,
      compliance,
      confidence,
      status,
      source: result.source,
    };
  }

  /**
   * Classic Studio flow: card from head/tail, requirements from chunked reqsFromText.
   */
  async extractUploadedDocumentClassic(
    user: AuthUser,
    sourceLabel: string,
    documentText: string,
  ): Promise<ExtractedRfpDocument> {
    const card = await this.extractCardFromText(user, documentText);
    let requirements = await this.extractRequirementsChunked(
      user,
      documentText,
    );
    requirements = expandOversizedRequirements(requirements);
    requirements = dedupeRequirements(requirements);

    const libraryPairs = requirements
      .filter((r) => (r.answer ?? '').trim().length >= 12)
      .map((r) => ({
        q: r.text.slice(0, 280),
        a: String(r.answer).trim(),
        tags: [r.section, 'from RFP'].filter(Boolean) as string[],
        section: r.section ?? '',
      }))
      .slice(0, 200);

    return {
      card: {
        buyer: String((card as { buyer?: string }).buyer ?? ''),
        title: String((card as { title?: string }).title ?? sourceLabel),
        tenderNo: String((card as { tenderNo?: string }).tenderNo ?? ''),
        segment: String((card as { segment?: string }).segment ?? ''),
        value: String((card as { value?: string }).value ?? ''),
        emd: String((card as { emd?: string }).emd ?? ''),
        issueDate: String((card as { issueDate?: string }).issueDate ?? ''),
        dueDate: String((card as { dueDate?: string }).dueDate ?? ''),
        preBidDate: String((card as { preBidDate?: string }).preBidDate ?? ''),
        mode: String((card as { mode?: string }).mode ?? ''),
        contact: String((card as { contact?: string }).contact ?? ''),
        validity: String((card as { validity?: string }).validity ?? ''),
        summary: String((card as { summary?: string }).summary ?? ''),
      },
      requirements: requirements.map((r) => ({
        ref: r.ref ?? '',
        section: r.section ?? '',
        text: r.text,
        mandatory: Boolean(r.mandatory),
        answer: r.answer ?? '',
        compliance: r.compliance ?? '',
      })),
      libraryPairs,
    };
  }

  async extractCardFromText(
    user: AuthUser,
    documentText: string,
  ): Promise<Record<string, unknown>> {
    const head =
      documentText.slice(0, 14_000) +
      (documentText.length > 20_000
        ? `\n…\n${documentText.slice(-4_000)}`
        : '');
    const cardSchema = z
      .object({
        buyer: z.string().optional(),
        title: z.string().optional(),
        tenderNo: z.string().optional(),
        segment: z.string().optional(),
        vertical: z.string().optional(),
        value: z.string().optional(),
        emd: z.string().optional(),
        issueDate: z.string().optional(),
        preBidDate: z.string().optional(),
        dueDate: z.string().optional(),
        mode: z.string().optional(),
        contact: z.string().optional(),
        validity: z.string().optional(),
        summary: z.string().optional(),
      })
      .passthrough();
    try {
      return await this.ai.generateJson({
        system:
          'Extract RFP card facts from procurement text. Return valid JSON only.',
        user: buildExtractCardPrompt(head, { verticals: [] }),
        schema: cardSchema,
        purpose: 'extract-rfp-card',
        organizationId: user.organizationId,
        userId: user.userId,
      });
    } catch {
      const firstLine =
        documentText
          .split(/\n+/)
          .map((l) => l.trim())
          .find((l) => l.length > 3) ?? 'Untitled';
      return { title: firstLine.slice(0, 200) };
    }
  }

  async extractRequirementsChunked(user: AuthUser, documentText: string) {
    const chunks = chunkDocumentText(documentText);
    const reqItemSchema = z.object({
      ref: z.string().optional().default(''),
      section: z.string().optional().default(''),
      text: z.string(),
      type: z.string().optional(),
      mandatory: z.boolean().optional().default(false),
    });
    const arraySchema = z.array(reqItemSchema);
    const all: Array<z.infer<typeof reqItemSchema>> = [];
    const concurrency = 3;
    for (let i = 0; i < chunks.length; i += concurrency) {
      const batch = chunks.slice(i, i + concurrency);
      const part = await Promise.all(
        batch.map(async (chunk, batchIdx) => {
          const partIndex = i + batchIdx;
          try {
            const rows = await this.ai.generateJson({
              system:
                REQS_FROM_TEXT_SYSTEM ||
                'Extract discrete bidder requirements as JSON arrays. Never return the whole document as one row.',
              user: `${buildReqsFromTextPrompt(chunk, partIndex, chunks.length)}

Additional rules for partner briefs / capability matrices:
- "PARTNER BRIEF", "PURPOSE", "Executive summary", and each Scope workstream (A, B, C) are separate items when they describe a distinct capability the bidder must address.
- Do not paste executive summary + full scope into a single "text" field.`,
              schema: arraySchema,
              purpose: 'extract-reqs-chunk',
              organizationId: user.organizationId,
              userId: user.userId,
            });
            return rows.filter(
              (x) => String(x.text ?? '').trim().length >= 8,
            );
          } catch {
            return [];
          }
        }),
      );
      part.flat().forEach((row) => all.push(row));
    }
    return all.map((r) => ({
      ref: r.ref ?? '',
      section: r.section ?? '',
      text: r.text.trim(),
      mandatory: Boolean(r.mandatory),
      answer: '',
      compliance: '',
    }));
  }

  async extractRfpDocument(
    user: AuthUser,
    sourceLabel: string,
    documentText: string,
  ): Promise<ExtractedRfpDocument> {
    const schema = z.object({
      card: z
        .object({
          buyer: z.string().optional().default(''),
          title: z.string().optional().default(''),
          tenderNo: z.string().optional().default(''),
          segment: z.string().optional().default(''),
          value: z.string().optional().default(''),
          emd: z.string().optional().default(''),
          issueDate: z.string().optional().default(''),
          dueDate: z.string().optional().default(''),
          preBidDate: z.string().optional().default(''),
          mode: z.string().optional().default(''),
          contact: z.string().optional().default(''),
          validity: z.string().optional().default(''),
          summary: z.string().optional().default(''),
        })
        .optional()
        .default({}),
      requirements: z.array(extractedReqSchema).max(200).optional().default([]),
      libraryPairs: z.array(libraryPairSchema).max(200).optional().default([]),
    });
    const trimmed = documentText.slice(0, 28_000);
    const result = await this.ai.generateJson({
      system: RFP_DOCUMENT_EXTRACT_SYSTEM,
      user: `Source file: ${sourceLabel}\n\nDocument text:\n${trimmed}`,
      schema,
      purpose: 'extract-rfp-document',
      organizationId: user.organizationId,
      userId: user.userId,
    });
    return {
      card: {
        buyer: result.card.buyer ?? '',
        title: result.card.title ?? '',
        tenderNo: result.card.tenderNo ?? '',
        segment: result.card.segment ?? '',
        value: result.card.value ?? '',
        emd: result.card.emd ?? '',
        issueDate: result.card.issueDate ?? '',
        dueDate: result.card.dueDate ?? '',
        preBidDate: result.card.preBidDate ?? '',
        mode: result.card.mode ?? '',
        contact: result.card.contact ?? '',
        validity: result.card.validity ?? '',
        summary: result.card.summary ?? '',
      },
      requirements: result.requirements.map((r) => ({
        ref: r.ref ?? '',
        section: r.section ?? '',
        text: r.text,
        mandatory: Boolean(r.mandatory),
        answer: r.answer ?? '',
        compliance: r.compliance ?? '',
      })),
      libraryPairs: result.libraryPairs.map((p) => ({
        q: p.q,
        a: p.a,
        tags: p.tags ?? [],
        section: p.section ?? '',
      })),
    };
  }

  /** @deprecated Prefer extractRfpDocument — kept for callers expecting requirements-only. */
  async extractRequirementsFromText(
    user: AuthUser,
    sourceLabel: string,
    documentText: string,
  ): Promise<
    Array<{
      ref?: string;
      section?: string;
      text: string;
      mandatory?: boolean;
      answer?: string;
      compliance?: string;
    }>
  > {
    const rows = await this.extractRequirementsChunked(user, documentText);
    return expandOversizedRequirements(dedupeRequirements(rows));
  }

  async extractLibraryFromSource(
    user: AuthUser,
    sourceLabel: string,
    documentText: string,
  ) {
    const schema = z.object({
      pairs: z.array(libraryPairSchema).max(150).optional().default([]),
      facts: z
        .array(
          z.object({
            name: z.string().min(2),
            value: z.string().min(1),
          }),
        )
        .max(80)
        .optional()
        .default([]),
    });
    const trimmed = documentText.slice(0, 28_000);
    return this.ai.generateJson({
      system: LIBRARY_FROM_SOURCE_SYSTEM,
      user: `Source file: ${sourceLabel}\n\nDocument text:\n${trimmed}`,
      schema,
      purpose: 'extract-library-from-source',
      organizationId: user.organizationId,
      userId: user.userId,
    });
  }

  async runAssistantChat(
    user: AuthUser,
    userQuestion: string,
    context: XpediOoAssistantContext,
    useTutorPrompt?: boolean,
  ) {
    const textSchema = z
      .object({
        text: z.string().optional(),
        answer: z.string().optional(),
        message: z.string().optional(),
      })
      .transform((row) => ({
        text: row.text ?? row.answer ?? row.message ?? '',
      }))
      .refine((row) => row.text.length > 0, { message: 'Empty assistant reply' });

    const systemPrompt = useTutorPrompt
      ? buildTutorAskSystemPrompt('XpediOo', {
          screen: context.screen ?? context.pathname,
          rfp: context.rfp,
          selectedRequirement: context.selectedRequirement,
          userName: context.userName,
        })
      : buildXpediOoAssistantSystemPrompt(context);

    const result = await this.ai.generateJson({
      system: `${systemPrompt}\nReply as JSON: {"text":"your reply here"}`,
      user: userQuestion,
      schema: textSchema,
      purpose: 'xpedioo-assistant',
      organizationId: user.organizationId,
      userId: user.userId,
    });
    return { text: result.text };
  }

  async runPrompt(user: AuthUser, prompt: string, asJson: boolean) {
    if (asJson) {
      const schema = z.union([z.array(z.unknown()), z.record(z.unknown())]);
      const value = await this.ai.generateJson({
        system: 'You are an RFP specialist. Respond with valid JSON only.',
        user: prompt,
        schema,
        purpose: 'workspace-ai-json',
        organizationId: user.organizationId,
        userId: user.userId,
      });
      return { value };
    }
    const textSchema = z.object({ text: z.string() });
    const result = await this.ai.generateJson({
      system: 'You are an RFP specialist.',
      user: prompt,
      schema: textSchema,
      purpose: 'workspace-ai-text',
      organizationId: user.organizationId,
      userId: user.userId,
    });
    return { text: result.text };
  }

  async assessRfp(user: AuthUser, rfp: Record<string, unknown>) {
    const schema = z.object({
      score: z.number(),
      recommendation: z.string(),
      summary: z.string(),
      factors: z
        .array(
          z.object({
            name: z.string(),
            score: z.number(),
            note: z.string(),
          }),
        )
        .default([]),
      risks: z.array(z.string()).default([]),
    });
    const kbQuery = String(rfp.title ?? rfp.buyer ?? 'rfp');
    const [facts, kb] = await Promise.all([
      this.loadFacts(user.organizationId),
      this.loadLibraryChunks(user.organizationId, kbQuery, 5_000),
    ]);
    const prompt = buildAssessPrompt({
      company: String(rfp.company ?? 'XpediOo'),
      product: String(rfp.product ?? 'XpediOo'),
      rfpCard: {
        buyer: String(rfp.buyer ?? ''),
        title: String(rfp.title ?? ''),
        segment: String(rfp.segment ?? ''),
        value: String(rfp.value ?? ''),
        emd: String(rfp.emd ?? ''),
        dueDate: String(rfp.dueDate ?? ''),
        summary: String(rfp.summary ?? ''),
        eligibility: rfp.eligibility,
        deal: rfp.deal,
      },
      requirementsSample: String(rfp.requirementsSample ?? ''),
      reqsTotal: Number(rfp.stats && (rfp.stats as { total?: number }).total) || 0,
      sampleCount: 0,
      facts,
      certs: [],
      kbChunks: kb.chunks,
      kbQuery,
    });
    return this.ai.generateJson({
      system:
        'You assess RFP bid fit. Use approved facts and knowledge library. Respond with valid JSON only matching the schema requested.',
      user: prompt,
      schema,
      purpose: 'workspace-assess-rfp',
      organizationId: user.organizationId,
      userId: user.userId,
    });
  }

  async generateRegretLetter(
    user: AuthUser,
    rfp: Record<string, unknown>,
    reason?: string,
  ) {
    const prompt = `${buildRegretLetterPrompt(
      String(rfp.company ?? 'XpediOo'),
      String(rfp.buyer ?? 'the buyer'),
      String(rfp.title ?? 'this RFP'),
      String(rfp.tenderNo ?? ''),
    )}\nDecision reason: ${reason || String(rfp.goReason ?? '')}`;
    const schema = z.object({
      subject: z.string().optional().default(''),
      text: z.string().optional().default(''),
      letter: z.string().optional().default(''),
    });
    const result = await this.ai.generateJson({
      system:
        'Write a polite regret letter. Return JSON {"subject":"...","letter":"full letter body"}.',
      user: prompt,
      schema,
      purpose: 'workspace-regret-letter',
      organizationId: user.organizationId,
      userId: user.userId,
    });
    return result.letter || result.text || '';
  }

  async generateApproach(user: AuthUser, rfp: Record<string, unknown>) {
    const schema = z.object({
      headline: z.string(),
      themes: z.array(z.string()).default([]),
      steps: z.array(z.string()).default([]),
      watch: z.array(z.string()).default([]),
      emphasis: z.string().default(''),
    });
    const prompt = buildGenApproachPrompt({
      company: String(rfp.company ?? 'XpediOo'),
      rfpTitle: String(rfp.title ?? ''),
      buyer: String(rfp.buyer ?? ''),
      complexity: String(rfp.complexity ?? 'Standard'),
      modules: String(rfp.modules ?? ''),
      summary: String(rfp.summary ?? ''),
      deal: (rfp.deal as Record<string, unknown>) ?? {},
      vertical: null,
      verticalName: String(rfp.vertical ?? rfp.segment ?? ''),
      facts: [],
      certs: [],
    });
    return this.ai.generateJson({
      system:
        'You are a bid manager. Respond with valid JSON only matching the schema requested.',
      user: prompt,
      schema,
      purpose: 'workspace-gen-approach',
      organizationId: user.organizationId,
      userId: user.userId,
    });
  }

  async generateStakeholderEmails(
    user: AuthUser,
    rfp: Record<string, unknown>,
  ) {
    const teams: EmailTeam[] = ['sales', 'impl', 'product', 'mgmt'];
    const schema = z.object({
      sales: z
        .object({ subject: z.string(), body: z.string() })
        .optional(),
      impl: z.object({ subject: z.string(), body: z.string() }).optional(),
      product: z
        .object({ subject: z.string(), body: z.string() })
        .optional(),
      mgmt: z.object({ subject: z.string(), body: z.string() }).optional(),
    });
    const prompt = buildGenEmailsPrompt({
      company: String(rfp.company ?? 'XpediOo'),
      senderName: 'Bid team',
      buyer: String(rfp.buyer ?? ''),
      rfpTitle: String(rfp.title ?? ''),
      tenderNo: String(rfp.tenderNo ?? ''),
      stage: String(rfp.stage ?? ''),
      teams,
      dataJson: JSON.stringify({
        goDecision: rfp.goDecision,
        goReason: rfp.goReason,
        assessment: rfp.assessment,
        stats: rfp.stats,
        value: rfp.value,
      }),
    });
    return this.ai.generateJson({
      system:
        'Draft internal stakeholder emails. Respond with valid JSON only.',
      user: prompt,
      schema,
      purpose: 'workspace-gen-emails',
      organizationId: user.organizationId,
      userId: user.userId,
    });
  }
}