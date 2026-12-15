import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../../../common/types/auth-user';
import { AiService } from '../../ai/ai.service';
import {
  LIBRARY_FROM_SOURCE_SYSTEM,
  RFP_DOCUMENT_EXTRACT_SYSTEM,
} from './rfp-document-extract.prompt';
import {
  buildXpediOoAssistantSystemPrompt,
  type XpediOoAssistantContext,
} from './xpedioo-assistant.prompt';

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
  constructor(private readonly ai: AiService) {}

  async draftRequirementAnswer(
    user: AuthUser,
    requirementText: string,
    buyer?: string,
  ): Promise<{ answer: string; compliance: string }> {
    const schema = z.object({
      answer: z.string(),
      compliance: z.string(),
    });
    const result = await this.ai.generateJson({
      system:
        'You draft RFP bidder responses for XpediOo. Write a clear answer body like the Knowledge hub Answer library (concise, professional). compliance is one of: Fully Compliant, Partially Compliant, Customisation, Third-party, Roadmap, Not Compliant, Needs input.',
      user: `Buyer: ${buyer ?? 'unknown'}\nRequirement (question):\n${requirementText}\nDraft the answer body only — do not repeat the question.`,
      schema,
      purpose: 'workspace-draft-requirement',
      organizationId: user.organizationId,
      userId: user.userId,
    });
    return result;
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
    const doc = await this.extractRfpDocument(user, sourceLabel, documentText);
    return doc.requirements;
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
    const result = await this.ai.generateJson({
      system: `${buildXpediOoAssistantSystemPrompt(context)}\nReply as JSON: {"text":"your reply here"}`,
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
}