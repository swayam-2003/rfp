import type { AuthUser } from '../../../../common/types/auth-user';
import type { ExtractionBundle } from './document-unit';
import type { ExtractionEngineService } from './extraction-engine.service';

export type IngestRequirementRow = {
  ref?: string;
  section?: string;
  text: string;
  mandatory?: boolean;
  answer?: string;
  compliance?: string;
  row?: number;
  sheet?: string;
};

export async function runIngestExtractionEngine(
  engine: ExtractionEngineService,
  user: AuthUser,
  fileName: string,
  buffer: Buffer,
  mimeType: string | undefined,
  minRows: number,
): Promise<{ bundle: ExtractionBundle; requirements: IngestRequirementRow[] } | null> {
  try {
    const { bundle, workspaceReqs } = await engine.extractFromUpload(
      user,
      fileName,
      buffer,
      mimeType,
    );
    if (workspaceReqs.length < minRows) return null;
    const requirements: IngestRequirementRow[] = workspaceReqs.map((row) => ({
      ref: row.ref,
      section: row.section,
      text: row.text,
      mandatory: row.mandatory,
      answer: row.answer,
      compliance: row.compliance,
      row: row.row,
      sheet: row.sheet,
    }));
    return { bundle, requirements };
  } catch {
    return null;
  }
}