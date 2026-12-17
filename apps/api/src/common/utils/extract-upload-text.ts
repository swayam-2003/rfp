import mammoth from 'mammoth';
import { extractPdfText } from './pdf-extract.util';

const MAX_CHARS = 2_000_000;

export async function extractUploadText(
  file: Express.Multer.File,
): Promise<string> {
  const mime = file.mimetype?.toLowerCase() ?? '';
  const name = file.originalname?.toLowerCase() ?? '';

  try {
    if (mime.includes('pdf') || name.endsWith('.pdf')) {
      return truncate(await extractPdfText(file.buffer));
    }
    if (
      mime.includes('word') ||
      mime.includes('document') ||
      name.endsWith('.docx') ||
      name.endsWith('.doc')
    ) {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      return truncate(result.value ?? '');
    }
    if (
      mime.startsWith('text/') ||
      name.endsWith('.txt') ||
      name.endsWith('.md') ||
      name.endsWith('.csv')
    ) {
      return truncate(file.buffer.toString('utf8'));
    }
  } catch {
    return truncate(file.buffer.toString('utf8', 0, 4000));
  }

  return '';
}

function truncate(text: string): string {
  const trimmed = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return trimmed.length > MAX_CHARS ? trimmed.slice(0, MAX_CHARS) : trimmed;
}

export function mergeUploadTexts(parts: string[]): string {
  return parts.filter(Boolean).join('\n\n').slice(0, MAX_CHARS);
}