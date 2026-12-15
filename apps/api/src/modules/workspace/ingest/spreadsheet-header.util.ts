import type ExcelJS from 'exceljs';

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'object') {
    if ('text' in value && value.text) return String(value.text).trim();
    if ('result' in value && value.result != null) return String(value.result).trim();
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

/** Row index of a compliance-matrix header, or null if this sheet is not a matrix. */
export function findMatrixHeaderRow(sheet: ExcelJS.Worksheet): number | null {
  for (let r = 1; r <= Math.min(30, sheet.rowCount); r++) {
    const headers = rowHeaderTexts(sheet.getRow(r));
    const hasReq = headers.some(
      (h) =>
        h?.includes('requirement') ||
        h?.includes('specification') ||
        h?.includes('description') ||
        h?.includes('statement'),
    );
    const hasExtra = headers.some(
      (h) =>
        h?.includes('mandatory') ||
        h?.includes('optional') ||
        h?.includes('availability') ||
        h?.includes('response') ||
        h?.includes('compliance') ||
        h?.includes('vendor') ||
        h?.includes('bidder'),
    );
    if (hasReq && hasExtra) return r;
  }
  return null;
}

export function sheetHasComplianceMatrix(sheet: ExcelJS.Worksheet): boolean {
  return findMatrixHeaderRow(sheet) !== null;
}