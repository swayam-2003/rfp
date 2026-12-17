import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../../../common/types/auth-user';
import { AiService } from '../../ai/ai.service';
import { WorkspaceCollections } from '../core/workspace-collections';
import { DocumentRecordRepository } from '../document-store/document-record.repository';
import {
  buildXpediOoAssistantSystemPrompt,
  type XpediOoAssistantContext,
} from './xpedioo-assistant.prompt';
import {
  dedupeRequirements,
  expandOversizedRequirements,
  focusTextForDraft,
} from '../ingest/requirement-split.util';
import {
  LIBRARY_FROM_SOURCE_SYSTEM,
  RFP_DOCUMENT_EXTRACT_SYSTEM,
  buildDraftReqsPrompt,
  DRAFT_REQS_SYSTEM,
  buildTutorAskSystemPrompt,
  buildAssessPrompt,
  ASSESS_SYSTEM,
  buildRegretLetterPrompt,
  buildGenApproachPrompt,
  buildGenEmailsPrompt,
  buildExtractCardPrompt,
  EXTRACT_CARD_SYSTEM,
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
import {
  hasAdequateKnowledgeSupport,
  pickKnowledgeCitations,
  collapseLibraryRowsByAnswer,
  scoreLibraryRow,
  tokeniseRequirementQuery,
  type KnowledgeCitation,
} from './knowledge-retrieval.util';
import { AppConfigService } from '../../../config/app-config.service';
import { EmbeddingProvider } from '../../ai/ports/embedding.provider';
import { unwrapRequirementRows } from '../../ai/parse-llm-json';
import { normalizeRfpCardRecord } from '../ingest/normalize-rfp-card.util';
import {
  collectTenderFactSnippets,
  heuristicTenderFacts,
  mergeCardFacts,
} from '../ingest/tender-facts.util';
import {
  COMMERCIAL_EMBED_QUERY,
  TECHNICAL_EMBED_QUERY,
  cosine,
  keepTechnicalChunk,
  looksTechnicalRequirementChunk,
} from '../ingest/technical-chunk-rank.util';
import {
  filterToTechnicalBidRequirements,
  normalizeIngestRequirementType,
} from '../ingest/technical-requirement-filter.util';

export type { KnowledgeCitation };

const CHUNK_SIZE = 6_000;
const CHUNK_OVERLAP = 500;

function chunkDocumentText(text: string): string[] {
  if (!text) return [];
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += CHUNK_SIZE) {
    chunks.push(text.slice(i, i + CHUNK_SIZE + CHUNK_OVERLAP));
  }
  return chunks;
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
    private readonly config: AppConfigService,
    private readonly embeddings: EmbeddingProvider,
  ) {}

  private async loadFacts(organizationId: string): Promise<Fact[]> {
    const rows = await this.loadFactsWithIds(organizationId);
    return rows.map((f) => ({ name: f.name, value: f.value }));
  }

  async listVerticalNames(organizationId: string): Promise<string[]> {
    const rows = await this.documents.listDocuments(
      organizationId,
      WorkspaceCollections.verticals,
    );
    return rows
      .map((row) => String(row.data.name ?? '').trim())
      .filter((n) => n.length > 1);
  }

  private async loadFactsWithIds(organizationId: string) {
    const rows = await this.documents.listDocuments(
      organizationId,
      WorkspaceCollections.facts,
    );
    return rows
      .map((row) => ({
        id: row.id,
        name: String(row.data.name ?? row.data.fact ?? ''),
        value: String(row.data.value ?? ''),
      }))
      .filter((f) => f.name && f.value);
  }

  private async loadLibraryRows(organizationId: string) {
    const rows = await this.documents.listDocuments(
      organizationId,
      WorkspaceCollections.library,
    );
    return rows.map((row) => ({
      id: row.id,
      q: String(row.data.q ?? ''),
      a: String(row.data.a ?? ''),
      section: String(row.data.section ?? ''),
    }));
  }

  private async loadLibraryChunks(
    organizationId: string,
    query: string,
    budget = 5_000,
    maxRows = 120,
  ): Promise<{ chunks: KbChunk[]; packed: string }> {
    const library = collapseLibraryRowsByAnswer(
      await this.loadLibraryRows(organizationId),
    );
    const tokens = tokeniseRequirementQuery(query);
    const scored = library
      .map((row) => ({ ...row, score: scoreLibraryRow(row, tokens) }))
      .sort((x, y) => y.score - x.score)
      .slice(0, maxRows)
      .filter((row) => row.score > 0 || tokens.size === 0);
    const picked =
      scored.length > 0
        ? scored
        : library.slice(0, 80).map((row) => ({ ...row, score: 0 }));
    const chunks = buildKbChunks(
      picked.map((r) => ({ q: r.q, a: r.a })),
      [],
    );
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
    sourcesUsed: KnowledgeCitation[];
  }> {
    const schema = z.object({
      answer: z.string(),
      compliance: z.string(),
      confidence: z.string().optional().default('Low'),
      source: z.string().optional().default(''),
    });

    const factsWithIds = await this.loadFactsWithIds(user.organizationId);
    const facts =
      draftInput?.facts && draftInput.facts.length > 0
        ? draftInput.facts
        : factsWithIds.map((f) => ({ name: f.name, value: f.value }));
    const focusText = focusTextForDraft(requirementText);
    const kbQuery = [draftInput?.rfpTitle, draftInput?.segment, focusText]
      .filter(Boolean)
      .join(' ')
      .slice(0, 500);
    const tokens = tokeniseRequirementQuery(
      draftInput?.rfpTitle ?? '',
      draftInput?.segment ?? '',
      focusText,
    );
    const library = await this.loadLibraryRows(user.organizationId);
    const sourcesUsed = pickKnowledgeCitations(library, factsWithIds, tokens);
    const kb =
      draftInput?.kbText && draftInput.kbText.trim()
        ? { packed: draftInput.kbText }
        : await this.loadLibraryChunks(user.organizationId, kbQuery, 7_500, 100);

    if (!hasAdequateKnowledgeSupport(sourcesUsed)) {
      return {
        answer: '',
        compliance: 'Needs input',
        confidence: 'Low',
        status: 'needs',
        source: '',
        sourcesUsed,
      };
    }

    const system = DRAFT_REQS_SYSTEM || (
      'You draft RFP bidder responses for XpediOo using ONLY the knowledge and facts provided. If they do not cover the requirement, return answer "" and compliance "Needs input". compliance is one of: Fully Compliant, Partially Compliant, Customisation, Third-party, Roadmap, Not Compliant, Needs input. confidence: High = knowledge states it directly; Medium = reasonably inferred; Low = weak support. Return JSON with: answer, compliance, confidence, source.'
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
      requirements: [{ id: 'req', ref: '', text: focusText }],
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
    let answer = String(result.answer ?? '').trim();
    if (
      compliance === 'Needs input' ||
      confidence === 'Low' ||
      answer.length < 12
    ) {
      answer = '';
      return {
        answer: '',
        compliance: 'Needs input',
        confidence: 'Low',
        status: 'needs',
        source: result.source ?? '',
        sourcesUsed,
      };
    }
    const status = deriveAnswerStatus(confidence, compliance);

    return {
      answer,
      compliance,
      confidence,
      status,
      source: result.source,
      sourcesUsed,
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
    requirements = filterToTechnicalBidRequirements(
      expandOversizedRequirements(requirements),
    );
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
        type: normalizeIngestRequirementType((r as { type?: string }).type),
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
    const facts = collectTenderFactSnippets(documentText);
    const heuristic = heuristicTenderFacts(documentText);
    const head =
      documentText.slice(0, 16_000) +
      (facts ? `\n\nFACT LINES (prefer for value/emd/tenderNo/dates):\n${facts}\n` : '') +
      (documentText.length > 22_000
        ? `\n…\n${documentText.slice(-5_000)}`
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
    const verticalNames = await this.listVerticalNames(user.organizationId);
    const verticals = verticalNames.map((name) => ({ name }));
    try {
      const raw = await this.ai.generateJson({
        system: EXTRACT_CARD_SYSTEM,
        user: buildExtractCardPrompt(head, { verticals }),
        schema: cardSchema,
        purpose: 'extract-rfp-card',
        organizationId: user.organizationId,
        userId: user.userId,
      });
      const asStrings: Record<string, string> = {};
      for (const [k, v] of Object.entries(raw)) {
        asStrings[k] = v == null ? '' : String(v);
      }
      return normalizeRfpCardRecord(
        mergeCardFacts(asStrings, heuristic),
        verticalNames,
      );
    } catch {
      const firstLine =
        documentText
          .split(/\n+/)
          .map((l) => l.trim())
          .find((l) => l.length > 3) ?? 'Untitled';
      return normalizeRfpCardRecord(
        mergeCardFacts({ title: firstLine.slice(0, 200) }, heuristic),
        verticalNames,
      );
    }
  }

  async extractRequirementsChunked(user: AuthUser, documentText: string) {
    const allChunks = chunkDocumentText(documentText);
    const chunks = await this.selectTechnicalChunks(allChunks);
    const all: Array<{
      ref: string;
      section: string;
      text: string;
      type: string;
      mandatory: boolean;
      answer: string;
      compliance: string;
    }> = [];
    const concurrency = this.config.ai.llmProvider === 'ollama' ? 1 : 3;
    for (let i = 0; i < chunks.length; i += concurrency) {
      const batch = chunks.slice(i, i + concurrency);
      const part = await Promise.all(
        batch.map((chunk, batchIdx) =>
          this.extractOneReqChunk(
            user,
            chunk,
            i + batchIdx,
            chunks.length,
          ),
        ),
      );
      part.flat().forEach((row) => all.push(row));
    }
    return filterToTechnicalBidRequirements(all);
  }

  private async selectTechnicalChunks(chunks: string[]): Promise<string[]> {
    if (chunks.length <= 2) return chunks;
    const cap = 36;
    if (this.config.ai.embeddingProvider !== 'ollama') {
      const keyword = chunks.filter(looksTechnicalRequirementChunk);
      return keyword.length ? keyword.slice(0, cap) : chunks.slice(0, cap);
    }
    try {
      const packed = [TECHNICAL_EMBED_QUERY, COMMERCIAL_EMBED_QUERY, ...chunks];
      const [tech, comm, ...vecs] = await this.embeddings.embed(packed);
      const ranked = chunks
        .map((c, i) => ({
          c,
          score: cosine(vecs[i], tech) - cosine(vecs[i], comm),
          keep: keepTechnicalChunk(
            c,
            cosine(vecs[i], tech),
            cosine(vecs[i], comm),
          ),
        }))
        .filter((row) => row.keep)
        .sort((a, b) => b.score - a.score)
        .slice(0, cap)
        .map((row) => row.c);
      return ranked.length ? ranked : chunks.filter(looksTechnicalRequirementChunk);
    } catch {
      const keyword = chunks.filter(looksTechnicalRequirementChunk);
      return keyword.length ? keyword.slice(0, cap) : chunks.slice(0, cap);
    }
  }

  private async extractOneReqChunk(
    user: AuthUser,
    chunk: string,
    partIndex: number,
    total: number,
  ) {
    const reqItemSchema = z.object({
      ref: z.string().optional().default(''),
      section: z.string().optional().default(''),
      text: z.string(),
      type: z.string().optional(),
      mandatory: z.boolean().optional().default(false),
    });
    const schema = z
      .object({
        requirements: z.array(reqItemSchema).optional(),
        items: z.array(reqItemSchema).optional(),
      })
      .passthrough();
    try {
      const data = await this.ai.generateJson({
        system: REQS_FROM_TEXT_SYSTEM,
        user: buildReqsFromTextPrompt(chunk, partIndex, total),
        schema,
        purpose: 'extract-reqs-chunk',
        organizationId: user.organizationId,
        userId: user.userId,
      });
      return unwrapRequirementRows(data)
        .map((row) => reqItemSchema.safeParse(row))
        .filter((r) => r.success)
        .map((r) => r.data)
        .filter((x) => String(x.text ?? '').trim().length >= 8)
        .map((r) => ({
          ref: r.ref ?? '',
          section: r.section ?? '',
          text: r.text.trim(),
          type: normalizeIngestRequirementType(r.type),
          mandatory: Boolean(r.mandatory),
          answer: '',
          compliance: '',
        }));
    } catch {
      return [];
    }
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
      this.loadLibraryChunks(user.organizationId, kbQuery, 3_500, 80),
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
      system: ASSESS_SYSTEM,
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