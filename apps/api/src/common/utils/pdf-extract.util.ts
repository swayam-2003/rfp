import pdfParse from 'pdf-parse';

const PDFJS_NOISE = /Warning:\s*TT:|undefined function:\s*\d+/i;

/**
 * pdf.js prints TrueType "TT: undefined function: 32" on many Indian tender PDFs.
 * That is font-parser noise, not a failed extract. Mute only those lines.
 */
export async function extractPdfText(buffer: Buffer): Promise<string> {
  const pages = await extractPdfPages(buffer, 'document.pdf');
  return pages.map((p) => p.text).join('\n\n');
}

export async function extractPdfPages(
  buffer: Buffer,
  fileName: string,
): Promise<Array<{ file: string; page: number; text: string }>> {
  return withMutedPdfJsNoise(async () => {
    const pages: Array<{ file: string; page: number; text: string }> = [];
    let n = 0;
    await pdfParse(buffer, {
      pagerender: (pageData: { getTextContent: () => Promise<{ items: Array<{ str?: string }> }> }) => {
        n += 1;
        const page = n;
        return pageData.getTextContent().then((content) => {
          const text = (content.items ?? [])
            .map((item) => String(item.str ?? ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
          pages.push({ file: fileName, page, text });
          return `\f${text}`;
        });
      },
    } as never);
    if (!pages.length) {
      const parsed = await pdfParse(buffer);
      return [{ file: fileName, page: 1, text: String(parsed.text ?? '') }];
    }
    return pages;
  });
}

function withMutedPdfJsNoise<T>(run: () => Promise<T>): Promise<T> {
  const log = console.log.bind(console);
  const warn = console.warn.bind(console);
  const error = console.error.bind(console);
  const stderr = process.stderr.write.bind(process.stderr);
  console.log = (...args: unknown[]) => {
    if (!isPdfJsNoise(args[0])) log(...args);
  };
  console.warn = (...args: unknown[]) => {
    if (!isPdfJsNoise(args[0])) warn(...args);
  };
  console.error = (...args: unknown[]) => {
    if (!isPdfJsNoise(args[0])) error(...args);
  };
  process.stderr.write = ((chunk: unknown, ...rest: unknown[]) => {
    if (isPdfJsNoise(chunk)) return true;
    return (stderr as (...a: unknown[]) => boolean)(chunk, ...rest);
  }) as typeof process.stderr.write;
  return run().finally(() => {
    console.log = log;
    console.warn = warn;
    console.error = error;
    process.stderr.write = stderr;
  });
}

function isPdfJsNoise(value: unknown): boolean {
  return PDFJS_NOISE.test(String(value ?? ''));
}