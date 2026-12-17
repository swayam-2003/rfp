import type { DocumentUnit } from './document-unit';

/** Join wrapped lines; do not treat every line as a requirement. */
export function reconstructUnitText(raw: string): string {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    if (prev && shouldJoin(prev, line)) {
      out[out.length - 1] = `${prev} ${line}`;
    } else {
      out.push(line);
    }
  }
  return out.join('\n');
}

export function reconstructUnits(units: DocumentUnit[]): DocumentUnit[] {
  return units.map((unit) => ({
    ...unit,
    text: reconstructUnitText(unit.text),
    section: inferSectionHeading(unit.text) || unit.section,
  }));
}

function shouldJoin(prev: string, next: string): boolean {
  if (/[.:;!?)]$/.test(prev)) return false;
  if (/^(\d+\.|[A-Z]\d|\d+\.\d+|•|- |\u2022)/.test(next)) return false;
  if (prev.length < 24 && /^[A-Z0-9][A-Z0-9 \-/&]{4,}$/.test(prev)) return false;
  return /^[a-z(]/.test(next) || prev.length > 40;
}

export function inferSectionHeading(text: string): string {
  const line = text.split('\n').map((l) => l.trim()).find((l) => l.length > 8);
  if (!line) return '';
  if (line.length <= 90 && /^(chapter|section|annex|appendix|\d+(\.\d+)*)\b/i.test(line)) {
    return line.slice(0, 160);
  }
  return '';
}

export function packUnitsForModel(
  units: DocumentUnit[],
  maxChars: number,
): string {
  const parts: string[] = [];
  let used = 0;
  for (const unit of units) {
    const loc = unit.page
      ? `page ${unit.page}`
      : unit.sheet
        ? `sheet ${unit.sheet}`
        : 'block';
    const block = `[${loc}${unit.section ? ` | ${unit.section}` : ''}]\n${unit.text}`;
    if (used + block.length > maxChars) break;
    parts.push(block);
    used += block.length;
  }
  return parts.join('\n\n');
}