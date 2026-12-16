import {
  DEFAULT_HELP_ARTICLE_ID,
  getHelpArticle,
  HELP_ARTICLES,
  type HelpArticle,
} from '@/content/help'

const SCREEN_TO_HELP_ID: Record<string, string> = {
  home: 'navigation',
  rfps: 'navigation',
  knowledge: 'knowledge',
  assignments: 'assignments',
  qualify: 'qualify',
  answer: 'answer',
  review: 'review',
  export: 'export',
  emails: 'emails',
  settings: 'settings',
  leadership: 'summary',
  help: DEFAULT_HELP_ARTICLE_ID,
}

export function helpArticleFromLocation(
  pathname: string,
  helpDocId?: string | null,
): HelpArticle | null {
  if (pathname.startsWith('/help')) {
    return getHelpArticle(helpDocId ?? DEFAULT_HELP_ARTICLE_ID)
  }
  const stepMatch = pathname.match(/\/workspace\/(\w+)/)
  if (stepMatch?.[1]) {
    const byStep = HELP_ARTICLES.find((a) => a.workspaceStep === stepMatch[1])
    if (byStep) return byStep
  }
  if (pathname.startsWith('/knowledge')) return getHelpArticle('knowledge')
  if (pathname.startsWith('/assignments')) return getHelpArticle('assignments')
  if (pathname.startsWith('/rfps') && !pathname.includes('/workspace/')) {
    return getHelpArticle('navigation')
  }
  if (pathname === '/' || pathname.startsWith('/home')) {
    return getHelpArticle('navigation')
  }
  return null
}

export function helpArticleForScreenKey(screenKey: string): HelpArticle | null {
  const id = SCREEN_TO_HELP_ID[screenKey]
  return id ? getHelpArticle(id) : null
}

export function findHelpArticleByTitle(title: string): HelpArticle | undefined {
  const t = title.trim().toLowerCase()
  return HELP_ARTICLES.find((a) => a.title.toLowerCase() === t)
}

export function helpCatalogTitles(): string {
  return HELP_ARTICLES.filter((a) => !a.isGlossary && a.body.trim())
    .map((a) => `- ${a.title} (${a.group})`)
    .join('\n')
}

export function buildHelpGroundedUserPrompt(
  article: HelpArticle,
  instruction: string,
): string {
  return `${instruction}

Use the Help article below as the main source. Describe what RFP Studio ships today; if the article mentions something not built yet, say so briefly or skip it.

HELP — ${article.group} · ${article.title}
${article.body}`
}

export function formatHelpArticleAsPlainReply(
  article: HelpArticle,
  userPrompt: string,
): string {
  const ask = userPrompt.toLowerCase()
  const body = article.body.replace(/\*\*/g, '').trim()
  const lead =
    ask.includes('what should') || ask.includes('next')
      ? `On **${article.title}**, focus on:\n`
      : `${article.title}\n\n`
  const trimmed = body.length > 2200 ? `${body.slice(0, 2199)}…` : body
  return `${lead.replace(/\*\*/g, '')}${trimmed}`
}

export function resolveHelpForOfflineReply(
  prompt: string,
  pathname: string,
  helpDocId?: string | null,
): HelpArticle | null {
  const explainMatch = /^Explain:\s*(.+)$/i.exec(prompt.trim())
  if (explainMatch?.[1]) {
    const byTitle = findHelpArticleByTitle(explainMatch[1])
    if (byTitle) return byTitle
  }
  const fromPath = helpArticleFromLocation(pathname, helpDocId)
  if (fromPath && pathname.startsWith('/help')) return fromPath
  if (fromPath && /explain|what should|help|step/i.test(prompt)) return fromPath
  return null
}