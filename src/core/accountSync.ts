import { ALL_SYNC_DOMAINS, mergeSnapshot, normalizeServerUrl, sanitizeSettingsForSync } from '../../shared/sync'
import type { PlaylistsDomainData, PreferencesDomainData, RecentTracksDomainData, SettingsDomainData, SyncConflictStrategy, SyncDomain, SyncDomainMeta, SyncSnapshot, UserApisDomainData } from '../../shared/sync/types'
import { accountClient, type AccountSession } from '@/utils/accountClient'
import { getAllKeys, getData, removeData, saveData } from '@/plugins/storage'
import { storageDataPrefix as key } from '@/config/constant'
import { getListMusics, overwriteList, overwriteListMusics } from '@/core/list'
import listState from '@/store/list/state'
import listAction from '@/store/list/action'
import settingState from '@/store/setting/state'
import { state as userApiState } from '@/store/userApi/state'
import { setUserApiList } from '@/store/userApi/action'
import { updateSetting, setFontSize } from '@/core/common'
import { getDislikeListRules, getUserApiList } from '@/utils/data'
import { BUILTIN_USER_API_ID, isBuiltinUserApiId } from '@/config/builtinUserApi'
import { setApiSource } from '@/core/apiSource'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'
import { getRecommendationFeedback, saveRecommendationFeedback } from '@/core/music/recommendationFeedback'

let session: AccountSession | null = null
let initialized = false
let applyingSnapshot = false
let pushTimer: ReturnType<typeof setTimeout> | null = null
let syncPromise: Promise<void> | null = null
interface AccountSyncConfig { autoSync: boolean, enabledDomains: SyncDomain[], conflictStrategy: SyncConflictStrategy }
let config: AccountSyncConfig = { autoSync: true, enabledDomains: [...ALL_SYNC_DOMAINS], conflictStrategy: 'merge' }
let versions: Partial<Record<SyncDomain, SyncDomainMeta>> = {}
let lastSyncAt: number | null = null
const clearSession = () => { session = null }
const emit = () => { global.state_event.accountSyncUpdated() }
const state = async() => import('@/store/account/state')
const persist = async() => saveData(key.accountSyncState, { ...config, versions, lastSyncAt, serverUrl: (await state()).default.serverUrl })

export const collectLocalSnapshot = async(domains: SyncDomain[] = config.enabledDomains): Promise<SyncSnapshot> => {
  const allKeys = await getAllKeys()
  const read = async<T>(k: string, fallback: T): Promise<T> => (await getData<T>(k) ?? fallback)
  const result: SyncSnapshot = {}
  const now = Date.now()
  if (domains.includes('playlists')) {
    const ids = ['default', 'love', 'temp', ...listState.userList.map(item => item.id)]
    const lists: Record<string, LX.Music.MusicInfo[]> = {}
    for (const id of ids) lists[id] = await getListMusics(id)
    const userList = listState.userList as unknown as PlaylistsDomainData['userList']
    const syncLists = lists as unknown as PlaylistsDomainData['lists']
    const playlistCovers = await read<PlaylistsDomainData['playlistCovers']>('musicplus_playlist_covers', {})
    const playlists: PlaylistsDomainData = { userList, lists: syncLists, playlistCovers, updatedAt: now }
    result.playlists = playlists
  }
  if (domains.includes('recentTracks')) {
    const recentTracks = await read<RecentTracksDomainData['recentTracks']>('musicplus_recent_tracks', [])
    const dayKeys = allKeys.filter(k => k.startsWith(key.listeningDay))
    const listeningDays: string[] = []
    const listeningDayData: Record<string, unknown> = {}
    for (const dayKey of dayKeys) { const day = dayKey.slice(key.listeningDay.length); listeningDays.push(day); listeningDayData[day] = await getData(dayKey) }
    const playProgress = await read<RecentTracksDomainData['playProgress']>(key.playInfo, null)
    const data: RecentTracksDomainData = { recentTracks, listeningDays, listeningDayData, playProgress, updatedAt: now }
    result.recentTracks = data
  }
  if (domains.includes('preferences')) {
    const preferences: PreferencesDomainData = {
      dislikeList: (await getDislikeListRules()).split('\n').filter(Boolean),
      searchHistory: await read(key.searchHistoryList, []),
      recommendationFeedback: await getRecommendationFeedback(),
      updatedAt: now,
    }
    result.preferences = preferences
  }
  if (domains.includes('userApis')) {
    const apis = await Promise.all(userApiState.list.filter(api => !isBuiltinUserApiId(api.id)).map(async api => ({ ...api, script: await read(`${key.userApi}${api.id}`, '') })))
    const syncApis = apis as unknown as UserApisDomainData['apis']
    const userApis: UserApisDomainData = { apis: syncApis, selectedApiId: settingState.setting['common.apiSource'] || null, updatedAt: now }
    result.userApis = userApis
  }
  if (domains.includes('settings')) {
    const settings: SettingsDomainData = { setting: sanitizeSettingsForSync(settingState.setting as unknown as Record<string, unknown>), theme: await read(key.theme, null), fontSize: await read(key.fontSize, null), updatedAt: now }
    result.settings = settings
  }
  return result
}

export const applyMergedSnapshot = async(snapshot: SyncSnapshot, domains: SyncDomain[] = config.enabledDomains) => {
  applyingSnapshot = true
  try {
    const playlists = snapshot.playlists as PlaylistsDomainData | undefined
    const recentTracks = snapshot.recentTracks as RecentTracksDomainData | undefined
    const preferences = snapshot.preferences as PreferencesDomainData | undefined
    const userApis = snapshot.userApis as UserApisDomainData | undefined
    const settings = snapshot.settings as SettingsDomainData | undefined
    if (domains.includes('playlists') && playlists) {
      const data = playlists
      await saveData(key.userList, data.userList)
      const userList = data.userList as unknown as LX.List.UserListInfo[]
      listAction.setUserLists(userList)
      for (const [id, musics] of Object.entries(data.lists)) {
        if (id === 'temp') await overwriteListMusics(id, musics as unknown as LX.Music.MusicInfo[])
        else if (id === 'default') await overwriteList({ id, name: '试听列表', list: musics } as unknown as LX.List.MyDefaultListInfoFull)
        else if (id === 'love') await overwriteList({ id, name: '我的收藏', list: musics } as unknown as LX.List.MyLoveListInfoFull)
        else {
          const info = userList.find(item => item.id === id)
          if (info) await overwriteList({ ...info, list: musics } as unknown as LX.List.UserListInfoFull)
        }
      }
      await saveData('musicplus_playlist_covers', data.playlistCovers)
    }
    if (domains.includes('recentTracks') && recentTracks) {
      const data = recentTracks
      await saveData('musicplus_recent_tracks', data.recentTracks)
      for (const day of data.listeningDays) {
        const dayData = data.listeningDayData?.[day]
        if (dayData != null) await saveData(`${key.listeningDay}${day}`, dayData)
      }
      if (data.playProgress) await saveData(key.playInfo, data.playProgress)
    }
    if (domains.includes('preferences') && preferences) {
      await global.dislike_event.dislike_data_overwrite(preferences.dislikeList.join('\n'))
      await saveData(key.searchHistoryList, preferences.searchHistory)
      if (preferences.recommendationFeedback) await saveRecommendationFeedback(preferences.recommendationFeedback)
    }
    if (domains.includes('userApis') && userApis) {
      const apis = userApis.apis.filter(api => !isBuiltinUserApiId(api.id))
      const infos = apis.map(({ script: _script, ...info }) => info) as unknown as LX.UserApi.UserApiInfo[]
      for (const api of apis) if (typeof api.script === 'string') await saveData(`${key.userApi}${api.id}`, api.script)
      await saveData(key.userApi, infos)
      setUserApiList(await getUserApiList())
      const selectedApiId = userApis.selectedApiId
      const availableApis = await getUserApiList()
      const isAvailable = Boolean(selectedApiId) && (
        availableApis.some(api => api.id === selectedApiId) ||
        apiSourceInfo.some(api => api.id === selectedApiId && !api.disabled)
      )
      setApiSource(isAvailable ? selectedApiId! : BUILTIN_USER_API_ID)
    }
    if (domains.includes('settings') && settings) {
      updateSetting(settings.setting as Partial<LX.AppSetting>)
      if (settings.theme != null) await saveData(key.theme, settings.theme)
      if (typeof settings.fontSize === 'number') { await saveData(key.fontSize, settings.fontSize); setFontSize(settings.fontSize) }
    }
  } finally { applyingSnapshot = false }
}

export const syncNow = async() => {
  if (!session) throw new Error('请先登录账号')
  if (syncPromise) return syncPromise
  const operation = (async() => {
    const { default: accountState } = await state()
    accountState.isSyncing = true; accountState.lastError = ''; accountState.statusMessage = '正在同步'; emit()
    try {
      const domains = config.enabledDomains
      if (!domains.length) { accountState.statusMessage = '没有启用同步内容'; return }
      const [local, pulled] = await Promise.all([collectLocalSnapshot(domains), accountClient.pullSnapshot(accountState.serverUrl, session, domains)])
      let merged = mergeSnapshot(local, pulled.snapshot, config.conflictStrategy)
      let baseVersions = Object.fromEntries(domains.map(domain => [domain, pulled.domains[domain]?.version ?? 0]))
      let pushed: Awaited<ReturnType<typeof accountClient.pushSnapshot>>
      try { pushed = await accountClient.pushSnapshot(accountState.serverUrl, session, { domains: merged, baseVersions }) } catch (error) {
        if (!(error instanceof Error) || !('conflicts' in (error as object))) throw error
        const conflict = (error as Error & { conflicts: Partial<Record<SyncDomain, { data: any, meta: SyncDomainMeta }>> }).conflicts
        const conflictSnapshot = Object.fromEntries(Object.entries(conflict).map(([domain, item]) => [domain, item?.data])) as SyncSnapshot
        merged = mergeSnapshot(merged, conflictSnapshot, config.conflictStrategy)
        baseVersions = Object.fromEntries(domains.map(domain => [domain, conflict[domain]?.meta.version ?? pulled.domains[domain]?.version ?? 0]))
        pushed = await accountClient.pushSnapshot(accountState.serverUrl, session, { domains: merged, baseVersions })
      }
      await applyMergedSnapshot(merged, domains)
      versions = pushed.domains; lastSyncAt = Date.now()
      accountState.domainVersions = versions; accountState.lastSyncAt = lastSyncAt; accountState.statusMessage = '同步完成'
      if (session) await saveData(key.accountSession, session)
      await persist()
    } catch (error) {
      const { default: accountState } = await state()
      accountState.lastError = error instanceof Error ? error.message : '同步失败'; accountState.statusMessage = accountState.lastError
      throw error
    } finally { const { default: accountState } = await state(); accountState.isSyncing = false; emit(); syncPromise = null }
  })()
  syncPromise = operation
  return operation
}

export const loginAccount = async(url: string, username: string, password: string) => {
  const serverUrl = normalizeServerUrl(url); const auth = await accountClient.login(serverUrl, { username, password }); session = { ...auth, user: auth.user }
  const { setAccountState } = await import('@/store/account/action')
  setAccountState({ serverUrl, user: auth.user, isLoggedIn: true }); await saveData(key.accountSession, session); await persist(); void syncNow().catch(() => undefined)
}
export const registerAccount = async(url: string, username: string, password: string, email?: string, displayName?: string) => {
  const serverUrl = normalizeServerUrl(url); const auth = await accountClient.register(serverUrl, { username, password, email, displayName }); session = { ...auth, user: auth.user }
  const { setAccountState } = await import('@/store/account/action'); setAccountState({ serverUrl, user: auth.user, isLoggedIn: true }); await saveData(key.accountSession, session); await persist(); void syncNow().catch(() => undefined)
}
export const logoutAccount = async() => {
  const { default: accountState } = await state()
  if (session) await accountClient.logout(accountState.serverUrl, session).catch(() => undefined)
  await removeData(key.accountSession)
  clearSession(); accountState.user = null; accountState.isLoggedIn = false; accountState.statusMessage = '已退出登录'; emit()
}
export const updateAccountSyncConfig = async(patch: Partial<typeof config>) => { config = { ...config, ...patch }; const { default: s } = await state(); Object.assign(s, config); await persist(); emit() }
export const testAccountServer = async(url: string) => {
  const serverUrl = normalizeServerUrl(url)
  const result = await accountClient.checkHealth(serverUrl)
  const { default: s } = await state(); s.serverUrl = serverUrl; await persist(); emit()
  return result
}
export const initAccountSync = async() => {
  if (initialized) return
  initialized = true
  const { default: s } = await state()
  const saved = await getData<any>(key.accountSyncState)
  if (saved) { s.serverUrl = saved.serverUrl ?? ''; config = { autoSync: saved.autoSync ?? true, enabledDomains: saved.enabledDomains ?? [...ALL_SYNC_DOMAINS], conflictStrategy: saved.conflictStrategy ?? 'merge' }; versions = saved.versions ?? {}; lastSyncAt = saved.lastSyncAt ?? null; s.lastSyncAt = lastSyncAt; s.domainVersions = versions; Object.assign(s, config) }
  session = await getData<AccountSession>(key.accountSession)
  if (session) { s.user = session.user; s.isLoggedIn = true; if (config.autoSync) void syncNow().catch(() => undefined) }
  const scheduleSync = () => {
    if (!session || !config.autoSync || applyingSnapshot) return
    if (pushTimer) clearTimeout(pushTimer)
    pushTimer = setTimeout(() => { void syncNow().catch(() => undefined) }, 5000)
  }
  global.state_event.on('mylistUpdated', scheduleSync)
  for (const eventName of ['list_create', 'list_remove', 'list_update', 'list_update_position', 'list_data_overwrite', 'list_music_overwrite', 'list_music_add', 'list_music_move', 'list_music_remove', 'list_music_update', 'list_music_clear', 'list_music_update_position'] as const) {
    global.list_event.on(eventName, async(...args: unknown[]) => { if (args[args.length - 1] !== true) scheduleSync() })
  }
}
