import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../../../common/types/auth-user';
import { AiService } from '../../ai/ai.service';
import {
  buildXpediOoAssistantSystemPrompt,
  type XpediOoAssistantContext,
} from './xpedioo-assistant.prompt';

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
        'You draft RFP bidder responses. compliance is one of: Fully Compliant, Partially Compliant, Not Compliant, Needs input.',
      user: `Buyer: ${buyer ?? 'unknown'}\nRequirement:\n${requirementText}\nDraft a concise compliant answer.`,
      schema,
      purpose: 'workspace-draft-requirement',
      organizationId: user.organizationId,
      userId: user.userId,
    });
    return result;
  }

  async extractRequirementsFromText(
    user: AuthUser,
    sourceLabel: string,
    documentText: string,
  ): Promise<
    Array<{ ref?: string; section?: string; text: string; mandatory?: boolean }>
  > {
    const schema = z.object({
      requirements: z
        .array(
          z.object({
            ref: z.string().optional(),
            section: z.string().optional(),
            text: z.string().min(10),
            mandatory: z.boolean().optional(),
          }),
        )
        .max(250),
    });
    const trimmed = documentText.slice(0, 18_000);
    const result = await this.ai.generateJson({
      system:
        'You extract actionable RFP requirements from procurement documents. Each item should be a single testable requirement or question the bidder must answer. Prefer SHALL/MUST lines; include commercial and technical items sales must qualify.',
      user: `Source file: ${sourceLabel}\n\nDocument text:\n${trimmed}`,
      schema,
      purpose: 'extract-requirements',
      organizationId: user.organizationId,
      userId: user.userId,
    });
    return result.requirements;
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