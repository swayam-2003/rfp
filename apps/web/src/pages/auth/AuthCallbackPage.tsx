import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { exchangeOAuthCode } from '@/lib/studio/settings-api'

export function AuthCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { applyTokens, isAuthenticated } = useAuth()
  const [message, setMessage] = useState('Completing Google sign-in…')

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true })
      return
    }
    const exchange = params.get('exchange')
    const error = params.get('error')
    if (error) {
      setMessage('Sign-in was cancelled or failed.')
      toast.error('Google sign-in failed')
      window.setTimeout(() => navigate('/login', { replace: true }), 1500)
      return
    }
    if (!exchange) {
      setMessage('Missing sign-in code.')
      window.setTimeout(() => navigate('/login', { replace: true }), 1500)
      return
    }
    void exchangeOAuthCode(exchange)
      .then(async (tokens) => {
        await applyTokens(tokens)
        toast.success('Signed in with Google')
        navigate('/', { replace: true })
      })
      .catch(() => {
        setMessage('Could not complete Google sign-in.')
        toast.error('Google sign-in failed')
        window.setTimeout(() => navigate('/login', { replace: true }), 1500)
      })
  }, [applyTokens, isAuthenticated, navigate, params])

  return (
    <div className="flex min-h-dvh items-center justify-center bg-parchment px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Signing in</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">{message}</CardContent>
      </Card>
    </div>
  )
}
