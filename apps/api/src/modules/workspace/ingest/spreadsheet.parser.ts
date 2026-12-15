import ExcelJS from 'exceljs';
import {
  expandOversizedRequirements,
  extractLeadingRef,
  splitNumberedRequirementText,
} from './requirement-split.util';

export type SheetColumnMap = {
  header: number;
  text: number;
  ref: number;
  section: number;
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
  previewRows: string[];
  requirements: ParsedRequirementRow[];
};

function guessMap(headerRow: ExcelJS.Row): SheetColumnMap {
  const cells = headerRow.values as ExcelJS.CellValue[];
  const headers = cells.map((c, i) =>
    String(c ?? `Column ${i}`).toLowerCase(),
  );
  const find = (needles: string[]) =>
    headers.findIndex(
      (h) => typeof h === 'string' && needles.some((n) => h.includes(n)),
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
  const ref = find(['ref', 's.no', 'sr', 'clause', 'item']);
  const section = find(['section', 'module', 'category', 'area']);
  const compliance = find(['compliance', 'complies', 'status']);
  const response = find([
    'response',
    'answer',
    'vendor response',
    'our response',
    'remarks',
    'comment',
  ]);
  return {
    header: Math.max(0, headerRow.number - 1),
    text: text >= 0 ? text : 0,
    ref: ref >= 0 ? ref : -1,
    section: section >= 0 ? section : -1,
    compliance: compliance >= 0 ? compliance : -1,
    response: response >= 0 ? response : -1,
  };
}

function sheetRequirements(
  sheet: ExcelJS.Worksheet,
  map: SheetColumnMap,
): ParsedRequirementRow[] {
  const reqs: ParsedRequirementRow[] = [];
  let lastSection = '';
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber <= map.header + 1) return;
    const values = row.values as ExcelJS.CellValue[];
    const text = String(values[map.text] ?? '').trim();
    const section =
      map.section >= 0 ? String(values[map.section] ?? '').trim() : '';
    if (section) lastSection = section;
    if (text.length < 4) return;
    const filled = values.filter((c) => String(c ?? '').trim()).length;
    if (filled === 1 && text.length < 80 && map.ref >= 0) {
      lastSection = text;
      return;
    }
    const answer =
      map.response >= 0 ? String(values[map.response] ?? '').trim() : '';
    const compliance =
      map.compliance >= 0 ? String(values[map.compliance] ?? '').trim() : '';
    const baseRef = map.ref >= 0 ? String(values[map.ref] ?? '').trim() : '';
    const parts = splitNumberedRequirementText(text);
    if (parts.length > 1) {
      parts.forEach((part, idx) => {
        reqs.push({
          ref:
            extractLeadingRef(part) ||
            (baseRef ? `${baseRef}.${idx + 1}` : String(rowNumber)),
          section: section || lastSection,
          text: part,
          mandatory: /\b(shall|must|mandatory)\b/i.test(part),
          row: rowNumber,
          sheet: sheet.name,
          answer: idx === 0 ? answer : '',
          compliance: idx === 0 ? compliance : '',
        });
      });
      return;
    }
    reqs.push({
      ref: baseRef,
      section: section || lastSection,
      text,
      mandatory: /\b(shall|must|mandatory)\b/i.test(text),
      row: rowNumber,
      sheet: sheet.name,
      answer,
      compliance,
    });
  });
  return expandOversizedRequirements(reqs);
}

export async function parseExcelBuffer(
  buffer: Buffer,
  fileName: string,
): Promise<ParsedWorkbook> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheets = workbook.worksheets.filter((s) => s.rowCount > 2);
  const active = sheets[0];
  if (!active) {
    throw new Error('No usable sheets found in workbook.');
  }
  const headerRow = active.getRow(1);
  const map = guessMap(headerRow);
  const requirements = sheetRequirements(active, map);
  const previewRows = requirements.slice(0, 4).map((r) => r.text);
  return {
    fileName,
    sheets: sheets.map((s) => ({ name: s.name, rowCount: s.rowCount })),
    activeSheetIndex: 0,
    map,
    previewRows,
    requirements,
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