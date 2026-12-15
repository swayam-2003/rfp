import { API_BASE_URL } from '@/lib/api-config'
import type { StudioPermissionId, StudioRoleId, MgmtMode } from './permissions-catalog'

async function api<T>(
  path: string,
  token: string | null,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    const raw = (err as { message?: string | string[] }).message
    const message = Array.isArray(raw) ? raw.join(', ') : raw
    throw new Error(message ?? `Request failed (${res.status})`)
  }
  return res.json() as Promise<T>
}

export type StudioMe = {
  id: string
  email: string
  name: string
  studioRole: StudioRoleId
  roleLabel: string
  isAdmin: boolean
  mgmtMode: MgmtMode
  permissions: Record<StudioPermissionId, boolean>
  canManageSettings: boolean
  linkedPersonId: string | null
}

export type AccessConfigPayload = {
  catalog: {
    roles: Array<{ id: StudioRoleId; label: string; description: string }>
    permissions: Array<{ id: StudioPermissionId; label: string; description: string }>
    defaultMatrix: Record<string, Partial<Record<StudioPermissionId, boolean>>>
  }
  config: {
    defaultRole: StudioRoleId
    members: Record<string, StudioRoleId>
    matrix: Record<string, Partial<Record<StudioPermissionId, boolean>>>
    mgmtMode: MgmtMode
    teamMode: 'lead' | 'all'
    certDays: number[]
    ownerUserId: string
  }
  viewerRole: StudioRoleId
  canEdit: boolean
}

export type GeneralSettings = {
  company: string
  product: string
  tone: string
}

export type TeamPerson = {
  id: string
  name: string
  email: string
  department?: string
  module?: string
  userId?: string
}

export function fetchStudioMe(token: string | null) {
  return api<StudioMe>('/workspace/me', token)
}

export function fetchAccessConfig(token: string | null) {
  return api<AccessConfigPayload>('/workspace/settings/access', token)
}

export function patchAccessConfig(
  token: string | null,
  patch: Record<string, unknown>,
) {
  return api<AccessConfigPayload>('/workspace/settings/access', token, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export function fetchGeneralSettings(token: string | null) {
  return api<GeneralSettings>('/workspace/settings/general', token)
}

export function patchGeneralSettings(
  token: string | null,
  patch: Partial<GeneralSettings>,
) {
  return api<GeneralSettings>('/workspace/settings/general', token, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export function fetchPeople(token: string | null) {
  return api<TeamPerson[]>('/workspace/directory/people', token)
}

export function createPerson(
  token: string | null,
  body: {
    name: string
    email: string
    department?: string
    module?: string
    userId?: string
  },
) {
  return api<TeamPerson>('/workspace/directory/people', token, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function updatePerson(
  token: string | null,
  id: string,
  body: Partial<TeamPerson>,
) {
  return api<TeamPerson>(`/workspace/directory/people/${id}`, token, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export function deletePerson(token: string | null, id: string) {
  return api<{ ok: boolean }>(`/workspace/directory/people/${id}`, token, {
    method: 'DELETE',
  })
}

export function searchOrgUsers(token: string | null, q: string) {
  return api<Array<{ id: string; name: string; email: string }>>(
    `/workspace/directory/users?q=${encodeURIComponent(q)}`,
    token,
  )
}

export function suggestOwners(token: string | null, text: string) {
  return api<TeamPerson[]>(
    `/workspace/directory/people/suggest?text=${encodeURIComponent(text)}`,
    token,
  )
}

export function fetchMyAssignments(token: string | null) {
  return api<Array<{ id: string; data: Record<string, unknown> }>>(
    '/workspace/assignments/mine',
    token,
  )
}

export function patchAssignment(
  token: string | null,
  askId: string,
  body: { status?: string; note?: string },
) {
  return api<{ ok: boolean }>(`/workspace/assignments/${askId}`, token, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export function startGoogleOAuth() {
  return api<{ url: string }>('/auth/oauth/google/start', null)
}

export function listOAuthProviders() {
  return api<Array<{ id: string; label: string }>>('/auth/oauth/providers', null)
}

export function exchangeOAuthCode(code: string) {
  return api<{ accessToken: string; refreshToken: string }>(
    `/auth/oauth/exchange?code=${encodeURIComponent(code)}`,
    null,
    { method: 'POST' },
  )
}
