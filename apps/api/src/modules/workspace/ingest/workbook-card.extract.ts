import type ExcelJS from 'exceljs';
import { normalizeIngestDate } from './normalize-ingest-date.util';

export type RfpCardFields = {
  buyer: string;
  title: string;
  tenderNo: string;
  segment: string;
  value: string;
  emd: string;
  issueDate: string;
  preBidDate: string;
  dueDate: string;
  mode: string;
  contact: string;
  validity: string;
  summary: string;
};

const EMPTY_CARD: RfpCardFields = {
  buyer: '',
  title: '',
  tenderNo: '',
  segment: '',
  value: '',
  emd: '',
  issueDate: '',
  preBidDate: '',
  dueDate: '',
  mode: '',
  contact: '',
  validity: '',
  summary: '',
};

const FIELD_ALIASES: Array<{ field: keyof RfpCardFields; needles: string[] }> = [
  { field: 'buyer', needles: ['buyer', 'client', 'customer', 'organisation', 'organization', 'company name'] },
  { field: 'title', needles: ['rfp title', 'tender title', 'project title', 'scope of work'] },
  { field: 'tenderNo', needles: ['tender no', 'tender number', 'rfp no', 'rfp number', 'reference no', 'bid ref'] },
  { field: 'segment', needles: ['segment', 'industry', 'vertical'] },
  { field: 'value', needles: ['estimated value', 'contract value', 'deal value', 'budget', 'tcv'] },
  { field: 'emd', needles: ['emd', 'earnest money', 'bid security', 'emd amount'] },
  { field: 'issueDate', needles: ['issue date', 'published date', 'release date'] },
  { field: 'preBidDate', needles: ['pre-bid', 'pre bid', 'query deadline', 'clarification deadline'] },
  { field: 'dueDate', needles: ['due date', 'submission deadline', 'closing date', 'bid due', 'last date'] },
  { field: 'mode', needles: ['submission mode', 'mode of submission', 'submit via', 'portal'] },
  { field: 'contact', needles: ['contact', 'point of contact', 'poc', 'email'] },
  { field: 'validity', needles: ['bid validity', 'validity period', 'offer validity'] },
];

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'object') {
    if ('text' in value && value.text) return String(value.text).trim();
    if ('result' in value && value.result != null) return String(value.result).trim();
    if ('richText' in value && Array.isArray(value.richText)) {
      return value.richText.map((p) => p.text).join('').trim();
    }
  }
  return '';
}

function buyerFromFileName(fileName: string): string {
  const base = fileName.replace(/\.xlsx?$/i, '').trim();
  const withoutRfp = base.replace(/\s*[-–—]?\s*RFP\b.*$/i, '').trim();
  const cleaned = withoutRfp.replace(/_/g, ' ').trim();
  if (cleaned.length >= 2 && cleaned.length <= 80) return cleaned;
  return '';
}

function sheetTitleLine(sheet: ExcelJS.Worksheet): string {
  for (let r = 1; r <= Math.min(4, sheet.rowCount); r++) {
    const row = sheet.getRow(r);
    const parts: string[] = [];
    row.eachCell({ includeEmpty: false }, (cell) => {
      const t = cellText(cell.value);
      if (t.length > 4 && !/^requirement$/i.test(t)) parts.push(t);
    });
    const unique = [...new Set(parts)];
    const line = unique.find((p) => p.length > 12 && !/mandatory|optional|availability/i.test(p));
    if (line) return line.slice(0, 240);
  }
  return '';
}

function matchField(label: string): keyof RfpCardFields | null {
  const norm = label.toLowerCase().replace(/[:：]\s*$/, '').trim();
  for (const { field, needles } of FIELD_ALIASES) {
    if (needles.some((n) => norm === n || norm.includes(n))) return field;
  }
  return null;
}

const DATE_FIELDS = new Set<keyof RfpCardFields>([
  'issueDate',
  'preBidDate',
  'dueDate',
]);

function applyKv(card: RfpCardFields, label: string, value: string): void {
  const field = matchField(label);
  if (!field || !value || card[field]) return;
  if (value.length > 500) return;
  let v = value;
  if (DATE_FIELDS.has(field)) {
    const norm = normalizeIngestDate(v);
    if (norm) v = norm;
  }
  card[field] = v;
}

function scanSheetForKv(sheet: ExcelJS.Worksheet, card: RfpCardFields, maxRow = 45): void {
  for (let r = 1; r <= Math.min(maxRow, sheet.rowCount); r++) {
    const row = sheet.getRow(r);
    const cols: string[] = [];
    row.eachCell({ includeEmpty: false }, (cell, col) => {
      cols[col] = cellText(cell.value);
    });
    for (let c = 1; c < cols.length; c++) {
      const left = cols[c] ?? '';
      const right = cols[c + 1] ?? '';
      if (left && right && left.length < 60 && right.length < 400) {
        applyKv(card, left, right);
      }
    }
    const a = cols[1] ?? '';
    const b = cols[2] ?? '';
    if (a && b && a.length < 50 && b.length < 400) applyKv(card, a, b);
  }
}

export function extractCardFromWorkbook(
  workbook: ExcelJS.Workbook,
  fileName: string,
): RfpCardFields {
  const card = { ...EMPTY_CARD };
  const buyer = buyerFromFileName(fileName);
  if (buyer) card.buyer = buyer;

  const baseTitle = fileName.replace(/\.xlsx?$/i, '').replace(/_/g, ' ');
  card.title = baseTitle;

  for (const sheet of workbook.worksheets) {
    if (/do not touch|legend|dropdown|readme/i.test(sheet.name)) continue;
    const title = sheetTitleLine(sheet);
    if (title && title.length > (card.title?.length ?? 0)) card.title = title;
    scanSheetForKv(sheet, card);
  }

  if (!card.summary && card.title && card.buyer) {
    card.summary = `${card.buyer} — ${card.title}. Requirements workbook for bidder responses.`;
  } else if (!card.summary && card.title) {
    card.summary = `${card.title}. Requirements workbook for bidder responses.`;
  }

  if (!card.segment && /\bITSM|ITAM|tool selection\b/i.test(`${card.title} ${card.summary}`)) {
    card.segment = 'Enterprise';
  }

  return card;
}

/** Plain text for AI card pass (metadata only, not requirement rows). */
export function buildWorkbookCardContext(
  workbook: ExcelJS.Workbook,
  fileName: string,
): string {
  const lines = [`File: ${fileName}`, `Derived buyer: ${buyerFromFileName(fileName) || '(unknown)'}`];
  for (const sheet of workbook.worksheets) {
    if (/do not touch|legend/i.test(sheet.name)) continue;
    lines.push(`\n## Sheet: ${sheet.name}`);
    for (let r = 1; r <= Math.min(30, sheet.rowCount); r++) {
      const row = sheet.getRow(r);
      const cols: string[] = [];
      row.eachCell({ includeEmpty: false }, (cell, col) => {
        cols[col] = cellText(cell.value);
      });
      const joined = cols.filter(Boolean).join(' | ');
      if (joined.length > 3) lines.push(`Row ${r}: ${joined.slice(0, 500)}`);
    }
  }
  return lines.join('\n');
}