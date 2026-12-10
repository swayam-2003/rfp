import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const monorepoParent = path.join(repoRoot, '..')
const source = path.join(
  monorepoParent,
  'Copy of XpediOo-RFP-Studio-React/rfp-studio/src/studio/features/help.js',
)
const out = path.join(repoRoot, 'apps/web/src/content/help/help-articles.json')

const text = fs.readFileSync(source, 'utf8')
const start = text.indexOf('export const DOCS=[')
const end = text.indexOf('export const DOC_GROUPS')
if (start < 0 || end < 0) throw new Error('Could not locate DOCS in help.js')

const docsLiteral = text.slice(start + 'export const DOCS='.length, end).trim().replace(/;$/, '')
// eslint-disable-next-line no-new-func
const DOCS = new Function(`return ${docsLiteral}`)()

const articles = DOCS.map((d) => ({
  id: d.id,
  group: d.g,
  title: d.t,
  isGlossary: Boolean(d.gloss),
  workspaceStep:
    d.tour ??
    d.ctx?.find((c) =>
      ['qualify', 'answer', 'review', 'export', 'emails'].includes(c),
    ) ??
    null,
  body: d.b ?? '',
}))

fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify(articles, null, 2))
console.log(`Wrote ${articles.length} articles to ${out}`)