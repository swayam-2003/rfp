import { Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { HelpArticleBody } from '@/components/help/HelpArticleBody'
import { Button } from '@/components/ui/button'
import { useAssistant } from '@/context/assistant-context'
import { useScreenTour } from '@/context/screen-tour-context'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { allGlossaryTerms } from '@/content/help/glossary'
import {
  canAskXpediOoAboutArticle,
  DEFAULT_HELP_ARTICLE_ID,
  getHelpArticle,
  HELP_ARTICLES,
  HELP_DOC_GROUPS,
  screenTourKeyForArticle,
  type HelpArticle,
} from '@/content/help'

export function HelpPage() {
  const { showMeOnScreen, startTour } = useScreenTour()
  const { askXpediOoAboutHelpTopic, setPanelOpen } = useAssistant()
  const [searchParams, setSearchParams] = useSearchParams()
  const docId = searchParams.get('doc') ?? DEFAULT_HELP_ARTICLE_ID
  const [query, setQuery] = useState('')
  const active = getHelpArticle(docId)
  const q = query.trim().toLowerCase()

  const searchResults = useMemo(() => {
    if (!q) return null
    const pages = HELP_ARTICLES.filter(
      (a) => !a.isGlossary && `${a.title} ${a.body}`.toLowerCase().includes(q),
    )
    const glossary = Object.entries(allGlossaryTerms()).filter(([term, def]) =>
      `${term} ${def}`.toLowerCase().includes(q),
    )
    return { pages, glossary }
  }, [q])

  const index = HELP_ARTICLES.findIndex((a) => a.id === active.id)
  const prev = index > 0 ? HELP_ARTICLES[index - 1] : null
  const next = index < HELP_ARTICLES.length - 1 ? HELP_ARTICLES[index + 1] : null

  function openDoc(id: string) {
    setSearchParams({ doc: id })
    setQuery('')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Help"
        description="How the RFP workspace works — steps, roles, knowledge, and glossary."
      />

      <Input
        placeholder="Search help and glossary…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-md"
        aria-label="Search help"
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <Card className="h-fit lg:sticky lg:top-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Contents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {HELP_DOC_GROUPS.map((group) => (
              <div key={group}>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group}
                </p>
                <ul className="space-y-0.5">
                  {HELP_ARTICLES.filter((a) => a.group === group).map((article) => (
                    <li key={article.id}>
                      <button
                        type="button"
                        className={cn(
                          'w-full rounded-md px-2 py-1.5 text-left hover:bg-muted/60',
                          article.id === active.id && !q ? 'bg-muted font-medium' : '',
                        )}
                        onClick={() => openDoc(article.id)}
                      >
                        {article.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            {searchResults ? (
              <SearchResults results={searchResults} onOpen={openDoc} query={query} />
            ) : active.isGlossary ? (
              <GlossaryView filter={query} onClearFilter={() => setQuery('')} />
            ) : (
              <>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {active.group}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-foreground">{active.title}</h2>
                <HelpArticleActions
                  article={active}
                  onShowMe={(key) => {
                    setPanelOpen(false)
                    showMeOnScreen(key)
                  }}
                  onShowCurrentScreen={() => startTour()}
                  onAskXpediOo={() => askXpediOoAboutHelpTopic(active.title)}
                />
                <div className="my-4 border-b border-border" />
                <HelpArticleBody markdown={active.body} />
                <nav className="mt-8 flex items-center justify-between border-t border-border pt-4 text-sm">
                  {prev ? (
                    <button type="button" className="text-primary hover:underline" onClick={() => openDoc(prev.id)}>
                      ← {prev.title}
                    </button>
                  ) : (
                    <span />
                  )}
                  {next ? (
                    <button type="button" className="text-primary hover:underline" onClick={() => openDoc(next.id)}>
                      {next.title} →
                    </button>
                  ) : null}
                </nav>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function HelpArticleActions({
  article,
  onShowMe,
  onShowCurrentScreen,
  onAskXpediOo,
}: {
  article: HelpArticle
  onShowMe: (tourKey: string) => void
  onShowCurrentScreen: () => void
  onAskXpediOo: () => void
}) {
  const tourKey = screenTourKeyForArticle(article)
  const showTour = Boolean(tourKey)
  const showAsk = canAskXpediOoAboutArticle(article)
  if (!showTour && !showAsk) return null
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {showTour ? (
        <Button type="button" size="sm" onClick={() => onShowMe(tourKey!)}>
          <Sparkles className="mr-1.5 h-4 w-4" aria-hidden />
          Show me on screen
        </Button>
      ) : (
        <Button type="button" size="sm" variant="outline" onClick={onShowCurrentScreen}>
          <Sparkles className="mr-1.5 h-4 w-4" aria-hidden />
          Show me how (this screen)
        </Button>
      )}
      {showAsk ? (
        <Button type="button" size="sm" variant="outline" onClick={onAskXpediOo}>
          Ask XpediOo about this
        </Button>
      ) : null}
    </div>
  )
}

function SearchResults({
  results,
  query,
  onOpen,
}: {
  query: string
  onOpen: (id: string) => void
  results: {
    pages: HelpArticle[]
    glossary: Array<[string, string]>
  }
}) {
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Results for “{query.trim()}”</h2>
      {results.pages.length ? (
        <ul className="space-y-2">
          {results.pages.map((page) => (
            <li key={page.id}>
              <button
                type="button"
                className="w-full rounded-md border border-border px-3 py-2 text-left hover:bg-muted/50"
                onClick={() => onOpen(page.id)}
              >
                <span className="font-medium text-foreground">{page.title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{page.group}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No pages match.</p>
      )}
      {results.glossary.length ? (
        <div>
          <h3 className="mb-2 font-semibold">Glossary</h3>
          <dl className="space-y-3 text-sm">
            {results.glossary.slice(0, 12).map(([term, def]) => (
              <div key={term}>
                <dt className="font-medium text-foreground">{term}</dt>
                <dd className="text-muted-foreground">{def}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  )
}

function GlossaryView({
  filter,
  onClearFilter,
}: {
  filter: string
  onClearFilter: () => void
}) {
  const [local, setLocal] = useState('')
  const needle = (local || filter).trim().toLowerCase()
  const terms = Object.entries(allGlossaryTerms())
    .sort(([a], [b]) => a.localeCompare(b))
    .filter(([term, def]) => !needle || `${term} ${def}`.toLowerCase().includes(needle))

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Glossary</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Terms you will meet in RFPs and in the workspace.
        </p>
      </div>
      <Input
        placeholder="Filter terms…"
        value={local}
        onChange={(e) => {
          setLocal(e.target.value)
          if (filter) onClearFilter()
        }}
        className="max-w-sm"
      />
      <dl className="space-y-4 text-sm">
        {terms.map(([term, def]) => (
          <div key={term}>
            <dt className="font-semibold text-foreground">{term}</dt>
            <dd className="mt-0.5 text-muted-foreground">{def}</dd>
          </div>
        ))}
      </dl>
      {!terms.length ? (
        <p className="text-sm text-muted-foreground">No terms match your filter.</p>
      ) : null}
    </div>
  )
}