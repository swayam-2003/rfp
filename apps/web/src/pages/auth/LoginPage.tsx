import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import type { ApiError } from '@/lib/api-client'

const devSeedEmail = import.meta.env.VITE_DEV_SEED_EMAIL?.trim() ?? ''
const devSeedPassword = import.meta.env.VITE_DEV_SEED_PASSWORD ?? ''

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [email, setEmail] = useState(import.meta.env.DEV && devSeedEmail ? devSeedEmail : '')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    try {
      await login(email, password)
      toast.success('Signed in')
      navigate(from, { replace: true })
    } catch (error) {
      const api = error as ApiError
      const message =
        api.status === 0
          ? api.message
          : api.message ?? 'Unable to sign in. Check your credentials.'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-parchment px-4">
      <Card className="w-full max-w-md border-border">
        <CardHeader>
          <div className="mb-2 flex items-center gap-2">
            <img src="/logo.svg" alt="" className="h-9 w-9" />
            <CardTitle>Sign in to RFP Studio</CardTitle>
          </div>
          <CardDescription>Xpedioo workspace — email and password.</CardDescription>
        </CardHeader>
        <CardContent>
          {import.meta.env.DEV && devSeedEmail ? (
            <p className="mb-4 rounded-md border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              Local API must be running (<code className="text-foreground">pnpm dev:api</code>{' '}
              from repo root). After <code className="text-foreground">pnpm seed</code>, sign in
              with <span className="text-foreground">{devSeedEmail}</span>
              {devSeedPassword ? (
                <>
                  {' '}
                  and the password from <code className="text-foreground">SEED_ADMIN_PASSWORD</code>{' '}
                  in <code className="text-foreground">apps/api/.env</code>
                </>
              ) : (
                <>
                  {' '}
                  using <code className="text-foreground">SEED_ADMIN_PASSWORD</code> from{' '}
                  <code className="text-foreground">apps/api/.env</code>
                </>
              )}
              .
            </p>
          ) : null}
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="email">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="password">
                Password
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          {import.meta.env.DEV ? (
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Need a dev account?{' '}
              <Link className="text-primary hover:underline" to="/register">
                Register
              </Link>
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}