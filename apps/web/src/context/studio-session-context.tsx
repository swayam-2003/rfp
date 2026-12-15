import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from '@/context/auth-context'
import {
  MGMT_READ_PERMS,
  type MgmtMode,
  type StudioPermissionId,
  type StudioRoleId,
} from '@/lib/studio/permissions-catalog'
import { fetchStudioMe, type StudioMe } from '@/lib/studio/settings-api'

type StudioSessionValue = {
  me: StudioMe | null
  loading: boolean
  refresh: () => Promise<void>
  can: (perm: StudioPermissionId) => boolean
  studioRole: StudioRoleId | null
  roleLabel: string
  isAdmin: boolean
}

const StudioSessionContext = createContext<StudioSessionValue | null>(null)

export function StudioSessionProvider({ children }: { children: ReactNode }) {
  const { getAccessToken, isAuthenticated } = useAuth()
  const [me, setMe] = useState<StudioMe | null>(null)
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setMe(null)
      return
    }
    setLoading(true)
    try {
      const row = await fetchStudioMe(getAccessToken())
      setMe(row)
    } catch {
      setMe(null)
    } finally {
      setLoading(false)
    }
  }, [getAccessToken, isAuthenticated])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const can = useCallback(
    (perm: StudioPermissionId) => {
      if (!me) return false
      if (me.permissions?.[perm] !== undefined) return Boolean(me.permissions[perm])
      // Fallback client rules if permissions map missing
      if (me.studioRole === 'admin') return true
      if (me.studioRole === 'viewer') return false
      if (perm === 'pricing.approve' && me.studioRole !== 'sales') return false
      if (
        me.studioRole === 'sales' &&
        (perm === 'gaps.view' || perm === 'gaps.edit')
      ) {
        return false
      }
      if (me.studioRole === 'mgmt') {
        const mode: MgmtMode = me.mgmtMode ?? 'both'
        const isRead = MGMT_READ_PERMS.includes(perm)
        if (mode === 'read' && !isRead) return false
        if (mode === 'edit' && isRead) return false
      }
      return false
    },
    [me],
  )

  const value = useMemo(
    (): StudioSessionValue => ({
      me,
      loading,
      refresh,
      can,
      studioRole: me?.studioRole ?? null,
      roleLabel: me?.roleLabel ?? '…',
      isAdmin: Boolean(me?.isAdmin),
    }),
    [can, loading, me, refresh],
  )

  return (
    <StudioSessionContext.Provider value={value}>
      {children}
    </StudioSessionContext.Provider>
  )
}

export function useStudioSession() {
  const ctx = useContext(StudioSessionContext)
  if (!ctx) throw new Error('useStudioSession requires StudioSessionProvider')
  return ctx
}

export function useOptionalStudioSession() {
  return useContext(StudioSessionContext)
}
