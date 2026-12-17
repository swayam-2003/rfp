import { Injectable, Logger } from '@nestjs/common';
import { AppConfigService } from '../../../../config/app-config.service';
import type { AuthUser } from '../../../../common/types/auth-user';
import { AiService } from '../../../ai/ai.service';
import { unwrapRequirementRows } from '../../../ai/parse-llm-json';
import { assembleBundle } from './assemble-bundle.util';
import type {
  DocumentUnderstanding,
  ExtractedRequirement,
  ExtractionBundle,
} from './document-unit';
import {
  EXTRACT_REQ_SYSTEM,
  buildExtractReqPrompt,
} from './extract-requirements.prompt';
import {
  extractChunkSchema,
  rawReqSchema,
  toExtractedRequirement,
  understandingSchema,
} from './extraction-llm.util';
import { loadDocumentUnits } from './load-document-units';
import { emptyUnderstanding, toWorkspaceRequirements } from './map-to-workspace.util';
import { packUnitsForModel } from './reconstruct-units.util';
import { buildSectionChunks, type SectionChunk } from './section-chunks.util';
import {
  UNDERSTAND_RFP_SYSTEM,
  buildUnderstandRfpPrompt,
} from './understand-rfp.prompt';
import { selectChunksForExtraction } from './prioritize-chunks.util';
import { validateRequirements } from './validate-extraction.util';

@Injectable()
export class ExtractionEngineService {
  private readonly log = new Logger(ExtractionEngineService.name);

  constructor(
    private readonly ai: AiService,
    private readonly config: AppConfigService,
  ) {}

  async extractFromUpload(
    user: AuthUser,
    fileName: string,
    buffer: Buffer,
    mimeType?: string,
  ): Promise<{
    bundle: ExtractionBundle;
    workspaceReqs: ReturnType<typeof toWorkspaceRequirements>;
  }> {
    const units = await loadDocumentUnits(buffer, fileName, mimeType);
    const understanding = await this.understand(user, fileName, units);
    const allChunks = buildSectionChunks(units);
    const maxChunks = this.config.ai.ingestExtractMaxChunks;
    const { selected, skipped } = selectChunksForExtraction(allChunks, maxChunks);
    const failed: string[] = [];
    if (skipped > 0) {
      failed.push(`skipped_${skipped}_low_priority_chunks`);
    }
    const collected: ExtractedRequirement[] = [];
    const concurrency =
      this.config.ai.llmProvider === 'ollama' ? 1 : 4;
    for (let i = 0; i < selected.length; i += concurrency) {
      const batch = selected.slice(i, i + concurrency);
      const parts = await Promise.all(
        batch.map((chunk, bi) =>
          this.extractChunk(
            user,
            understanding,
            chunk,
            i + bi,
            selected.length,
          ),
        ),
      );
      for (const part of parts) {
        if (!part.ok) failed.push(part.label);
        collected.push(...part.rows);
      }
      this.log.log(
        `extract ${Math.min(i + concurrency, selected.length)}/${selected.length} chunks (${collected.length} reqs)`,
      );
    }
    const numbered = collected.map((row, i) => ({
      ...row,
      id: `REQ-${String(i + 1).padStart(4, '0')}`,
    }));
    const { rows, report } = validateRequirements(numbered);
    report.failed_chunks = failed;
    const bundle = assembleBundle(
      fileName,
      units.length,
      understanding,
      rows,
      report,
    );
    return { bundle, workspaceReqs: toWorkspaceRequirements(rows) };
  }

  private async understand(
    user: AuthUser,
    fileName: string,
    units: Parameters<typeof packUnitsForModel>[0],
  ): Promise<DocumentUnderstanding> {
    const excerpt = packUnitsForModel(units, 12_000);
    try {
      return await this.ai.generateJson({
        system: UNDERSTAND_RFP_SYSTEM,
        user: buildUnderstandRfpPrompt(fileName, excerpt),
        schema: understandingSchema,
        purpose: 'extract-rfp-understand',
        organizationId: user.organizationId,
        userId: user.userId,
      });
    } catch (error) {
      this.log.warn(`understand failed: ${String(error).slice(0, 180)}`);
      return emptyUnderstanding();
    }
  }

  private async extractChunk(
    user: AuthUser,
    understanding: DocumentUnderstanding,
    chunk: SectionChunk,
    index: number,
    total: number,
  ) {
    const label = `${index + 1}/${total}`;
    try {
      const data = await this.ai.generateJson({
        system: EXTRACT_REQ_SYSTEM,
        user: buildExtractReqPrompt(JSON.stringify(understanding), label, chunk.text),
        schema: extractChunkSchema,
        purpose: 'extract-reqs-chunk',
        organizationId: user.organizationId,
        userId: user.userId,
      });
      const rows = unwrapRequirementRows(data).flatMap((row, i) => {
        const parsed = rawReqSchema.safeParse(row);
        if (!parsed.success) return [];
        return [toExtractedRequirement(parsed.data, index * 100 + i, chunk)];
      });
      return { ok: true as const, label, rows };
    } catch (error) {
      this.log.warn(`chunk ${label} failed: ${String(error).slice(0, 180)}`);
      return { ok: false as const, label, rows: [] };
    }
  }
}