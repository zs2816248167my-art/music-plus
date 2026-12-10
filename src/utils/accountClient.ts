import { normalizeServerUrl } from '../../shared/sync/protocol'
import type { AuthResponse, AuthTokens, AuthUser, SyncDomain, SyncMetaResponse, SyncPullResponse, SyncPushRequest, SyncPushResponse } from '../../shared/sync/types'

export { normalizeServerUrl }
export interface AccountSession extends AuthTokens { user: AuthUser }

const timeoutMs = 15_000
interface ApiError { error?: { message?: string, code?: string } }

const request = async<T>(serverUrl: string, path: string, init: RequestInit = {}, retry = true, session?: AccountSession): Promise<T> => {
  const controller = new AbortController()
  const timeout = setTimeout(() => { controller.abort() }, timeoutMs)
  try {
    const response = await fetch(`${normalizeServerUrl(serverUrl)}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session.accessToken}` } : {}), ...init.headers },
    })
    if (response.status === 401 && retry && session?.refreshToken && path !== '/api/auth/refresh') {
      const tokens = await request<AuthResponse>(serverUrl, '/api/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken: session.refreshToken }) }, false)
      session.accessToken = tokens.accessToken
      session.refreshToken = tokens.refreshToken
      session.expiresIn = tokens.expiresIn
      session.tokenType = tokens.tokenType
      return request<T>(serverUrl, path, init, false, session)
    }
    const data = await response.json() as T & ApiError
    if (!response.ok) {
      const error = new Error(data.error?.message ?? `请求失败（HTTP ${response.status}）`) as Error & { conflicts?: unknown }
      if (response.status === 409) error.conflicts = (data as unknown as { conflicts?: unknown }).conflicts
      throw error
    }
    return data
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('服务器请求超时，请检查网络后重试')
    if (error instanceof TypeError) throw new Error('无法连接服务器，请检查服务器地址和网络')
    throw error
  } finally { clearTimeout(timeout) }
}

const json = (method: string, body?: unknown): RequestInit => ({ method, ...(body == null ? {} : { body: JSON.stringify(body) }) })
export const accountClient = {
  checkHealth: async(url: string) => request<{ status: string }>(url, '/api/health'),
  register: async(url: string, body: { username: string, password: string, email?: string, displayName?: string }) => request<AuthResponse>(url, '/api/auth/register', json('POST', body)),
  login: async(url: string, body: { username: string, password: string }) => request<AuthResponse>(url, '/api/auth/login', json('POST', body)),
  refresh: async(url: string, refreshToken: string) => request<AuthResponse>(url, '/api/auth/refresh', json('POST', { refreshToken })),
  logout: async(url: string, session: AccountSession) => request<{ success: boolean }>(url, '/api/auth/logout', json('POST', { refreshToken: session.refreshToken }), true, session),
  getMe: async(url: string, session: AccountSession) => request<{ user: AuthUser }>(url, '/api/auth/me', {}, true, session),
  changePassword: async(url: string, session: AccountSession, currentPassword: string, newPassword: string) => request<{ success: boolean }>(url, '/api/auth/change-password', json('POST', { currentPassword, newPassword }), true, session),
  getSyncMeta: async(url: string, session: AccountSession, domains?: SyncDomain[]) => request<SyncMetaResponse>(url, `/api/sync/meta${domains?.length ? `?domains=${domains.join(',')}` : ''}`, {}, true, session),
  pullSnapshot: async(url: string, session: AccountSession, domains?: SyncDomain[]) => request<SyncPullResponse>(url, `/api/sync/snapshot${domains?.length ? `?domains=${domains.join(',')}` : ''}`, {}, true, session),
  pushSnapshot: async(url: string, session: AccountSession, body: SyncPushRequest) => request<SyncPushResponse>(url, '/api/sync/snapshot', json('PUT', body), true, session),
}
