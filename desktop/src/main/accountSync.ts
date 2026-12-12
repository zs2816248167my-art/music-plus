import { mergeSnapshot, normalizeServerUrl, sanitizeSettingsForSync, type SyncConflictStrategy, type SyncDomain, type SyncDomainData, type SyncSnapshot } from '../../../shared/sync'
import type { JsonStorage, Store } from './storage'
import { isBuiltinUserApiId } from './userApiSandbox'
export { DEFAULT_IMMERSIVE_CONFIG, DEFAULT_REACTIVE_VISUALS } from './storage'

const THEMES = new Set(['midnight', 'aurora', 'vinyl', 'light'])
const RESERVED_LIST_IDS = new Set(['default', 'love', 'temp'])

export class AccountSync {
  private timer: ReturnType<typeof setTimeout> | null = null
  private inFlight: Promise<any> | null = null

  constructor(private readonly store: JsonStorage) {}

  private config(): { base: string; session: any } {
    const state = this.store.get()
    return { base: normalizeServerUrl(String(state.setting.serverUrl ?? 'http://localhost:3000')), session: state.accountSession }
  }

  async request(path: string, method = 'GET', data?: unknown): Promise<any> {
    const { base, session } = this.config()
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    if (session?.accessToken) headers.authorization = `Bearer ${session.accessToken}`
    const request = (url: string, requestHeaders: Record<string, string>, body?: unknown): Promise<Response> => fetch(url, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
    let response = await request(base + path, headers, data)
    if (response.status === 401 && session?.refreshToken && path !== '/api/auth/refresh') {
      const refresh = await fetch(base + '/api/auth/refresh', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
        signal: AbortSignal.timeout(15000),
      })
      if (refresh.ok) {
        const tokens = await refresh.json()
        this.store.set('accountSession', { ...session, ...tokens })
        headers.authorization = `Bearer ${tokens.accessToken}`
        response = await request(base + path, headers, data)
      }
    }
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw Object.assign(new Error(body.error?.message ?? `请求失败（${response.status}）`), { status: response.status, body })
    return body
  }

  snapshot(): SyncSnapshot {
    const state = this.store.get()
    const timestamp = (domain: SyncDomain): number => state.domainUpdatedAt?.[domain] ?? 0
    const playProgress = state.playProgress == null ? null : { ...state.playProgress, updatedAt: Number(state.playProgress.updatedAt ?? timestamp('recentTracks')) }
    const syncedSetting = { ...sanitizeSettingsForSync(state.setting) }
    delete syncedSetting.disabledBuiltinApiIds
    delete syncedSetting.builtinApiEnabled
    delete syncedSetting.downloadDir
    return {
      playlists: { userList: state.userList, lists: state.lists, playlistCovers: state.playlistCovers, updatedAt: timestamp('playlists') },
      recentTracks: { recentTracks: state.recentTracks, listeningDays: state.listeningDays, playProgress, updatedAt: timestamp('recentTracks') },
      preferences: { dislikeList: state.dislikeList, searchHistory: state.searchHistory, recommendationFeedback: state.recommendationFeedback, updatedAt: timestamp('preferences') },
      userApis: { apis: state.userApis.filter(api => !isBuiltinUserApiId(api.id) && api.builtin !== true).map(api => ({ ...api })), selectedApiId: state.selectedApiId, updatedAt: timestamp('userApis') },
      settings: { setting: syncedSetting, theme: THEMES.has(state.theme) ? state.theme : 'midnight', fontSize: state.fontSize, updatedAt: timestamp('settings') },
    }
  }

  apply(snapshot: SyncSnapshot): void {
    const current = this.store.get()
    const patch: Partial<Store> = {}
    for (const [domain, value] of Object.entries(snapshot) as [SyncDomain, SyncDomainData][]) {
      if (!value) continue
      if (domain === 'playlists') {
        const data = value as any
        patch.userList = (data.userList ?? []).filter((item: any) => !RESERVED_LIST_IDS.has(String(item.id)))
        patch.lists = { ...current.lists, ...(data.lists ?? {}) }
        patch.playlistCovers = { ...current.playlistCovers, ...(data.playlistCovers ?? {}) }
      } else if (domain === 'recentTracks') {
        const data = value as any
        patch.recentTracks = data.recentTracks ?? []
        patch.listeningDays = data.listeningDays ?? []
        patch.playProgress = data.playProgress ?? null
      } else if (domain === 'preferences') {
        const data = value as any
        patch.dislikeList = data.dislikeList ?? []
        patch.searchHistory = data.searchHistory ?? []
        patch.recommendationFeedback = data.recommendationFeedback ?? current.recommendationFeedback
      } else if (domain === 'userApis') {
        const data = value as any
        patch.userApis = (data.apis ?? []).filter((api: any) => !isBuiltinUserApiId(api.id) && api.builtin !== true)
        patch.selectedApiId = data.selectedApiId ?? current.selectedApiId
      } else if (domain === 'settings') {
        const data = value as any
        const remoteSetting = data.setting && typeof data.setting === 'object' ? data.setting : {}
        const mergedSetting = { ...remoteSetting }
        for (const key of ['serverUrl', 'minimizeToTray', 'playMode', 'playQuality', 'autoSwitchSource', 'builtinApiEnabled', 'disabledBuiltinApiIds', 'downloadDir']) delete mergedSetting[key]
        patch.setting = { ...current.setting, ...mergedSetting }
        if (typeof data.theme === 'string' && THEMES.has(data.theme)) patch.theme = data.theme
        if (typeof data.fontSize === 'number') patch.fontSize = data.fontSize
      }
    }
    if (Object.keys(patch).length > 0) this.store.patch(patch)
  }

  async sync(domains?: SyncDomain[], strategy: SyncConflictStrategy = 'merge'): Promise<any> {
    if (this.inFlight) return this.inFlight
    const selectedDomains: SyncDomain[] = domains && domains.length > 0 ? domains : this.store.get().accountSyncState.domains
    this.inFlight = this.performSync(selectedDomains, strategy).finally(() => { this.inFlight = null })
    return this.inFlight
  }

  schedule(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      const state = this.store.get()
      if (state.accountSession && state.accountSyncState.enabled) void this.sync(state.accountSyncState.domains, state.accountSyncState.strategy).catch(error => {
        this.store.set('accountSyncState', { ...state.accountSyncState, status: 'error', lastError: error instanceof Error ? error.message : String(error) })
      })
    }, 5000)
  }

  private async performSync(domains: SyncDomain[], strategy: SyncConflictStrategy): Promise<any> {
    const local = this.snapshot()
    const state = this.store.get().accountSyncState
    const remote = await this.request(`/api/sync/snapshot?domains=${domains.join(',')}`)
    const baseVersions = state.versions ?? {}
    const outgoing: SyncSnapshot = {}
    for (const domain of domains) {
      if (local[domain]) outgoing[domain] = mergeSnapshot({ [domain]: local[domain] }, { [domain]: remote.snapshot?.[domain] }, strategy)[domain] as any
    }
    try {
      const pushed = await this.request('/api/sync/snapshot', 'PUT', { domains: outgoing, baseVersions: Object.fromEntries(domains.map(domain => [domain, baseVersions[domain] ?? remote.domains?.[domain]?.version ?? 0])) })
      this.apply(outgoing)
      this.saveSuccess(pushed.domains)
      return pushed
    } catch (error: any) {
      if (error.status !== 409) throw error
      const fresh = await this.request(`/api/sync/snapshot?domains=${domains.join(',')}`)
      const merged = mergeSnapshot(local, fresh.snapshot, strategy)
      const retry = Object.fromEntries(domains.filter(domain => merged[domain]).map(domain => [domain, merged[domain]]))
      const pushed = await this.request('/api/sync/snapshot', 'PUT', { domains: retry, baseVersions: Object.fromEntries(domains.map(domain => [domain, fresh.domains?.[domain]?.version ?? 0])) })
      this.apply(merged)
      this.saveSuccess({ ...fresh.domains, ...pushed.domains })
      return pushed
    }
  }

  private saveSuccess(domains: Record<string, any>): void {
    const state = this.store.get().accountSyncState
    const versions = { ...(state.versions ?? {}) }
    for (const [domain, meta] of Object.entries(domains ?? {})) versions[domain] = Number(meta?.version ?? meta ?? 0)
    this.store.set('accountSyncState', { ...state, status: 'success', lastSyncAt: Date.now(), versions })
  }
}
