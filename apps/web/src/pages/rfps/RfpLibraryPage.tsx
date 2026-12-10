import { useMemo, useState } from 'react'
import { ChevronRight, Download, File, Folder } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useApiQuery } from '@/hooks/use-api-query'
import { useAuth } from '@/context/auth-context'
import { API_BASE_URL } from '@/lib/api-config'
import { cn } from '@/lib/utils'

type LibraryClient = {
  slug: string
  name: string
  fileCount: number
}

type LibraryFile = {
  name: string
  relativePath: string
  kind: 'file' | 'directory'
  size?: number
  extension?: string
}

export function RfpLibraryPage() {
  const [clientSlug, setClientSlug] = useState<string | null>(null)
  const [relativePath, setRelativePath] = useState('')
  const { getAccessToken } = useAuth()

  const { data: clients, isLoading: clientsLoading } = useApiQuery<LibraryClient[]>(
    ['rfp-library', 'clients'],
    '/rfp-library/clients',
  )

  const pathQuery = useMemo(() => {
    if (!clientSlug) return null
    const params = new URLSearchParams()
    if (relativePath) params.set('path', relativePath)
    const q = params.toString()
    return `/rfp-library/clients/${encodeURIComponent(clientSlug)}${q ? `?${q}` : ''}`
  }, [clientSlug, relativePath])

  const { data: entries, isLoading: entriesLoading } = useApiQuery<LibraryFile[]>(
    ['rfp-library', clientSlug, relativePath],
    pathQuery ?? '/rfp-library/clients',
    { enabled: Boolean(clientSlug && pathQuery) },
  )

  const crumbs = relativePath ? relativePath.split('/') : []

  function enterFolder(name: string) {
    setRelativePath((p) => (p ? `${p}/${name}` : name))
  }

  function goCrumb(index: number) {
    if (index < 0) {
      setRelativePath('')
      return
    }
    setRelativePath(crumbs.slice(0, index + 1).join('/'))
  }

  function downloadFile(path: string) {
    const token = getAccessToken()
    const url = `${API_BASE_URL}/rfp-library/clients/${encodeURIComponent(clientSlug!)}/download?path=${encodeURIComponent(path)}`
    fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((res) => {
        if (!res.ok) throw new Error('Download failed')
        return res.blob()
      })
      .then((blob) => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = path.split('/').pop() ?? 'file'
        a.click()
        URL.revokeObjectURL(a.href)
      })
      .catch(() => {
        /* toast optional */
      })
  }

  return (
    <div>
      <PageHeader
        title="RFP library"
        description="Browse customer folders and source files from the repository library. Nothing here is hardcoded — content is read from disk at runtime."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(13.75rem,17.5rem)_1fr]">
        <Card className="h-fit border-border bg-card">
          <CardContent className="p-0">
            <p className="border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Customers
            </p>
            <ul className="max-h-[32rem] overflow-y-auto p-2">
              {clientsLoading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="mb-2 h-10 w-full rounded-lg" />
                ))}
              {clients?.map((c) => (
                <li key={c.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      setClientSlug(c.slug)
                      setRelativePath('')
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                      clientSlug === c.slug
                        ? 'bg-primary/10 font-medium text-primary'
                        : 'hover:bg-muted/60',
                    )}
                  >
                    <span className="truncate">{c.name}</span>
                    <Badge variant="secondary" className="ml-2 shrink-0 font-normal">
                      {c.fileCount}
                    </Badge>
                  </button>
                </li>
              ))}
              {!clientsLoading && (!clients || clients.length === 0) && (
                <li className="px-3 py-6 text-sm text-muted-foreground">
                  No library folders found. Set RFP_LIBRARY_ROOT or add folders under{' '}
                  <code className="text-xs">rfp-xpedioo/RFP</code>.
                </li>
              )}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4 md:p-6">
            {!clientSlug ? (
              <p className="text-sm text-muted-foreground">
                Select a customer on the left to browse RFP documents.
              </p>
            ) : (
              <>
                <nav className="mb-4 flex flex-wrap items-center gap-1 text-sm">
                  <button
                    type="button"
                    className="font-medium text-primary hover:underline"
                    onClick={() => goCrumb(-1)}
                  >
                    {clientSlug}
                  </button>
                  {crumbs.map((part, i) => (
                    <span key={part} className="flex items-center gap-1">
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                      <button
                        type="button"
                        className="text-primary hover:underline"
                        onClick={() => goCrumb(i)}
                      >
                        {part}
                      </button>
                    </span>
                  ))}
                </nav>

                <div className="overflow-hidden rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead className="w-24">Type</TableHead>
                        <TableHead className="w-28 text-right">Size</TableHead>
                        <TableHead className="w-24 text-right" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entriesLoading &&
                        Array.from({ length: 4 }).map((_, i) => (
                          <TableRow key={i}>
                            <TableCell colSpan={4}>
                              <Skeleton className="h-8 w-full" />
                            </TableCell>
                          </TableRow>
                        ))}
                      {entries?.map((entry) => (
                        <TableRow key={entry.relativePath}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {entry.kind === 'directory' ? (
                                <Folder className="h-4 w-4 text-primary" />
                              ) : (
                                <File className="h-4 w-4 text-muted-foreground" />
                              )}
                              {entry.kind === 'directory' ? (
                                <button
                                  type="button"
                                  className="text-left font-medium hover:text-primary"
                                  onClick={() => enterFolder(entry.name)}
                                >
                                  {entry.name}
                                </button>
                              ) : (
                                <span>{entry.name}</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {entry.kind === 'directory'
                              ? 'Folder'
                              : (entry.extension?.toUpperCase() ?? 'File')}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            {entry.size != null
                              ? `${(entry.size / 1024).toFixed(1)} KB`
                              : '—'}
                          </TableCell>
                          <TableCell className="text-right">
                            {entry.kind === 'file' ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => downloadFile(entry.relativePath)}
                              >
                                <Download className="mr-1 h-3.5 w-3.5" />
                                Get
                              </Button>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}