import * as fs from 'fs';
import * as path from 'path';
import { parseExcelBuffer } from './spreadsheet.parser';

const CIRCANA = path.resolve(
  process.cwd(),
  '../../RFP/Circana/Circana RFP.xlsx',
);

describe('Circana RFP.xlsx', () => {
  const skip = !fs.existsSync(CIRCANA);

  (skip ? it.skip : it)('parses requirements grid and RFP card metadata', async () => {
    const buf = fs.readFileSync(CIRCANA);
    const parsed = await parseExcelBuffer(buf, 'Circana RFP.xlsx');
    expect(parsed.requirements.length).toBeGreaterThan(200);
    expect(parsed.card.buyer).toMatch(/circana/i);
    expect(parsed.card.title.length).toBeGreaterThan(5);
    const itsm = parsed.requirements.find((r) =>
      /ITSM tool is ITIL certified/i.test(r.text),
    );
    expect(itsm?.section).toMatch(/certification/i);
    expect(itsm?.mandatory).toBe(true);
  });
});