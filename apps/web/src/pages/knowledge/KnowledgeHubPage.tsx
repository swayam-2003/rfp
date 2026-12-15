import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import {
  deleteFact,
  deleteLibraryEntry,
  deleteSource,
  patchSource,
  saveFact,
  saveLibraryEntry,
  uploadKnowledgeSource,
} from '@/features/knowledge/api'
import type {
  CertEntry,
  FactEntry,
  GapEntry,
  LibraryEntry,
  MediaEntry,
  SourceEntry,
} from '@/features/knowledge/knowledge-types'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import { mapFactEntry } from '@/lib/workspace/workspace-document'
import { cn } from '@/lib/utils'
import { SourceDocumentPreviewDialog } from '@/features/knowledge/SourceDocumentPreviewDialog'

function fmtDate(v?: string | number) {
  if (!v) return '—'
  if (typeof v === 'number') {
    return new Date(v).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }
  return v
}

export function KnowledgeHubPage() {
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const canEdit = can('kb.edit')
  const canSeeGaps = can('gaps.view')
  const canManageCerts = can('certs.manage')
  const isAdmin = can('settings.manage')

  const factsQuery = useLiveDocumentCollection<FactEntry>('facts', mapFactEntry)
  const libraryQuery = useLiveDocumentCollection<LibraryEntry>('library', (row) => {
    const d = row.data
    return {
      id: row.id,
      q: String(d.q ?? ''),
      a: String(d.a ?? ''),
      tags: Array.isArray(d.tags) ? (d.tags as string[]) : [],
      buyer: String(d.buyer ?? ''),
      compliance: String(d.compliance ?? ''),
      reviewed: String(d.reviewed ?? ''),
      section: String(d.section ?? ''),
      createdAt: typeof d.createdAt === 'number' ? d.createdAt : undefined,
    }
  })
  const sourcesQuery = useLiveDocumentCollection<SourceEntry>('sources')
  const mediaQuery = useLiveDocumentCollection<MediaEntry>('media')
  const certsQuery = useLiveDocumentCollection<CertEntry>('certs')
  const gapsQuery = useLiveDocumentCollection<GapEntry>('gaps', (row) => {
    const d = row.data
    return {
      id: row.id,
      q: String(d.q ?? ''),
      title: String(d.title ?? ''),
      ref: String(d.ref ?? ''),
      note: String(d.note ?? ''),
      type: String(d.type ?? ''),
      buyer: String(d.buyer ?? ''),
      status: String(d.status ?? ''),
      eta: String(d.eta ?? ''),
      rfpId: String(d.rfpId ?? ''),
      reqId: String(d.reqId ?? ''),
    }
  })
  const templatesQuery =
    useLiveDocumentCollection<{ id: string; name?: string; content?: string }>('tpl')

  const facts = factsQuery.data ?? []
  const library = libraryQuery.data ?? []
  const sources = sourcesQuery.data ?? []
  const media = mediaQuery.data ?? []
  const certs = certsQuery.data ?? []
  const gaps = gapsQuery.data ?? []
  const templates = templatesQuery.data ?? []
  const refetchFacts = factsQuery.refetch
  const refetchLib = libraryQuery.refetch
  const refetchSources = sourcesQuery.refetch

  function countLabel(n: number, loading: boolean) {
    if (loading && n === 0) return '…'
    return String(n)
  }

  const [tab, setTab] = useState('facts')
  const [libq, setLibq] = useState('')
  const [factName, setFactName] = useState('')
  const [factValue, setFactValue] = useState('')
  const [newQ, setNewQ] = useState('')
  const [newA, setNewA] = useState('')
  const [uploading, setUploading] = useState(false)
  const [restrictNext, setRestrictNext] = useState(false)
  const [viewSource, setViewSource] = useState<SourceEntry | null>(null)

  const filteredLib = useMemo(() => {
    const q = libq.trim().toLowerCase()
    const list = [...library].sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0),
    )
    if (!q) return list
    return list.filter((l) =>
      `${l.q} ${l.a} ${(l.tags ?? []).join(' ')}`.toLowerCase().includes(q),
    )
  }, [library, libq])

  const sortedFacts = useMemo(
    () =>
      [...facts].sort((a, b) =>
        String(a.name ?? '').localeCompare(String(b.name ?? '')),
      ),
    [facts],
  )

  async function onUploadSources(files: FileList | File[]) {
    if (!canEdit) return
    setUploading(true)
    try {
      let lib = 0
      let factN = 0
      for (const file of Array.from(files)) {
        const res = await uploadKnowledgeSource(file, getAccessToken(), {
          restricted: restrictNext,
          parse: true,
        })
        lib += res.libraryCount
        factN += res.factCount
      }
      toast.success(
        `Uploaded. Added ${lib} library answers` +
          (factN ? ` and ${factN} facts` : ''),
      )
      void refetchSources()
      void refetchLib()
      void refetchFacts()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader
        title="Knowledge hub"
        description="Everything the AI is allowed to answer from. Approved answers are added to the library automatically."
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList
          className="flex h-auto w-full flex-wrap justify-start gap-1"
          data-tour="knowledge-tabs"
        >
          <TabsTrigger value="facts">
            Approved facts{' '}
            <span className="ml-1 text-muted-foreground">
              {countLabel(facts.length, factsQuery.isLoading)}
            </span>
          </TabsTrigger>
          <TabsTrigger value="library">
            Answer library{' '}
            <span className="ml-1 text-muted-foreground">
              {countLabel(library.length, libraryQuery.isLoading)}
            </span>
          </TabsTrigger>
          <TabsTrigger value="docs">
            Source documents{' '}
            <span className="ml-1 text-muted-foreground">
              {countLabel(sources.length, sourcesQuery.isLoading)}
            </span>
          </TabsTrigger>
          <TabsTrigger value="media">
            Diagrams & images{' '}
            <span className="ml-1 text-muted-foreground">
              {countLabel(media.length, mediaQuery.isLoading)}
            </span>
          </TabsTrigger>
          <TabsTrigger value="certs">
            Certificates{' '}
            <span className="ml-1 text-muted-foreground">
              {countLabel(certs.length, certsQuery.isLoading)}
            </span>
          </TabsTrigger>
          <TabsTrigger value="tpl">
            Golden template{' '}
            <span className="ml-1 text-muted-foreground">
              {countLabel(templates.length, templatesQuery.isLoading)}
            </span>
          </TabsTrigger>
          {canSeeGaps ? (
            <TabsTrigger value="gaps">
              Product gaps{' '}
              <span className="ml-1 text-muted-foreground">
                {countLabel(gaps.length, gapsQuery.isLoading)}
              </span>
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="facts" className="mt-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="mb-3 text-xs text-muted-foreground">
              Checked numbers and statements that must read the same in every bid. The
              AI always uses these exact values, and they win if an answer disagrees.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="w-[34%] py-2 pr-2 font-medium">Fact</th>
                    <th className="py-2 pr-2 font-medium">Value</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {factsQuery.isLoading ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-6 text-center text-muted-foreground"
                      >
                        Loading facts…
                      </td>
                    </tr>
                  ) : null}
                  {!factsQuery.isLoading &&
                    sortedFacts.map((f) => (
                      <tr key={f.id} className="border-b border-border/60 align-top">
                        <td className="py-2.5 pr-3 text-sm font-medium text-foreground">
                          {f.name || '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-sm text-foreground whitespace-pre-wrap">
                          {f.value || '—'}
                        </td>
                        <td className="py-2 text-right">
                          {canEdit ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                void deleteFact(getAccessToken(), f.id)
                                  .then(() => refetchFacts())
                                  .then(() => toast.success('Fact removed'))
                              }
                            >
                              ×
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  {!factsQuery.isLoading && !sortedFacts.length ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-6 text-center text-muted-foreground"
                      >
                        No approved facts yet.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
            {canEdit ? (
              <form
                className="mt-3 flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!factName.trim() || !factValue.trim()) return
                  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
                  void saveFact(getAccessToken(), id, {
                    name: factName.trim(),
                    value: factValue.trim(),
                  })
                    .then(() => {
                      setFactName('')
                      setFactValue('')
                      return refetchFacts()
                    })
                    .then(() => toast.success('Fact added'))
                }}
              >
                <Input
                  className="min-w-[12rem] flex-1"
                  placeholder="Fact, e.g. Uptime SLA (SaaS)"
                  value={factName}
                  onChange={(e) => setFactName(e.target.value)}
                />
                <Input
                  className="min-w-[12rem] flex-1"
                  placeholder="Value, e.g. 99.9%"
                  value={factValue}
                  onChange={(e) => setFactValue(e.target.value)}
                />
                <Button type="submit">Add</Button>
              </form>
            ) : null}
          </div>
        </TabsContent>

        <TabsContent value="library" className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input
              className="max-w-sm"
              placeholder="Search answers"
              value={libq}
              onChange={(e) => setLibq(e.target.value)}
            />
            {canEdit ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (!newQ && !newA) {
                    setNewQ(' ')
                    return
                  }
                  if (!newQ.trim() || !newA.trim()) {
                    toast.error('Add both a question and an answer')
                    return
                  }
                  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
                  void saveLibraryEntry(getAccessToken(), id, {
                    q: newQ.trim(),
                    a: newA.trim(),
                    tags: ['manual'],
                    reviewed: new Date().toISOString().slice(0, 10),
                    createdAt: Date.now(),
                  })
                    .then(() => {
                      setNewQ('')
                      setNewA('')
                      return refetchLib()
                    })
                    .then(() => toast.success('Answer added'))
                }}
              >
                + Add answer
              </Button>
            ) : null}
          </div>
          {newQ !== '' || newA !== '' ? (
            <div className="space-y-2 rounded-lg border border-border bg-card p-3">
              <Input
                placeholder="Question / requirement heading"
                value={newQ.trimStart()}
                onChange={(e) => setNewQ(e.target.value)}
              />
              <textarea
                className="min-h-24 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                placeholder="Answer body"
                value={newA}
                onChange={(e) => setNewA(e.target.value)}
              />
            </div>
          ) : null}
          {filteredLib.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              {library.length
                ? 'No answers match.'
                : 'The library fills itself as you approve answers — and when you upload RFPs or source documents that already contain Q&A.'}
            </div>
          ) : (
            filteredLib.slice(0, 200).map((l) => (
              <div
                key={l.id}
                className="rounded-lg border border-border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="font-semibold leading-snug text-foreground">
                    {l.q}
                  </div>
                  {canEdit ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="shrink-0"
                      onClick={() =>
                        void deleteLibraryEntry(getAccessToken(), l.id)
                          .then(() => refetchLib())
                          .then(() => toast.success('Answer deleted'))
                      }
                    >
                      ×
                    </Button>
                  ) : null}
                </div>
                <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                  {l.a}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {l.compliance ? (
                    <span className="rounded-full bg-muted px-2 py-0.5">
                      {l.compliance}
                    </span>
                  ) : null}
                  {(l.tags ?? []).map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-primary/10 px-2 py-0.5 text-primary"
                    >
                      {t}
                    </span>
                  ))}
                  {l.buyer ? <span>from {l.buyer}</span> : null}
                  <span>· reviewed {fmtDate(l.reviewed)}</span>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="docs" className="mt-4 space-y-4">
          <div
            className={cn(
              'rounded-lg border border-dashed border-border bg-card px-4 py-10 text-center',
              canEdit && 'cursor-pointer',
            )}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              if (e.dataTransfer.files?.length)
                void onUploadSources(e.dataTransfer.files)
            }}
          >
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              ↑
            </div>
            <h3 className="text-base font-semibold">Add product documents</h3>
            <p className="mx-auto mt-1 max-w-lg text-xs text-muted-foreground">
              Datasheets, past RFP responses, security policies, case studies. PDF,
              Word, Excel or text. AI parses Q&A into the Answer library.
            </p>
            {canEdit ? (
              <>
                <Button
                  type="button"
                  className="mt-4"
                  disabled={uploading}
                  onClick={() => {
                    const input = document.createElement('input')
                    input.type = 'file'
                    input.multiple = true
                    input.accept = '.pdf,.docx,.doc,.txt,.xlsx,.xls,.csv'
                    input.onchange = () => {
                      if (input.files?.length) void onUploadSources(input.files)
                    }
                    input.click()
                  }}
                >
                  {uploading ? 'Uploading…' : 'Choose files'}
                </Button>
                {isAdmin ? (
                  <label className="mt-3 block cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      className="mr-2"
                      checked={restrictNext}
                      onChange={(e) => setRestrictNext(e.target.checked)}
                    />
                    Mark these uploads as restricted
                  </label>
                ) : null}
              </>
            ) : null}
            <p className="mx-auto mt-3 max-w-xl text-xs text-muted-foreground">
              Restricted documents are still used by AI when drafting answers. Only
              Admins and the people chosen in Settings → Roles and access can open
              them, and attaching one to an RFP needs approval.
            </p>
          </div>

          {sources.length ? (
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Document</th>
                    <th className="px-3 py-2 font-medium">Access</th>
                    <th className="px-3 py-2 font-medium">Size</th>
                    <th className="px-3 py-2 font-medium">Added</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {[...sources]
                    .sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0))
                    .map((s) => (
                      <tr key={s.id} className="border-b border-border/60">
                        <td className="px-3 py-2">
                          <div className="font-medium">
                            {s.restricted ? '🔒 ' : ''}
                            {s.name}
                          </div>
                          {s.origin ? (
                            <div className="text-xs text-muted-foreground">
                              {s.origin}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-xs',
                              s.restricted
                                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200'
                                : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200',
                            )}
                          >
                            {s.restricted ? 'Restricted' : 'Everyone'}
                          </span>
                          {isAdmin ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="ml-1"
                              onClick={() =>
                                void patchSource(getAccessToken(), s.id, {
                                  restricted: !s.restricted,
                                }).then(() => refetchSources())
                              }
                            >
                              {s.restricted ? 'Make open' : 'Restrict'}
                            </Button>
                          ) : null}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {Math.round((s.chars ?? 0) / 1000)}k characters
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {fmtDate(s.addedAt)}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setViewSource(s)}
                          >
                            View
                          </Button>
                          {canEdit ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                void deleteSource(getAccessToken(), s.id)
                                  .then(() => refetchSources())
                                  .then(() => toast.success('Removed'))
                              }
                            >
                              ×
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : null}

          <SourceDocumentPreviewDialog
            source={viewSource}
            onClose={() => setViewSource(null)}
          />
        </TabsContent>

        <TabsContent value="media" className="mt-4">
          <Emptyish
            title="Diagrams & images"
            body={
              media.length
                ? `${media.length} items in the media library.`
                : 'Upload architecture diagrams and screenshots here in a later pass — collection is ready.'
            }
          />
        </TabsContent>

        <TabsContent value="certs" className="mt-4">
          <Emptyish
            title="Certificates"
            body={
              certs.length
                ? `${certs.length} certificates on file.`
                : canManageCerts
                  ? 'No certificates yet. Add them when you renew OEM or security certs.'
                  : 'No certificates on file.'
            }
          />
        </TabsContent>

        <TabsContent value="tpl" className="mt-4">
          <div className="rounded-lg border border-border bg-card p-6">
            <h3 className="text-base font-semibold">Golden template</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {templates.length
                ? `${templates.length} template sections on file.`
                : 'Upload or create the ideal response template that AI uses as a baseline for every new RFP.'}
            </p>
            {templates.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {templates.map((t) => (
                  <li
                    key={t.id}
                    className="rounded-md border border-border bg-muted/20 px-3 py-2"
                  >
                    <div className="font-medium text-sm">
                      {(t as Record<string, unknown>).name as string ?? t.id}
                    </div>
                    {(t as Record<string, unknown>).content ? (
                      <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {String((t as Record<string, unknown>).content)}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </TabsContent>

        {canSeeGaps ? (
          <TabsContent value="gaps" className="mt-4">
            <div className="rounded-lg border border-border bg-card p-4">
              <h3 className="text-base font-semibold">Product gaps</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Requirements we cannot fully meet — tracked from answers and
                reviews so product can prioritise.
              </p>
              {gapsQuery.isLoading ? (
                <p className="mt-4 text-sm text-muted-foreground">Loading gaps…</p>
              ) : null}
              {!gapsQuery.isLoading && !gaps.length ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Gaps tagged from the Answer step will appear here.
                </p>
              ) : null}
              {!gapsQuery.isLoading && gaps.length ? (
                <ul className="mt-4 max-h-[28rem] space-y-2 overflow-y-auto">
                  {[...gaps]
                    .sort((a, b) =>
                      String(a.buyer ?? '').localeCompare(String(b.buyer ?? '')),
                    )
                    .map((g) => {
                      const title = (g.q || g.title || '').trim() || 'Untitled gap'
                      return (
                        <li
                          key={g.id}
                          className="rounded-md border border-border bg-background px-3 py-2"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="text-sm font-medium text-foreground">
                              {g.ref ? `${g.ref} · ` : ''}
                              {title.slice(0, 160)}
                              {title.length > 160 ? '…' : ''}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {[g.buyer, g.type, g.status, g.eta]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                          {g.note ? (
                            <p className="mt-1 text-xs text-muted-foreground whitespace-pre-wrap">
                              {g.note}
                            </p>
                          ) : null}
                        </li>
                      )
                    })}
                </ul>
              ) : null}
            </div>
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  )
}

function Emptyish({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
    </div>
  )
}
