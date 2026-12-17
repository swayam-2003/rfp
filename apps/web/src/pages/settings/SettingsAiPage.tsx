import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Bot, ChevronLeft, KeyRound, Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { QueryErrorState } from '@/components/feedback/QueryErrorState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useApiQuery } from '@/hooks/use-api-query'
import { apiRequest, type ApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/api-error'

type AiProvider = 'fake' | 'openai' | 'anthropic' | 'gemini' | 'openrouter'

type UserAiPublic = {
  provider: AiProvider
  model?: string
  keyHint?: string
  configured: boolean
  serverLlmProvider?: string
  personalKeyActive?: boolean
}

const SERVER_PROVIDER_LABEL: Record<string, string> = {
  fake: 'Demo',
  openai: 'OpenAI (.env)',
  ollama: 'Ollama (local)',
  anthropic: 'Anthropic (.env)',
  openrouter: 'OpenRouter (.env)',
  gemini: 'Gemini (.env)',
}

const PROVIDER_LABEL: Record<AiProvider, string> = {
  fake: 'Demo (no external API)',
  openai: 'OpenAI',
  anthropic: 'Anthropic Claude',
  gemini: 'Google Gemini',
  openrouter: 'OpenRouter',
}

export function SettingsAiPage() {
  const { getAccessToken } = useAuth()
  const queryClient = useQueryClient()
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useApiQuery<UserAiPublic>(['users', 'me', 'ai'], '/users/me/ai')

  const [provider, setProvider] = useState<AiProvider>('fake')
  const [model, setModel] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    if (!data) return
    setProvider(data.provider)
    setModel(data.model ?? '')
  }, [data])

  async function save() {
    setSaving(true)
    try {
      const body: Record<string, unknown> = { provider, model: model.trim() || undefined }
      if (apiKey.trim()) body.apiKey = apiKey.trim()
      await apiRequest<UserAiPublic>('/users/me/ai', {
        method: 'PATCH',
        body,
        token: getAccessToken(),
      })
      setApiKey('')
      await queryClient.invalidateQueries({ queryKey: ['users', 'me', 'ai'] })
      toast.success('AI settings saved')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function testConnection() {
    setTesting(true)
    try {
      await apiRequest<{ ok: boolean }>('/users/me/ai/test', {
        method: 'POST',
        body: {
          provider,
          model: model.trim() || undefined,
          apiKey: apiKey.trim() || undefined,
        },
        token: getAccessToken(),
      })
      toast.success('Connection successful')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setTesting(false)
    }
  }

  async function clearKey() {
    setSaving(true)
    try {
      await apiRequest<UserAiPublic>('/users/me/ai/clear', {
        method: 'POST',
        token: getAccessToken(),
      })
      setApiKey('')
      setProvider('fake')
      setModel('')
      await queryClient.invalidateQueries({ queryKey: ['users', 'me', 'ai'] })
      toast.success('AI credentials cleared')
    } catch (err) {
      toast.error(getErrorMessage(err as ApiError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="AI & models"
        description="Bring your own API key for Claude or Gemini. Keys are encrypted and scoped to your user."
        actions={
          <Button variant="outline" size="sm" asChild className="cursor-pointer">
            <Link to="/settings">
              <ChevronLeft className="mr-1 h-4 w-4" aria-hidden />
              Settings
            </Link>
          </Button>
        }
      />

      {isError ? (
        <QueryErrorState error={error} onRetry={() => refetch()} className="mb-6" />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bot className="h-5 w-5" strokeWidth={2.25} aria-hidden />
            Personal LLM provider
          </CardTitle>
          <CardDescription>
            The API uses <strong>apps/api/.env</strong> first (<code>LLM_PROVIDER</code>). An
            optional personal key only overrides when it matches that provider.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Loading…
            </div>
          ) : (
            <>
              {data?.serverLlmProvider ? (
                <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-sm">
                  Server AI:{' '}
                  <span className="font-medium">
                    {SERVER_PROVIDER_LABEL[data.serverLlmProvider] ?? data.serverLlmProvider}
                  </span>
                  {data.serverLlmProvider === 'ollama'
                    ? ' — personal keys are ignored; configure Ollama in .env.'
                    : data.personalKeyActive
                      ? ' — your saved key is in use.'
                      : data.serverLlmProvider !== 'fake'
                        ? ' — org .env API key is in use.'
                        : null}
                </p>
              ) : null}

              {data &&
              data.configured &&
              data.serverLlmProvider &&
              data.serverLlmProvider !== 'fake' &&
              data.serverLlmProvider !== 'ollama' &&
              data.provider !== data.serverLlmProvider ? (
                <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
                  Your saved provider ({PROVIDER_LABEL[data.provider as AiProvider] ?? data.provider})
                  does not match the server ({data.serverLlmProvider}). Clear personal settings or
                  switch to demo — the server .env key is used instead.
                </p>
              ) : null}

              {data && !data.configured && data.provider !== 'fake' ? (
                <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
                  Provider is set to {PROVIDER_LABEL[data.provider]} but no key is stored. Add a
                  key below or switch to demo mode.
                </p>
              ) : null}

              <div className="space-y-2">
                <label htmlFor="ai-provider" className="text-sm font-medium">
                  Provider
                </label>
                <Select
                  value={provider}
                  onValueChange={(v) => setProvider(v as AiProvider)}
                >
                  <SelectTrigger id="ai-provider" className="cursor-pointer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(PROVIDER_LABEL) as AiProvider[]).map((id) => (
                      <SelectItem key={id} value={id} className="cursor-pointer">
                        {PROVIDER_LABEL[id]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label htmlFor="ai-model" className="text-sm font-medium">
                  Model (optional)
                </label>
                <Input
                  id="ai-model"
                  placeholder="Leave blank for org default"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="ai-key" className="flex items-center gap-1.5 text-sm font-medium">
                  <KeyRound className="h-3.5 w-3.5" aria-hidden />
                  API key
                </label>
                <Input
                  id="ai-key"
                  type="password"
                  autoComplete="off"
                  placeholder={
                    data?.keyHint ? `Saved (…${data.keyHint}) — enter to replace` : 'Paste API key'
                  }
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  className="cursor-pointer"
                  disabled={saving}
                  onClick={() => void save()}
                >
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="cursor-pointer"
                  disabled={testing || provider === 'fake'}
                  onClick={() => void testConnection()}
                >
                  {testing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Test connection
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="cursor-pointer"
                  disabled={saving || (!data?.configured && !apiKey)}
                  onClick={() => void clearKey()}
                >
                  Clear key
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}