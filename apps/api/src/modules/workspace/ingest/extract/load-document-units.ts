import mammoth from 'mammoth';
import { extractPdfPages } from '../../../../common/utils/pdf-extract.util';
import { parseExcelBuffer } from '../spreadsheet.parser';
import type { DocumentUnit } from './document-unit';
import { reconstructUnits } from './reconstruct-units.util';

export async function loadDocumentUnits(
  buffer: Buffer,
  fileName: string,
  mimeType?: string,
): Promise<DocumentUnit[]> {
  const lower = fileName.toLowerCase();
  const mime = (mimeType ?? '').toLowerCase();
  if (lower.endsWith('.pdf') || mime.includes('pdf')) {
    const pages = await extractPdfPages(buffer, fileName);
    return reconstructUnits(
      pages.map((p) => ({
        file: p.file,
        page: p.page,
        sheet: null,
        section: '',
        text: p.text,
        kind: 'page' as const,
      })),
    );
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    return reconstructUnits(await excelUnits(buffer, fileName));
  }
  if (
    lower.endsWith('.docx') ||
    lower.endsWith('.doc') ||
    mime.includes('word')
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return reconstructUnits(docxUnits(fileName, result.value ?? ''));
  }
  const text = buffer.toString('utf8');
  return reconstructUnits([
    {
      file: fileName,
      page: null,
      sheet: null,
      section: '',
      text,
      kind: 'block',
    },
  ]);
}

function docxUnits(fileName: string, text: string): DocumentUnit[] {
  const parts = text.split(/\n(?=(?:\d+\.(?:\d+\.)*\s|[A-Z][A-Z0-9 \-/]{8,}\n))/);
  if (parts.length < 2) {
    return [
      {
        file: fileName,
        page: null,
        sheet: null,
        section: '',
        text,
        kind: 'block',
      },
    ];
  }
  return parts.map((part) => ({
    file: fileName,
    page: null,
    sheet: null,
    section: part.split('\n')[0]?.slice(0, 160) ?? '',
    text: part,
    kind: 'block' as const,
  }));
}

async function excelUnits(
  buffer: Buffer,
  fileName: string,
): Promise<DocumentUnit[]> {
  const wb = await parseExcelBuffer(buffer, fileName);
  return wb.requirements.map((row) => ({
    file: fileName,
    page: null,
    sheet: row.sheet,
    section: row.section,
    text: [row.ref, row.text].filter(Boolean).join(' '),
    kind: 'sheet' as const,
  }));
}