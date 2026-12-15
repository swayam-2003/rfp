import { Injectable } from '@nestjs/common';
import { extractUploadText } from '../../../common/utils/extract-upload-text';
import type { AuthUser } from '../../../common/types/auth-user';
import { RfpAiCompletionService } from '../ai/rfp-ai-completion.service';
import { RfpWorkspaceService } from '../rfp-workspace/rfp-workspace.service';
import { CreateRfpFromUploadDto } from './dto/create-rfp-from-upload.dto';
import {
  heuristicRequirementsFromText,
  parseExcelBuffer,
} from './spreadsheet.parser';

@Injectable()
export class RfpIngestService {
  constructor(
    private readonly workspace: RfpWorkspaceService,
    private readonly aiCompletion: RfpAiCompletionService,
  ) {}

  async parseUploadedFile(file: Express.Multer.File, user?: AuthUser) {
    const name = file.originalname ?? 'upload';
    const lower = name.toLowerCase();
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      const workbook = await parseExcelBuffer(file.buffer, name);
      // Excel rows → try AI enrichment for Q/A split when user present
      if (user && workbook.requirements.length) {
        try {
          const asText = workbook.requirements
            .slice(0, 120)
            .map(
              (r, i) =>
                `${i + 1}. [${r.ref || ''}] ${r.section || ''} :: ${r.text}`,
            )
            .join('\n');
          const extracted = await this.aiCompletion.extractRfpDocument(
            user,
            name,
            asText,
          );
          if (extracted.requirements.length >= workbook.requirements.length * 0.5) {
            return {
              kind: 'excel' as const,
              fileName: name,
              card: extracted.card,
              libraryPairs: extracted.libraryPairs,
              requirements: extracted.requirements.map((row, index) => ({
                ref: row.ref,
                section: row.section,
                text: row.text,
                mandatory: row.mandatory,
                answer: row.answer,
                compliance: row.compliance,
                row: index + 1,
                sheet: 'ai',
              })),
              previewRows: extracted.requirements
                .slice(0, 4)
                .map((r) => r.text),
            };
          }
        } catch {
          // fall through to raw excel parse
        }
      }
      const requirements = workbook.requirements.map((r) => ({
        ...r,
        answer: r.answer ?? '',
        compliance: r.compliance ?? '',
      }));
      const libraryPairs = requirements
        .filter((r) => (r.answer ?? '').trim().length >= 12)
        .map((r) => ({
          q: r.text,
          a: String(r.answer).trim(),
          tags: [r.section, 'from RFP'].filter(Boolean),
          section: r.section,
        }));
      return {
        kind: 'excel' as const,
        fileName: name,
        card: {},
        libraryPairs,
        requirements,
        previewRows: workbook.previewRows,
      };
    }

    const text = await extractUploadText(file);
    let requirements = heuristicRequirementsFromText(text).map((r) => ({
      ...r,
      answer: '',
      compliance: '',
    }));
    let card: Record<string, string> = {};
    let libraryPairs: Array<{
      q: string;
      a: string;
      tags: string[];
      section: string;
    }> = [];

    if (user && text.length > 200) {
      try {
        const extracted = await this.aiCompletion.extractUploadedDocumentClassic(
          user,
          name,
          text,
        );
        card = extracted.card;
        libraryPairs = extracted.libraryPairs;
        const looksLumped =
          extracted.requirements.length > 0 &&
          extracted.requirements.length <= 3 &&
          Math.max(...extracted.requirements.map((r) => r.text.length)) > 2_000;
        if (extracted.requirements.length && !looksLumped) {
          requirements = extracted.requirements.map((row, index) => ({
            ref: row.ref,
            section: row.section,
            text: row.text,
            mandatory: row.mandatory,
            answer: row.answer,
            compliance: row.compliance,
            row: index + 1,
            sheet: 'ai',
          }));
        }
      } catch {
        // keep heuristic results
      }
    }

    return {
      kind: 'text' as const,
      fileName: name,
      card,
      libraryPairs,
      requirements,
      previewRows: requirements.slice(0, 4).map((r) => r.text),
    };
  }

  createRfpFromUpload(user: AuthUser, dto: CreateRfpFromUploadDto) {
    return this.workspace.createRfpFromRequirements(user, {
      card: {
        buyer: dto.buyer,
        title: dto.title,
        tenderNo: dto.tenderNo,
        dueDate: dto.dueDate,
        summary: dto.summary,
        segment: dto.segment,
        value: dto.value,
        emd: dto.emd,
        issueDate: dto.issueDate,
        preBidDate: dto.preBidDate,
        mode: dto.mode,
        contact: dto.contact,
        validity: dto.validity,
        ...(dto.card ?? {}),
      },
      deal: dto.deal,
      sourceFile: dto.sourceFile,
      requirements: dto.requirements,
      libraryPairs: dto.libraryPairs,
    });
  }
}
