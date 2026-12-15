import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { apiRequest } from '@/lib/api-client'

const ACCESS_KEY = 'rfp-access-token'
const REFRESH_KEY = 'rfp-refresh-token'

export type AuthTokens = {
  accessToken: string
  refreshToken: string
}

export type AuthUser = {
  userId: string
  organizationId: string
  role: string
  email: string
  name: string
}

type AuthContextValue = {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (payload: {
    organizationName: string
    name: string
    email: string
    password: string
    inviteCode?: string
  }) => Promise<void>
  logout: () => void
  getAccessToken: () => string | null
  applyTokens: (tokens: AuthTokens) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readToken(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeTokens(tokens: AuthTokens) {
  localStorage.setItem(ACCESS_KEY, tokens.accessToken)
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken)
}

function clearTokens() {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const getAccessToken = useCallback(
    () => readToken(ACCESS_KEY),
    [],
  )

  const fetchMe = useCallback(async (token: string) => {
    const me = await apiRequest<AuthUser>('/auth/me', {
      method: 'GET',
      token,
    })
    setUser(me)
  }, [])

  useEffect(() => {
    const token = readToken(ACCESS_KEY)
    if (!token) {
      setIsLoading(false)
      return
    }
    fetchMe(token)
      .catch(() => {
        clearTokens()
        setUser(null)
      })
      .finally(() => setIsLoading(false))
  }, [fetchMe])

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await apiRequest<AuthTokens>('/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    writeTokens(tokens)
    await fetchMe(tokens.accessToken)
  }, [fetchMe])

  const register = useCallback(
    async (payload: {
      organizationName: string
      name: string
      email: string
      password: string
      inviteCode?: string
    }) => {
      const tokens = await apiRequest<AuthTokens>('/auth/register', {
        method: 'POST',
        body: payload,
      })
      writeTokens(tokens)
      await fetchMe(tokens.accessToken)
    },
    [fetchMe],
  )

  const logout = useCallback(() => {
    clearTokens()
    setUser(null)
  }, [])

  const applyTokens = useCallback(
    async (tokens: AuthTokens) => {
      writeTokens(tokens)
      await fetchMe(tokens.accessToken)
    },
    [fetchMe],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      getAccessToken,
      applyTokens,
    }),
    [user, isLoading, login, register, logout, getAccessToken, applyTokens],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}