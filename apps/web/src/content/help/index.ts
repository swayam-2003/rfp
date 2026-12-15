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

const byId = new Map(HELP_ARTICLES.map((article) => [article.id, article]))

export function getHelpArticle(id: string): HelpArticle {
  return byId.get(id) ?? HELP_ARTICLES[0]
}

export function helpArticleForWorkspaceStep(step: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((a) => a.workspaceStep === step)
}

export const DEFAULT_HELP_ARTICLE_ID = 'welcome'

/** Help articles that map to a live in-app tour (features we can highlight today). */
const ARTICLE_SCREEN_TOUR: Record<string, string> = {
  welcome: 'home',
  navigation: 'home',
  'new-rfp': 'home',
  'first-rfp': 'qualify',
  qualify: 'qualify',
  answer: 'answer',
  review: 'review',
  export: 'export',
  emails: 'emails',
  knowledge: 'knowledge',
  assignments: 'assignments',
  routing: 'assignments',
}

/** Tour key for **Show me on screen**, or null when no guided tour exists. */
export function screenTourKeyForArticle(article: HelpArticle): string | null {
  if (article.isGlossary) return null
  const key =
    article.screenTour ??
    ARTICLE_SCREEN_TOUR[article.id] ??
    (article.workspaceStep && isKnownScreenTour(article.workspaceStep)
      ? article.workspaceStep
      : null)
  if (!key || !isKnownScreenTour(key)) return null
  return key
}

export function canAskXpediOoAboutArticle(article: HelpArticle): boolean {
  return !article.isGlossary && article.body.trim().length > 0
}