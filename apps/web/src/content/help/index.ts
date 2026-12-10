import articles from './help-articles.json'

export type HelpArticle = {
  id: string
  group: string
  title: string
  isGlossary?: boolean
  workspaceStep?: string | null
  screenTour?: string | null
  body: string
}

export const HELP_DOC_GROUPS = [
  'Getting started',
  'Working on an RFP',
  'Team and tracking',
  'Knowledge',
  'Administration',
  'Reference',
] as const

export const HELP_ARTICLES = articles as HelpArticle[]

const byId = new Map(HELP_ARTICLES.map((article) => [article.id, article]))

export function getHelpArticle(id: string): HelpArticle {
  return byId.get(id) ?? HELP_ARTICLES[0]
}

export function helpArticleForWorkspaceStep(step: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((a) => a.workspaceStep === step)
}

export const DEFAULT_HELP_ARTICLE_ID = 'welcome'

/** Tour key used by Show me on screen (classic studio `data-showme`). */
export function screenTourKeyForArticle(article: HelpArticle): string | null {
  if (article.isGlossary) return null
  if (article.screenTour) return article.screenTour
  if (article.workspaceStep) return article.workspaceStep
  if (article.id === 'knowledge' || article.id === 'certificates' || article.id === 'gaps') {
    return 'knowledge'
  }
  if (article.id === 'assignments' || article.id === 'routing') return 'assignments'
  if (article.id === 'first-rfp') return 'qualify'
  if (article.id === 'navigation' || article.id === 'welcome' || article.id === 'new-rfp') {
    return 'home'
  }
  if (article.id === 'summary') return 'rfps'
  return null
}

export function canAskXpediOoAboutArticle(article: HelpArticle): boolean {
  return !article.isGlossary && article.body.trim().length > 0
}