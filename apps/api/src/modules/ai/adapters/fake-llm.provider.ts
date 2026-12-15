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
    if (
      purpose === 'extract-requirements' ||
      purpose === 'extract-rfp-document'
    ) {
      return {
        card: {
          buyer: 'Demo Buyer',
          title: 'Sample ITSM / ITAM RFP',
          tenderNo: 'DEMO/2026/001',
          segment: 'Banking',
          value: '',
          emd: '',
          issueDate: '',
          dueDate: '',
          preBidDate: '',
          mode: '',
          contact: '',
          validity: '',
          summary:
            'Buyer wants an on-premises ITSM and ITAM platform with asset discovery, CMDB and service desk.',
        },
        requirements: [
          {
            ref: '1.1',
            section: 'General',
            text: 'Describe deployment options (on-premises and cloud) and data residency.',
            mandatory: true,
            answer:
              'Yes. XpediOo deploys on-premises in the customer data centre; cloud and hybrid are also supported with data residency controls.',
            compliance: 'Fully Compliant',
          },
          {
            ref: '2.1',
            section: 'ITAM',
            text: 'Data import / export (bulk upload/download) Excel/CSV bulk asset data management',
            mandatory: true,
            answer:
              'Yes. XpediOo supports bulk upload and download of asset data using Excel and CSV files.',
            compliance: 'Fully Compliant',
          },
        ],
        libraryPairs: [
          {
            q: 'Data import / export (bulk upload/download) Excel/CSV bulk asset data management',
            a: 'Yes. XpediOo supports bulk upload and download of asset data using Excel and CSV files.',
            tags: ['ITAM', 'from RFP'],
            section: 'ITAM',
          },
        ],
      };
    }
    if (purpose === 'extract-library-from-source') {
      return {
        pairs: [
          {
            q: 'Active Directory integration',
            a: 'Native AD management, self-service, audit and endpoint/RDP MFA; no third-party OEM.',
            tags: ['Identity', 'from document'],
            section: 'Security',
          },
        ],
        facts: [
          { name: 'Automation use cases', value: '2,500+' },
          { name: 'AI change management features', value: '60+' },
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