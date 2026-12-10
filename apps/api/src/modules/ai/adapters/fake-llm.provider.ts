import { Injectable } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { LlmJsonRequest, LlmJsonResult, LlmProvider } from '../ports/llm.provider';

@Injectable()
export class FakeLlmProvider extends LlmProvider {
  async generateJson<T extends ZodTypeAny>(
    req: LlmJsonRequest<T>,
  ): Promise<LlmJsonResult<z.infer<T>>> {
    const fallback = this.fakeForPurpose(req.purpose, req.user);
    const data = req.schema.parse(fallback);
    return { data };
  }

  private fakeForPurpose(purpose: string, user: string) {
    if (purpose === 'extract-questions') {
      return {
        questions: [
          {
            text: 'Describe your security controls.',
            mandatory: true,
            questionType: 'security',
          },
          {
            text: 'What is your disaster recovery plan?',
            mandatory: false,
            questionType: 'operations',
          },
        ],
      };
    }
    if (purpose === 'draft-answer') {
      return {
        body: `Draft answer based on knowledge for: ${user.slice(0, 80)}`,
        citations: [],
        confidence: 0.72,
      };
    }
    if (purpose === 'suggest-category') {
      return { categorySlug: 'it-software', confidence: 0.6 };
    }
    if (purpose === 'extract-intake') {
      const snippet = user.slice(0, 120);
      const title =
        snippet.match(/(?:RFP|Request for)\s+[^.\n]{3,80}/i)?.[0] ??
        'Solicitation package';
      const client =
        snippet.match(
          /(?:issued by|for|client|agency)[:\s]+([A-Za-z0-9&.,'\- ]{3,60})/i,
        )?.[1] ?? 'Agency TBD';
      return {
        title: title.trim(),
        clientName: client.trim(),
        dueDate: undefined,
        categorySlug: 'it-software',
        categoryConfidence: 0.58,
        summary:
          'Demo extraction from upload — add your AI key in Settings → AI for richer parsing.',
      };
    }
    if (purpose === 'health-check') {
      return { ok: true };
    }
    if (purpose === 'extract-requirements') {
      return {
        requirements: [
          {
            ref: '1.1',
            section: 'General',
            text: 'The bidder shall describe deployment options (on-premises and cloud) and data residency.',
            mandatory: true,
          },
        ],
      };
    }
    if (
      purpose === 'workspace-draft-requirement' ||
      purpose === 'xpedioo-assistant' ||
      purpose === 'workspace-ai-text'
    ) {
      return {
        answer:
          'We support on-premises deployment in the customer data centre with standard ITSM/ITAM modules.',
        compliance: 'Fully Compliant',
        text: `**XpediOo (demo)** — ${user.slice(0, 160)}… Set LLM_PROVIDER=openrouter on the API for live answers.`,
      };
    }
    if (purpose === 'workspace-ai-json') {
      return { value: [] };
    }
    return { result: 'ok', text: 'Demo mode — set LLM_PROVIDER=openrouter on the API.' };
  }
}