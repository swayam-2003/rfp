import articles from './help-articles.json'
import { isKnownScreenTour } from '@/features/screen-tour/screen-tours'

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

/** Help pages that may launch **Show me on screen** (steps 1–5 + Knowledge hub). */
export const SHOW_ON_SCREEN_ARTICLE_IDS = new Set([
  'qualify',
  'answer',
  'review',
  'export',
  'emails',
  'knowledge',
])

const byId = new Map(HELP_ARTICLES.map((article) => [article.id, article]))

export function getHelpArticle(id: string): HelpArticle {
  return byId.get(id) ?? HELP_ARTICLES[0]
}

export function helpArticleForWorkspaceStep(step: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((a) => a.workspaceStep === step)
}

export const DEFAULT_HELP_ARTICLE_ID = 'welcome'

export function screenTourKeyForArticle(article: HelpArticle): string | null {
  if (!SHOW_ON_SCREEN_ARTICLE_IDS.has(article.id)) return null
  const key =
    article.screenTour ??
    article.workspaceStep ??
    (article.id === 'knowledge' ? 'knowledge' : article.id)
  if (!key || !isKnownScreenTour(key)) return null
  return key
}

export function canAskXpediOoAboutArticle(article: HelpArticle): boolean {
  return !article.isGlossary && article.body.trim().length > 0
}