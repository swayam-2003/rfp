import ExcelJS from 'exceljs';
import {
  dedupeRequirementsBySource,
  expandOversizedRequirements,
  extractLeadingRef,
  splitNumberedRequirementText,
} from './requirement-split.util';
import {
  buildWorkbookCardContext,
  extractCardFromWorkbook,
} from './workbook-card.extract';
import { normalizeVendorAnswer } from '../core/vendor-answer.util';
import {
  findMatrixHeaderRow,
  sheetHasComplianceMatrix,
} from './spreadsheet-header.util';
import {
  isInternalTrackerRow,
  isMetaWorksheet,
  isPlausibleRequirementText,
} from './spreadsheet-sheet-guards';
import { isNonTechnicalBidWorksheet } from './technical-requirement-filter.util';

export type SheetColumnMap = {
  headerRow: number;
  text: number;
  ref: number;
  section: number;
  mandatoryCol: number;
  compliance: number;
  response: number;
};

export type ParsedRequirementRow = {
  ref: string;
  section: string;
  text: string;
  mandatory: boolean;
  row: number;
  sheet: string;
  answer?: string;
  compliance?: string;
};

export type ParsedWorkbook = {
  fileName: string;
  sheets: { name: string; rowCount: number }[];
  activeSheetIndex: number;
  map: SheetColumnMap;
  card: ReturnType<typeof extractCardFromWorkbook>;
  cardContext: string;
  previewRows: string[];
  requirements: ParsedRequirementRow[];
};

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

function rowHeaderTexts(row: ExcelJS.Row): string[] {
  const headers: string[] = [];
  row.eachCell({ includeEmpty: true }, (cell, col) => {
    headers[col] = cellText(cell.value).toLowerCase();
  });
  return headers;
}

function guessMap(sheet: ExcelJS.Worksheet): SheetColumnMap | null {
  const headerRow = findMatrixHeaderRow(sheet);
  if (headerRow === null) return null;
  const headers = rowHeaderTexts(sheet.getRow(headerRow));
  const find = (needles: string[]) =>
    headers.findIndex(
      (h) => typeof h === 'string' && h && needles.some((n) => h.includes(n)),
    );
  const text = find([
    'requirement',
    'question',
    'description',
    'scope',
    'spec',
    'capability',
    'feature',
    'statement',
  ]);
  const ref = find(['ref', 's.no', 'sr.no', 'sr', 'clause', 'item no', 'item #']);
  const section = find(['section', 'module', 'category', 'area', 'domain']);
  const mandatoryCol = find(['mandatory', 'optional', 'must', 'priority']);
  const compliance = find(['compliance', 'complies', 'status']);
  const response = find([
    'response',
    'answer',
    'availability',
    'vendor response',
    'our response',
    'remarks',
    'comment',
    'supplier',
  ]);

  let textCol = text >= 0 ? text : 2;
  let sectionCol = section >= 0 ? section : 1;
  if (textCol === sectionCol) {
    textCol = Math.max(textCol, sectionCol + 1);
  }

  return {
    headerRow,
    text: textCol,
    ref: ref >= 0 ? ref : -1,
    section: sectionCol,
    mandatoryCol: mandatoryCol >= 0 ? mandatoryCol : -1,
    compliance: compliance >= 0 ? compliance : -1,
    response: response >= 0 ? response : -1,
  };
}

function isHeaderJunk(text: string): boolean {
  const t = text.toLowerCase().trim();
  return (
    t === 'requirement' ||
    t === 'mandatory / optional' ||
    t === 'mandatory' ||
    t === 'availability' ||
    t.startsWith('tool selection – requirements')
  );
}

function mandatoryFromCell(value: string, text: string): boolean {
  const v = value.toLowerCase();
  if (v.includes('mandatory')) return true;
  if (v.includes('optional')) return false;
  return /\b(shall|must|mandatory)\b/i.test(text);
}

function sheetRequirements(
  sheet: ExcelJS.Worksheet,
  map: SheetColumnMap,
): ParsedRequirementRow[] {
  const reqs: ParsedRequirementRow[] = [];
  let lastSection = '';
  const hasMatrixColumns =
    map.mandatoryCol >= 0 || map.response >= 0 || map.compliance >= 0;

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber <= map.headerRow) return;

    const values: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      values[col] = cellText(cell.value);
    });

    const sectionCell = map.section >= 0 ? (values[map.section] ?? '').trim() : '';
    const text = (values[map.text] ?? '').trim();
    const mandatoryCell =
      map.mandatoryCol >= 0 ? (values[map.mandatoryCol] ?? '').trim() : '';

    if (sectionCell) lastSection = sectionCell;

    if (!text || text.length < 4 || isHeaderJunk(text)) {
      if (sectionCell && (!text || text === sectionCell)) {
        lastSection = sectionCell;
      }
      return;
    }

    if (sectionCell && text === sectionCell && text.length < 80) {
      lastSection = sectionCell;
      return;
    }

    const answer = normalizeVendorAnswer(
      map.response >= 0 ? (values[map.response] ?? '') : '',
    );
    const compliance =
      map.compliance >= 0 ? (values[map.compliance] ?? '').trim() : '';
    const baseRef = map.ref >= 0 ? (values[map.ref] ?? '').trim() : '';

    if (isInternalTrackerRow(text)) return;

    const parts = splitNumberedRequirementText(text);
    const mandatory = mandatoryFromCell(mandatoryCell, text);

    const push = (part: string, idx: number, ans: string, comp: string) => {
      const ref =
        extractLeadingRef(part) ||
        baseRef ||
        (idx > 0 ? `${rowNumber}.${idx}` : String(rowNumber));
      if (!isPlausibleRequirementText(part, ref, hasMatrixColumns)) return;
      reqs.push({
        ref,
        section: lastSection,
        text: part,
        mandatory,
        row: rowNumber,
        sheet: sheet.name,
        answer: ans,
        compliance: comp,
      });
    };

    if (parts.length > 1) {
      parts.forEach((part, idx) =>
        push(part, idx, idx === 0 ? answer : '', idx === 0 ? compliance : ''),
      );
      return;
    }

    push(text, 0, answer, compliance);
  });

  return expandOversizedRequirements(reqs);
}

function scoreRequirementsSheet(sheet: ExcelJS.Worksheet): number {
  const map = guessMap(sheet);
  if (!map) return 0;
  return sheetRequirements(sheet, map).length;
}

function pickPrimarySheet(workbook: ExcelJS.Workbook): ExcelJS.Worksheet {
  let best: ExcelJS.Worksheet | null = null;
  let bestScore = 0;
  for (const sheet of workbook.worksheets) {
    if (isMetaWorksheet(sheet.name) || sheet.rowCount < 3) continue;
    if (!sheetHasComplianceMatrix(sheet)) continue;
    const score = scoreRequirementsSheet(sheet);
    if (score > bestScore) {
      bestScore = score;
      best = sheet;
    }
  }
  if (best) return best;
  const fallback = workbook.worksheets.find(
    (s) => !isMetaWorksheet(s.name) && sheetHasComplianceMatrix(s),
  );
  return fallback ?? workbook.worksheets[0];
}

export async function parseExcelBuffer(
  buffer: Buffer,
  fileName: string,
): Promise<ParsedWorkbook> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const card = extractCardFromWorkbook(workbook, fileName);

  const matrixSheets = workbook.worksheets.filter(
    (s) =>
      s.rowCount > 2 &&
      !isMetaWorksheet(s.name) &&
      !isNonTechnicalBidWorksheet(s.name) &&
      sheetHasComplianceMatrix(s),
  );
  const active = pickPrimarySheet(workbook);
  const activeMap = guessMap(active);

  const requirements: ParsedRequirementRow[] = [];
  for (const sheet of matrixSheets) {
    const m =
      sheet === active && activeMap ? activeMap : guessMap(sheet);
    if (!m) continue;
    requirements.push(...sheetRequirements(sheet, m));
  }

  const deduped = dedupeRequirementsBySource(
    expandOversizedRequirements(requirements),
    (row) => row.sheet ?? '',
  );
  const previewRows = deduped.slice(0, 4).map((r) => r.text);

  return {
    fileName,
    sheets: workbook.worksheets.map((s) => ({
      name: s.name,
      rowCount: s.rowCount,
    })),
    activeSheetIndex: workbook.worksheets.indexOf(active),
    map: activeMap ?? {
      headerRow: 1,
      text: 2,
      ref: -1,
      section: 1,
      mandatoryCol: -1,
      compliance: -1,
      response: -1,
    },
    card,
    cardContext: buildWorkbookCardContext(workbook, fileName),
    previewRows,
    requirements: deduped,
  };
}

export function heuristicRequirementsFromText(text: string): ParsedRequirementRow[] {
  const out: ParsedRequirementRow[] = [];
  text.split(/\n+/).forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed.length < 30) return;
    if (!/\b(shall|must|required|support|provide|vendor|bidder)\b/i.test(trimmed)) {
      return;
    }
    const match = trimmed.match(/^((?:\d+\.)+\d*|\d+\)|[a-z]\))\s+/i);
    out.push({
      ref: match ? match[1] : '',
      section: '',
      text: match ? trimmed.slice(match[0].length) : trimmed,
      mandatory: /\b(shall|must|mandatory)\b/i.test(trimmed),
      row: index + 1,
      sheet: 'text',
    });
  });
  return out.slice(0, 1500);
}