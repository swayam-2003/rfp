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
      return { kind: 'excel' as const, ...workbook };
    }
    const text = await extractUploadText(file);
    let requirements = heuristicRequirementsFromText(text);
    if (user && requirements.length < 5 && text.length > 400) {
      try {
        const extracted = await this.aiCompletion.extractRequirementsFromText(
          user,
          name,
          text,
        );
        if (extracted.length > requirements.length) {
          requirements = extracted.map((row, index) => ({
            ref: row.ref ?? '',
            section: row.section ?? '',
            text: row.text,
            mandatory: Boolean(row.mandatory),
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
      },
      deal: dto.deal,
      sourceFile: dto.sourceFile,
      requirements: dto.requirements,
    });
  }
}