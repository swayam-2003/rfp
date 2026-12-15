/**
 * Shared AI plumbing ported from XpediOo Studio 00.
 * Pure helpers — no Nest dependencies, no side-effects.
 */

// ---------------------------------------------------------------------------
// Budget constants (character limits for kbContext in different features)
// ---------------------------------------------------------------------------
export const KB_BUDGET_DRAFTING = 6_500;
export const KB_BUDGET_ASSESS = 5_000;
export const KB_BUDGET_EXEC_SUMMARY = 4_000;
export const KB_BUDGET_DEFAULT = 7_000;

// ---------------------------------------------------------------------------
// Stop-word set used by the keyword tokeniser
// ---------------------------------------------------------------------------
const STOP = new Set(
  (
    'the and for with that this are shall should must will from have has ' +
    'any all its can not but our your their which into such also each ' +
    'other more than per may been being use used using solution system ' +
    'vendor bidder provide provided support supports required requirement ' +
    'please describe detail details whether able ability'
  ).split(' '),
);

/** Tokenise a string into 3+ letter keywords, minus stop words. */
export function tok(s: string): string[] {
  return (String(s || '').toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter(
    (w) => !STOP.has(w),
  );
}

// ---------------------------------------------------------------------------
// Fact / certificate helpers
// ---------------------------------------------------------------------------
export interface Fact {
  name: string;
  value: string;
}

export interface Certificate {
  name: string;
  issuer?: string;
  number?: string;
  scope?: string;
  expires?: string;
  useInAnswers?: boolean;
}

function certStatus(c: Certificate): { k: string } {
  if (!c.expires) return { k: 'none' };
  const d = Math.ceil(
    (new Date(c.expires + 'T23:59').getTime() - Date.now()) / 864e5,
  );
  if (d < 0) return { k: 'expired' };
  return { k: 'ok' };
}

export function certFacts(certs: Certificate[]): string {
  return certs
    .filter((c) => c.useInAnswers !== false)
    .map((c) => {
      const s = certStatus(c);
      const base =
        `${c.name}` +
        (c.issuer ? ' issued by ' + c.issuer : '') +
        (c.number ? ', certificate no. ' + c.number : '') +
        (c.scope ? ', scope: ' + c.scope : '');
      return s.k === 'expired'
        ? `- CERTIFICATE EXPIRED (do not claim it as current): ${base}, expired ${c.expires}`
        : `- Certificate held: ${base}${c.expires ? ', valid until ' + c.expires : ''}`;
    })
    .join('\n');
}

export function factsText(
  facts: Fact[],
  certs: Certificate[] = [],
): string {
  const a = facts.map((f) => `- ${f.name}: ${f.value}`).join('\n');
  const c = certFacts(certs);
  return [a, c].filter(Boolean).join('\n') || '(none)';
}

// ---------------------------------------------------------------------------
// Knowledge-hub chunk scoring (keyword overlap, no embeddings)
// ---------------------------------------------------------------------------
export interface KbChunk {
  label: string;
  text: string;
  tokens?: Set<string>;
}

/** Build chunks from library Q&A pairs and source-document paragraphs. */
export function buildKbChunks(
  library: Array<{ q: string; a: string }>,
  sources: Array<{ name: string; text: string }>,
): KbChunk[] {
  const ch: KbChunk[] = [];
  for (const l of library) {
    ch.push({
      label: 'Library: ' + (l.q || '').slice(0, 60),
      text: `Q: ${l.q}\nA: ${l.a}`,
    });
  }
  for (const s of sources) {
    const paras = String(s.text || '').split(/\n\s*\n|(?<=\.)\s{2,}/);
    let buf = '';
    for (const p of paras) {
      if ((buf + p).length > 700) {
        if (buf.trim()) ch.push({ label: s.name, text: buf.trim() });
        buf = p;
      } else {
        buf += '\n' + p;
      }
    }
    if (buf.trim()) ch.push({ label: s.name, text: buf.trim() });
  }
  for (const c of ch) c.tokens = new Set(tok(c.text));
  return ch;
}

/**
 * Retrieve the best-matching knowledge chunks for a query,
 * packed up to `max` characters. Keyword overlap scoring.
 */
export function kbContext(
  chunks: KbChunk[],
  queryText: string,
  max: number = KB_BUDGET_DEFAULT,
): string {
  const q = new Set(tok(queryText));
  const scored = chunks
    .map((c) => {
      let s = 0;
      q.forEach((w) => {
        if (c.tokens?.has(w)) s++;
      });
      return { c, s };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);

  let out = '';
  for (const { c } of scored) {
    const piece = `[${c.label}]\n${c.text}\n\n`;
    if (out.length + piece.length > max) break;
    out += piece;
  }
  return out || '(no matching knowledge found)';
}

// ---------------------------------------------------------------------------
// Vertical playbook helper
// ---------------------------------------------------------------------------
export interface Vertical {
  name: string;
  approach?: string;
  regs?: string;
  priorities?: string;
  modules?: string;
  evaluation?: string;
}

export function playbookText(v: Vertical | null, name?: string): string {
  if (!v) {
    return name ? `Vertical: ${name} (no playbook saved yet).` : '';
  }
  return (
    `Vertical: ${v.name}\n` +
    `How to approach: ${v.approach || '-'}\n` +
    `Regulations and standards buyers in this vertical often cite: ${v.regs || '-'}\n` +
    `What these buyers care about most: ${v.priorities || '-'}\n` +
    `Typical modules: ${v.modules || '-'}\n` +
    `How they usually evaluate: ${v.evaluation || '-'}`
  );
}

/** Today as YYYY-MM-DD. */
export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
