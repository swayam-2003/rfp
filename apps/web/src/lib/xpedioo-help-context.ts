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

Summarize in your own words for the user. Do not paste the Help article verbatim.

HELP — ${article.group} · ${article.title}
${article.body}`
}

export function resolveHelpArticleForExplain(
  prompt: string,
  pathname: string,
  helpDocId?: string | null,
): HelpArticle | null {
  const explainMatch = /^Explain:\s*(.+)$/i.exec(prompt.trim())
  if (explainMatch?.[1]) {
    const byTitle = findHelpArticleByTitle(explainMatch[1])
    if (byTitle) return byTitle
  }
  if (/explain this step|what should i do next/i.test(prompt.trim())) {
    return helpArticleFromLocation(pathname, helpDocId)
  }
  return null
}