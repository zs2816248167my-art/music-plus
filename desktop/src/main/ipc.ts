import { app, dialog, ipcMain, shell } from 'electron'
import { randomUUID } from 'node:crypto'
import { basename, extname, join } from 'node:path'
import { readFile, rm } from 'node:fs/promises'
import { existsSync, statSync, writeFileSync } from 'node:fs'
import type { BrowserWindow } from 'electron'
import type { DesktopState, Track } from '../shared/ipcTypes'
import type { SyncConflictStrategy, SyncDomain } from '../../../shared/sync/types'
import { AccountSync } from './accountSync'
import { AudioProxy } from './audioProxy'
import { MusicService } from './musicService'
import { BUILTIN_USER_API_ID, isBuiltinUserApiId, parseScriptMetadata, UserApiManager } from './userApiSandbox'
import { JsonStorage } from './storage'
import { DownloadService } from './downloadService'
import { computeListeningReport, computeTrackSummary } from './listeningStats'

const AUDIO_EXTENSIONS = new Set(['.mp3', '.flac', '.wav', '.m4a', '.aac', '.ogg', '.opus', '.wma'])

const cleanError = (error: unknown): Error => new Error(error instanceof Error ? error.message : String(error))

export function registerIpc(store: JsonStorage, sync: AccountSync, proxy: AudioProxy, getWindow: () => BrowserWindow | null, userApiManager = new UserApiManager(), musicService = new MusicService(store, userApiManager, proxy), getShortcutStatus: () => { playPause: boolean; next: boolean; previous: boolean } = () => ({ playPause: false, next: false, previous: false }), downloadService = new DownloadService(store, musicService, records => getWindow()?.webContents.send('downloads:progress', records))): void {
  const handle = (channel: string, callback: (...args: any[]) => any): void => {
    ipcMain.handle(channel, async (_event, ...args) => {
      try { return await callback(...args) } catch (error) { throw cleanError(error) }
    })
  }

  handle('state:get', () => store.getSnapshot())
  handle('state:set', (key: keyof DesktopState, value: unknown) => { const result = store.set(key, value); sync.schedule(); return result })
  handle('state:patch', (values: Partial<DesktopState>) => { const result = store.patch(values); sync.schedule(); return result })

  handle('music:search', (keyword: string, source: string, page?: number, options?: { refresh?: boolean }) => musicService.search(keyword, source, page, options))
  handle('music:charts', (source: string, options?: { refresh?: boolean }) => musicService.charts(source, options))
  handle('music:chartTracks', (source: string, bangid: string, page?: number, options?: { refresh?: boolean }) => musicService.chartTracks(source, bangid, page, options))
  handle('music:playlists', (source: string, sortId?: string, page?: number, tagId?: string, options?: { refresh?: boolean }) => musicService.playlists(source, sortId, page, tagId, options))
  handle('music:playlist', (source: string, id: string, page?: number, options?: { refresh?: boolean }) => musicService.playlist(source, id, page, options))
  handle('music:hotSearch', (source: string, options?: { refresh?: boolean }) => musicService.hotSearch(source as any, options))
  handle('music:tipSearch', (keyword: string, source: string, options?: { refresh?: boolean }) => musicService.tipSearch(keyword, source as any, options))
  handle('music:searchPlaylists', (keyword: string, source: string, page?: number, options?: { refresh?: boolean }) => musicService.searchPlaylists(keyword, source as any, page, options))
  handle('music:playlistTags', (source: string, options?: { refresh?: boolean }) => musicService.playlistTags(source as any, options))
  handle('music:importPlaylist', (input: string, source?: string) => musicService.importPlaylist(input, source as any))
  handle('music:comments', (track: Track, options?: any) => musicService.comments(track, options))
  handle('music:artist', (name: string, source?: string, options?: { refresh?: boolean }) => musicService.artist(name, source as any, options))
  handle('music:officialInfo', (track: Track) => musicService.officialInfo(track))
  handle('music:recommendations', (source?: string, options?: { refresh?: boolean }) => musicService.recommendations(source as any, options))
  handle('music:fmNext', (source?: string, options?: { reset?: boolean }) => musicService.fmNext(source as any, options))
  handle('music:lyric', (track: Track, options?: { refresh?: boolean }) => musicService.lyric(track, options))
  handle('music:pic', (track: Track, options?: { refresh?: boolean }) => musicService.pic(track, options))
  handle('music:resolve', (track: Track, options?: { quality?: string; refresh?: boolean }) => musicService.resolve(track, options as any))
  handle('music:prefetch', (track: Track, options?: { quality?: string }) => musicService.prefetch(track, options as any))
  handle('music:prefetchDetail', (source: string, kind: 'playlist' | 'chartTracks', id: string) => {
    void musicService.prefetchDetail(source as any, kind, id).catch(() => undefined)
    return undefined
  })
  handle('music:proxyImage', (url: string) => proxy.wrapImage(url))

  handle('downloads:list', () => downloadService.list())
  handle('downloads:start', (track: Track, quality?: string) => downloadService.start(track, quality as any))
  handle('downloads:cancel', (id: string) => downloadService.cancel(id))
  handle('downloads:remove', (id: string, deleteFile?: boolean) => downloadService.remove(id, deleteFile))
  handle('downloads:selectDir', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] })
    if (result.canceled || !result.filePaths[0]) return null
    store.set('setting', { downloadDir: result.filePaths[0] })
    sync.schedule()
    return result.filePaths[0]
  })
  handle('downloads:openFile', async (filePath: string) => { await shell.openPath(filePath) })
  handle('downloads:showInFolder', (filePath: string) => { shell.showItemInFolder(filePath) })

  handle('library:recordListen', (event: DesktopState['listeningEvents'] extends Array<infer T> ? T : never) => {
    const current = store.get().listeningEvents ?? []
    store.set('listeningEvents', [...current, event])
    sync.schedule()
  })
  handle('library:recordRecommendationFeedback', (payload: any) => { musicService.recordRecommendationFeedback(payload); sync.schedule() })
  handle('library:getReport', (period: any) => computeListeningReport(store.get().listeningEvents ?? [], period))
  handle('library:getTrackSummary', (trackId: string) => computeTrackSummary(store.get().listeningEvents ?? [], trackId))
  handle('library:clearHistory', () => { store.patch({ listeningEvents: [], recentTracks: [], listeningDays: [] }); sync.schedule() })

  handle('window:minimize', () => { getWindow()?.minimize() })
  handle('window:toggleMaximize', () => { const current = getWindow(); if (!current) return false; if (current.isMaximized()) current.unmaximize(); else current.maximize(); return current.isMaximized() })
  handle('window:close', () => { getWindow()?.close() })
  handle('window:isMaximized', () => Boolean(getWindow()?.isMaximized()))
  handle('window:toggleFullscreen', () => { const current = getWindow(); if (!current) return false; current.setFullScreen(!current.isFullScreen()); return current.isFullScreen() })

  handle('local:importFiles', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'], filters: [{ name: '音频文件', extensions: [...AUDIO_EXTENSIONS].map(value => value.slice(1)) }] })
    if (result.canceled) return store.get().localTracks
    const current = store.get()
    const imported = result.filePaths.filter(filePath => AUDIO_EXTENSIONS.has(extname(filePath).toLowerCase())).map(filePath => {
      const title = basename(filePath, extname(filePath))
      const match = /^(.+?)\s+-\s+(.+)$/.exec(title)
      const singer = match?.[1]?.trim() ?? ''
      const name = match?.[2]?.trim() ?? title
      return { id: `local:${randomUUID()}`, source: 'local', name, singer, filePath, ext: extname(filePath).slice(1).toLowerCase() } as Track
    })
    const byPath = new Map(current.localTracks.filter(track => track.filePath).map(track => [track.filePath, track]))
    for (const track of imported) byPath.set(track.filePath!, track)
    const tracks = [...byPath.values()]
    store.set('localTracks', tracks)
    sync.schedule()
    return tracks
  })
  handle('local:removeTrack', (id: string) => { const tracks = store.get().localTracks.filter(track => track.id !== id); store.set('localTracks', tracks); sync.schedule(); return tracks })

  handle('dialog:audio', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'], filters: [{ name: '音频文件', extensions: [...AUDIO_EXTENSIONS].map(value => value.slice(1)) }] })
    return result.canceled ? null : result.filePaths
  })
  handle('dialog:script', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'JavaScript 音源', extensions: ['js'] }] })
    return result.canceled ? null : readFile(result.filePaths[0], 'utf8')
  })
  handle('dialog:image', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] }] })
    const filePath = result.filePaths[0]
    if (result.canceled || !filePath) return null
    if (statSync(filePath).size > 6 * 1024 * 1024) throw new Error('图片不能超过 6MB')
    const buffer = await readFile(filePath)
    const ext = extname(filePath).toLowerCase()
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : ext === '.gif' ? 'image/gif' : ext === '.bmp' ? 'image/bmp' : 'image/jpeg'
    return { dataUrl: `data:${mime};base64,${buffer.toString('base64')}`, filePath }
  })
  handle('dialog:exportBackup', async () => {
    const result = await dialog.showSaveDialog({ defaultPath: join(app.getPath('documents'), 'music-plus-backup.json'), filters: [{ name: 'MUSIC++ 备份', extensions: ['json'] }] })
    if (result.canceled || !result.filePath) return { ok: false, canceled: true }
    const state = store.get()
    const backup = { ...state, accountSession: null, accountSyncState: { ...state.accountSyncState, status: 'idle', lastError: undefined } }
    writeFileSync(result.filePath, JSON.stringify(backup, null, 2), 'utf8')
    return { ok: true, filePath: result.filePath }
  })
  handle('dialog:importBackup', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'MUSIC++ 备份', extensions: ['json'] }] })
    const filePath = result.filePaths[0]
    if (result.canceled || !filePath) return { ok: false, importedPlaylists: 0, importedTracks: 0, canceled: true }
    const parsed = JSON.parse(await readFile(filePath, 'utf8')) as Partial<DesktopState>
    const current = store.get()
    const patch: Partial<DesktopState> = {
      userList: parsed.userList,
      lists: parsed.lists,
      playlistCovers: parsed.playlistCovers,
      recentTracks: parsed.recentTracks,
      localTracks: parsed.localTracks,
      dislikeList: parsed.dislikeList,
      searchHistory: parsed.searchHistory,
      userApis: (parsed.userApis ?? []).filter(api => !api.builtin),
      selectedApiId: parsed.selectedApiId,
      theme: parsed.theme,
      fontSize: parsed.fontSize,
      listeningEvents: parsed.listeningEvents,
      customLyrics: parsed.customLyrics,
      immersive: parsed.immersive,
      setting: { ...current.setting, ...(parsed.setting ?? {}), downloadDir: current.setting.downloadDir },
    }
    store.patch(patch)
    sync.schedule()
    const importedPlaylists = Object.keys(parsed.lists ?? {}).filter(id => !['default', 'love', 'temp'].includes(id)).length
    const importedTracks = Object.values(parsed.lists ?? {}).reduce((total, list) => total + (Array.isArray(list) ? list.length : 0), 0) + (parsed.localTracks?.length ?? 0)
    return { ok: true, importedPlaylists, importedTracks }
  })

  const getApis = () => {
    const s = store.get()
    const control = Array.isArray(s.setting.disabledBuiltinApiIds)
      ? s.setting.disabledBuiltinApiIds
      : s.setting.builtinApiEnabled === false ? false : true
    return userApiManager.getRuntimeList(s.userApis, control)
  }

  handle('api:list', () => getApis())
  handle('api:import', (script: string) => {
    const record = parseScriptMetadata(script)
    store.set('userApis', [...store.get().userApis.filter(api => api.id !== record.id), record])
    void userApiManager.ensureLoaded(record).catch(() => undefined)
    sync.schedule()
    return record
  })
  handle('api:remove', (id: string) => {
    if (isBuiltinUserApiId(id)) throw new Error('内置音源不可删除')
    userApiManager.unload(id)
    const current = store.get()
    const nextApis = current.userApis.filter(api => api.id !== id)
    const patchValues: Partial<DesktopState> = { userApis: nextApis }
    if (current.selectedApiId === id) patchValues.selectedApiId = BUILTIN_USER_API_ID
    store.patch(patchValues)
    sync.schedule()
    return getApis()
  })
  handle('api:select', (id: string) => {
    const exists = isBuiltinUserApiId(id) || store.get().userApis.some(api => api.id === id)
    if (!exists) throw new Error('音源不存在')
    store.set('selectedApiId', id)
    const target = getApis().find(api => api.id === id)
    if (target) void userApiManager.ensureLoaded(target).catch(() => undefined)
    sync.schedule()
    return getApis()
  })
  handle('api:toggle', (id: string, enabled: boolean) => {
    if (isBuiltinUserApiId(id)) {
      const current = store.get().setting
      const disabled = new Set(Array.isArray(current.disabledBuiltinApiIds) ? current.disabledBuiltinApiIds : [])
      if (enabled) disabled.delete(id)
      else disabled.add(id)
      const nextSetting = { ...current, disabledBuiltinApiIds: [...disabled] }
      delete nextSetting.builtinApiEnabled
      store.set('setting', nextSetting)
      return getApis()
    }
    if (!store.get().userApis.some(api => api.id === id)) throw new Error('音源不存在')
    store.set('userApis', store.get().userApis.map(api => api.id === id ? { ...api, enabled: Boolean(enabled) } : api))
    sync.schedule()
    return getApis()
  })
  handle('api:test', async (id: string) => {
    const record = getApis().find(api => api.id === id)
    if (!record) throw new Error('音源不存在')
    return userApiManager.testApi(record)
  })

  handle('account:request', (path: string, method?: string, data?: unknown) => sync.request(path, method, data))
  handle('account:sync', (domains?: SyncDomain[], strategy?: SyncConflictStrategy) => sync.sync(domains, strategy))

  handle('app:version', () => app.getVersion())
  handle('app:shortcutStatus', () => getShortcutStatus())
  handle('app:openExternal', async (url: string) => {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('仅支持打开 http/https 链接')
    await shell.openExternal(parsed.toString())
  })

  ipcMain.on('playback:update', (_event, track: Track | null, playing: boolean) => {
    const current = getWindow()
    current?.setTitle(track ? `${playing ? '▶' : 'Ⅱ'} ${track.name} — MUSIC++` : 'MUSIC++')
  })
  ipcMain.on('playback:command', (_event, action: 'toggle' | 'next' | 'previous') => getWindow()?.webContents.send('playback:command', action))
}
