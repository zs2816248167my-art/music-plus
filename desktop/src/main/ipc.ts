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

const YIN_PIN_KUO_ZHAN_MING = new Set(['.mp3', '.flac', '.wav', '.m4a', '.aac', '.ogg', '.opus', '.wma'])

const zheng_li_cuo_wu = (cuo_wu: unknown): Error => new Error(cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu))

export function registerIpc(store: JsonStorage, sync: AccountSync, proxy: AudioProxy, getWindow: () => BrowserWindow | null, userApiManager = new UserApiManager(), musicService = new MusicService(store, userApiManager, proxy), getShortcutStatus: () => { playPause: boolean; next: boolean; previous: boolean } = () => ({ playPause: false, next: false, previous: false }), downloadService = new DownloadService(store, musicService, ji_lu_lie_biao => getWindow()?.webContents.send('downloads:progress', ji_lu_lie_biao))): void {
  const zhu_ce_chu_li_qi = (tong_dao: string, hui_diao: (...can_shu: any[]) => any): void => {
    ipcMain.handle(tong_dao, async (_shi_jian, ...can_shu) => {
      try { return await hui_diao(...can_shu) } catch (cuo_wu) { throw zheng_li_cuo_wu(cuo_wu) }
    })
  }

  zhu_ce_chu_li_qi('state:get', () => store.getSnapshot())
  zhu_ce_chu_li_qi('state:set', (zhuang_tai_jian: keyof DesktopState, zhuang_tai_zhi: unknown) => { const jie_guo = store.set(zhuang_tai_jian, zhuang_tai_zhi); sync.schedule(); return jie_guo })
  zhu_ce_chu_li_qi('state:patch', (geng_xin_zhi: Partial<DesktopState>) => { const jie_guo = store.patch(geng_xin_zhi); sync.schedule(); return jie_guo })

  zhu_ce_chu_li_qi('music:search', (guan_jian_ci: string, lai_yuan: string, ye_ma?: number, xuan_xiang?: { refresh?: boolean }) => musicService.search(guan_jian_ci, lai_yuan, ye_ma, xuan_xiang))
  zhu_ce_chu_li_qi('music:charts', (lai_yuan: string, xuan_xiang?: { refresh?: boolean }) => musicService.charts(lai_yuan, xuan_xiang))
  zhu_ce_chu_li_qi('music:chartTracks', (lai_yuan: string, bang_dan_id: string, ye_ma?: number, xuan_xiang?: { refresh?: boolean }) => musicService.chartTracks(lai_yuan, bang_dan_id, ye_ma, xuan_xiang))
  zhu_ce_chu_li_qi('music:playlists', (lai_yuan: string, pai_xu_id?: string, ye_ma?: number, biao_qian_id?: string, xuan_xiang?: { refresh?: boolean }) => musicService.playlists(lai_yuan, pai_xu_id, ye_ma, biao_qian_id, xuan_xiang))
  zhu_ce_chu_li_qi('music:playlist', (lai_yuan: string, ge_dan_id: string, ye_ma?: number, xuan_xiang?: { refresh?: boolean }) => musicService.playlist(lai_yuan, ge_dan_id, ye_ma, xuan_xiang))
  zhu_ce_chu_li_qi('music:hotSearch', (lai_yuan: string, xuan_xiang?: { refresh?: boolean }) => musicService.hotSearch(lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:tipSearch', (guan_jian_ci: string, lai_yuan: string, xuan_xiang?: { refresh?: boolean }) => musicService.tipSearch(guan_jian_ci, lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:searchPlaylists', (guan_jian_ci: string, lai_yuan: string, ye_ma?: number, xuan_xiang?: { refresh?: boolean }) => musicService.searchPlaylists(guan_jian_ci, lai_yuan as any, ye_ma, xuan_xiang))
  zhu_ce_chu_li_qi('music:playlistTags', (lai_yuan: string, xuan_xiang?: { refresh?: boolean }) => musicService.playlistTags(lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:importPlaylist', (shu_ru_nei_rong: string, lai_yuan?: string) => musicService.importPlaylist(shu_ru_nei_rong, lai_yuan as any))
  zhu_ce_chu_li_qi('music:comments', (qu_mu: Track, xuan_xiang?: any) => musicService.comments(qu_mu, xuan_xiang))
  zhu_ce_chu_li_qi('music:artist', (ge_shou_ming: string, lai_yuan?: string, xuan_xiang?: { refresh?: boolean }) => musicService.artist(ge_shou_ming, lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:officialInfo', (qu_mu: Track) => musicService.officialInfo(qu_mu))
  zhu_ce_chu_li_qi('music:recommendations', (lai_yuan?: string, xuan_xiang?: { refresh?: boolean; mode?: 'taste' | 'balanced' | 'discovery' }) => musicService.recommendations(lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:fmNext', (lai_yuan?: string, xuan_xiang?: { reset?: boolean; mode?: 'taste' | 'balanced' | 'discovery' }) => musicService.fmNext(lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:lyric', (qu_mu: Track, xuan_xiang?: { refresh?: boolean }) => musicService.lyric(qu_mu, xuan_xiang))
  zhu_ce_chu_li_qi('music:pic', (qu_mu: Track, xuan_xiang?: { refresh?: boolean }) => musicService.pic(qu_mu, xuan_xiang))
  zhu_ce_chu_li_qi('music:resolve', (qu_mu: Track, xuan_xiang?: { quality?: string; refresh?: boolean }) => musicService.resolve(qu_mu, xuan_xiang as any))
  zhu_ce_chu_li_qi('music:prefetch', (qu_mu: Track, xuan_xiang?: { quality?: string }) => musicService.prefetch(qu_mu, xuan_xiang as any))
  zhu_ce_chu_li_qi('music:prefetchDetail', (lai_yuan: string, lei_xing: 'playlist' | 'chartTracks', mu_biao_id: string) => {
    void musicService.prefetchDetail(lai_yuan as any, lei_xing, mu_biao_id).catch(() => undefined)
    return undefined
  })
  zhu_ce_chu_li_qi('music:proxyImage', (di_zhi: string) => proxy.wrapImage(di_zhi))

  zhu_ce_chu_li_qi('downloads:list', () => downloadService.list())
  zhu_ce_chu_li_qi('downloads:start', (qu_mu: Track, yin_zhi?: string) => downloadService.start(qu_mu, yin_zhi as any))
  zhu_ce_chu_li_qi('downloads:cancel', (ren_wu_id: string) => downloadService.cancel(ren_wu_id))
  zhu_ce_chu_li_qi('downloads:remove', (ren_wu_id: string, shan_chu_wen_jian?: boolean) => downloadService.remove(ren_wu_id, shan_chu_wen_jian))
  zhu_ce_chu_li_qi('downloads:selectDir', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] })
    if (jie_guo.canceled || !jie_guo.filePaths[0]) return null
    store.set('setting', { downloadDir: jie_guo.filePaths[0] })
    sync.schedule()
    return jie_guo.filePaths[0]
  })
  zhu_ce_chu_li_qi('downloads:openFile', async (wen_jian_lu_jing: string) => { await shell.openPath(wen_jian_lu_jing) })
  zhu_ce_chu_li_qi('downloads:showInFolder', (wen_jian_lu_jing: string) => { shell.showItemInFolder(wen_jian_lu_jing) })

  zhu_ce_chu_li_qi('library:recordListen', (ting_ge_shi_jian: DesktopState['listeningEvents'] extends Array<infer T> ? T : never) => {
    const dang_qian_shi_jian = store.getSnapshot().listeningEvents ?? []
    store.set('listeningEvents', [...dang_qian_shi_jian, ting_ge_shi_jian].slice(-3000))
    sync.schedule()
  })
  zhu_ce_chu_li_qi('library:recordRecommendationFeedback', (zai_he: any) => { musicService.recordRecommendationFeedback(zai_he); sync.schedule() })
  zhu_ce_chu_li_qi('library:getReport', (zhou_qi: any) => computeListeningReport(store.getSnapshot().listeningEvents ?? [], zhou_qi))
  zhu_ce_chu_li_qi('library:getTrackSummary', (qu_mu_id: string) => computeTrackSummary(store.getSnapshot().listeningEvents ?? [], qu_mu_id))
  zhu_ce_chu_li_qi('library:clearHistory', () => { store.patch({ listeningEvents: [], recentTracks: [], listeningDays: [] }); sync.schedule() })

  zhu_ce_chu_li_qi('window:minimize', () => { getWindow()?.minimize() })
  zhu_ce_chu_li_qi('window:toggleMaximize', () => { const dang_qian_chuang_kou = getWindow(); if (!dang_qian_chuang_kou) return false; if (dang_qian_chuang_kou.isMaximized()) dang_qian_chuang_kou.unmaximize(); else dang_qian_chuang_kou.maximize(); return dang_qian_chuang_kou.isMaximized() })
  zhu_ce_chu_li_qi('window:close', () => { getWindow()?.close() })
  zhu_ce_chu_li_qi('window:isMaximized', () => Boolean(getWindow()?.isMaximized()))
  zhu_ce_chu_li_qi('window:toggleFullscreen', () => { const dang_qian_chuang_kou = getWindow(); if (!dang_qian_chuang_kou) return false; dang_qian_chuang_kou.setFullScreen(!dang_qian_chuang_kou.isFullScreen()); return dang_qian_chuang_kou.isFullScreen() })

  zhu_ce_chu_li_qi('local:importFiles', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'], filters: [{ name: '音频文件', extensions: [...YIN_PIN_KUO_ZHAN_MING].map(kuo_zhan => kuo_zhan.slice(1)) }] })
    if (jie_guo.canceled) return store.get().localTracks
    const dang_qian_zhuang_tai = store.get()
    const dao_ru_qu_mu = jie_guo.filePaths.filter(wen_jian_lu_jing => YIN_PIN_KUO_ZHAN_MING.has(extname(wen_jian_lu_jing).toLowerCase())).map(wen_jian_lu_jing => {
      const biao_ti = basename(wen_jian_lu_jing, extname(wen_jian_lu_jing))
      const pi_pei = /^(.+?)\s+-\s+(.+)$/.exec(biao_ti)
      const ge_shou = pi_pei?.[1]?.trim() ?? ''
      const ge_ming = pi_pei?.[2]?.trim() ?? biao_ti
      return { id: `local:${randomUUID()}`, source: 'local', name: ge_ming, singer: ge_shou, filePath: wen_jian_lu_jing, ext: extname(wen_jian_lu_jing).slice(1).toLowerCase() } as Track
    })
    const lu_jing_suo_yin = new Map(dang_qian_zhuang_tai.localTracks.filter(qu_mu => qu_mu.filePath).map(qu_mu => [qu_mu.filePath, qu_mu]))
    for (const qu_mu of dao_ru_qu_mu) lu_jing_suo_yin.set(qu_mu.filePath!, qu_mu)
    const qu_mu_lie_biao = [...lu_jing_suo_yin.values()]
    store.set('localTracks', qu_mu_lie_biao)
    sync.schedule()
    return qu_mu_lie_biao
  })
  zhu_ce_chu_li_qi('local:removeTrack', (qu_mu_id: string) => { const qu_mu_lie_biao = store.get().localTracks.filter(qu_mu => qu_mu.id !== qu_mu_id); store.set('localTracks', qu_mu_lie_biao); sync.schedule(); return qu_mu_lie_biao })

  zhu_ce_chu_li_qi('dialog:audio', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'], filters: [{ name: '音频文件', extensions: [...YIN_PIN_KUO_ZHAN_MING].map(kuo_zhan => kuo_zhan.slice(1)) }] })
    return jie_guo.canceled ? null : jie_guo.filePaths
  })
  zhu_ce_chu_li_qi('dialog:script', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'JavaScript 音源', extensions: ['js'] }] })
    if (jie_guo.canceled || !jie_guo.filePaths[0]) return null
    return readFile(jie_guo.filePaths[0], 'utf8')
  })
  zhu_ce_chu_li_qi('dialog:image', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] }] })
    const wen_jian_lu_jing = jie_guo.filePaths[0]
    if (jie_guo.canceled || !wen_jian_lu_jing) return null
    if (statSync(wen_jian_lu_jing).size > 6 * 1024 * 1024) throw new Error('图片不能超过 6MB')
    const huan_chong_qu = await readFile(wen_jian_lu_jing)
    const kuo_zhan_ming = extname(wen_jian_lu_jing).toLowerCase()
    const mei_ti_lei_xing = kuo_zhan_ming === '.png' ? 'image/png' : kuo_zhan_ming === '.webp' ? 'image/webp' : kuo_zhan_ming === '.gif' ? 'image/gif' : kuo_zhan_ming === '.bmp' ? 'image/bmp' : 'image/jpeg'
    return { dataUrl: `data:${mei_ti_lei_xing};base64,${huan_chong_qu.toString('base64')}`, filePath: wen_jian_lu_jing }
  })
  zhu_ce_chu_li_qi('dialog:exportBackup', async () => {
    const jie_guo = await dialog.showSaveDialog({ defaultPath: join(app.getPath('documents'), 'music-plus-backup.json'), filters: [{ name: 'MUSIC++ 备份', extensions: ['json'] }] })
    if (jie_guo.canceled || !jie_guo.filePath) return { ok: false, canceled: true }
    const zhuang_tai = store.get()
    const bei_fen_shu_ju = { ...zhuang_tai, accountSession: null, accountSyncState: { ...zhuang_tai.accountSyncState, status: 'idle', lastError: undefined } }
    writeFileSync(jie_guo.filePath, JSON.stringify(bei_fen_shu_ju, null, 2), 'utf8')
    return { ok: true, filePath: jie_guo.filePath }
  })
  zhu_ce_chu_li_qi('dialog:importBackup', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'MUSIC++ 备份', extensions: ['json'] }] })
    const wen_jian_lu_jing = jie_guo.filePaths[0]
    if (jie_guo.canceled || !wen_jian_lu_jing) return { ok: false, importedPlaylists: 0, importedTracks: 0, canceled: true }
    const jie_xi_shu_ju = JSON.parse(await readFile(wen_jian_lu_jing, 'utf8')) as Partial<DesktopState>
    const dang_qian_zhuang_tai = store.get()
    const geng_xin_bu_ding: Partial<DesktopState> = {
      userList: jie_xi_shu_ju.userList,
      lists: jie_xi_shu_ju.lists,
      playlistCovers: jie_xi_shu_ju.playlistCovers,
      recentTracks: jie_xi_shu_ju.recentTracks,
      localTracks: jie_xi_shu_ju.localTracks,
      dislikeList: jie_xi_shu_ju.dislikeList,
      searchHistory: jie_xi_shu_ju.searchHistory,
      userApis: (jie_xi_shu_ju.userApis ?? []).filter(yin_yuan => !yin_yuan.builtin),
      selectedApiId: jie_xi_shu_ju.selectedApiId,
      theme: jie_xi_shu_ju.theme,
      fontSize: jie_xi_shu_ju.fontSize,
      listeningEvents: jie_xi_shu_ju.listeningEvents,
      customLyrics: jie_xi_shu_ju.customLyrics,
      immersive: jie_xi_shu_ju.immersive,
      setting: { ...dang_qian_zhuang_tai.setting, ...(jie_xi_shu_ju.setting ?? {}), downloadDir: dang_qian_zhuang_tai.setting.downloadDir },
    }
    store.patch(geng_xin_bu_ding)
    sync.schedule()
    const dao_ru_ge_dan_shu = Object.keys(jie_xi_shu_ju.lists ?? {}).filter(ge_dan_id => !['default', 'love', 'temp'].includes(ge_dan_id)).length
    const dao_ru_qu_mu_shu = Object.values(jie_xi_shu_ju.lists ?? {}).reduce((zong_shu, lie_biao) => zong_shu + (Array.isArray(lie_biao) ? lie_biao.length : 0), 0) + (jie_xi_shu_ju.localTracks?.length ?? 0)
    return { ok: true, importedPlaylists: dao_ru_ge_dan_shu, importedTracks: dao_ru_qu_mu_shu }
  })

  const huo_qu_yin_yuan_lie_biao = () => {
    const zhuang_tai = store.get()
    const nei_zhi_kong_zhi = Array.isArray(zhuang_tai.setting.disabledBuiltinApiIds)
      ? zhuang_tai.setting.disabledBuiltinApiIds
      : zhuang_tai.setting.builtinApiEnabled === false ? false : true
    return userApiManager.getRuntimeList(zhuang_tai.userApis, nei_zhi_kong_zhi)
  }

  zhu_ce_chu_li_qi('api:list', () => huo_qu_yin_yuan_lie_biao())
  zhu_ce_chu_li_qi('api:import', (jiao_ben: string) => {
    const yin_yuan_ji_lu = parseScriptMetadata(jiao_ben)
    store.set('userApis', [...store.get().userApis.filter(yin_yuan => yin_yuan.id !== yin_yuan_ji_lu.id), yin_yuan_ji_lu])
    void userApiManager.ensureLoaded(yin_yuan_ji_lu).catch(() => undefined)
    sync.schedule()
    return yin_yuan_ji_lu
  })
  zhu_ce_chu_li_qi('api:remove', (yin_yuan_id: string) => {
    if (isBuiltinUserApiId(yin_yuan_id)) throw new Error('内置音源不可删除')
    userApiManager.unload(yin_yuan_id)
    const dang_qian_zhuang_tai = store.get()
    const sheng_yu_yin_yuan = dang_qian_zhuang_tai.userApis.filter(yin_yuan => yin_yuan.id !== yin_yuan_id)
    const geng_xin_zhi: Partial<DesktopState> = { userApis: sheng_yu_yin_yuan }
    if (dang_qian_zhuang_tai.selectedApiId === yin_yuan_id) geng_xin_zhi.selectedApiId = BUILTIN_USER_API_ID
    store.patch(geng_xin_zhi)
    sync.schedule()
    return huo_qu_yin_yuan_lie_biao()
  })
  zhu_ce_chu_li_qi('api:select', (yin_yuan_id: string) => {
    const yi_cun_zai = isBuiltinUserApiId(yin_yuan_id) || store.get().userApis.some(yin_yuan => yin_yuan.id === yin_yuan_id)
    if (!yi_cun_zai) throw new Error('音源不存在')
    store.set('selectedApiId', yin_yuan_id)
    const mu_biao_yin_yuan = huo_qu_yin_yuan_lie_biao().find(yin_yuan => yin_yuan.id === yin_yuan_id)
    if (mu_biao_yin_yuan) void userApiManager.ensureLoaded(mu_biao_yin_yuan).catch(() => undefined)
    sync.schedule()
    return huo_qu_yin_yuan_lie_biao()
  })
  zhu_ce_chu_li_qi('api:toggle', (yin_yuan_id: string, yi_qi_yong: boolean) => {
    if (isBuiltinUserApiId(yin_yuan_id)) {
      const dang_qian_she_zhi = store.get().setting
      const yi_jin_yong_ji_he = new Set(Array.isArray(dang_qian_she_zhi.disabledBuiltinApiIds) ? dang_qian_she_zhi.disabledBuiltinApiIds : [])
      if (yi_qi_yong) yi_jin_yong_ji_he.delete(yin_yuan_id)
      else yi_jin_yong_ji_he.add(yin_yuan_id)
      const xin_she_zhi = { ...dang_qian_she_zhi, disabledBuiltinApiIds: [...yi_jin_yong_ji_he] }
      delete xin_she_zhi.builtinApiEnabled
      store.set('setting', xin_she_zhi)
      return huo_qu_yin_yuan_lie_biao()
    }
    if (!store.get().userApis.some(yin_yuan => yin_yuan.id === yin_yuan_id)) throw new Error('音源不存在')
    store.set('userApis', store.get().userApis.map(yin_yuan => yin_yuan.id === yin_yuan_id ? { ...yin_yuan, enabled: Boolean(yi_qi_yong) } : yin_yuan))
    sync.schedule()
    return huo_qu_yin_yuan_lie_biao()
  })
  zhu_ce_chu_li_qi('api:test', async (yin_yuan_id: string) => {
    const yin_yuan_ji_lu = huo_qu_yin_yuan_lie_biao().find(yin_yuan => yin_yuan.id === yin_yuan_id)
    if (!yin_yuan_ji_lu) throw new Error('音源不存在')
    return userApiManager.testApi(yin_yuan_ji_lu)
  })

  zhu_ce_chu_li_qi('account:request', (lu_jing: string, fang_fa?: string, shu_ju?: unknown) => sync.request(lu_jing, fang_fa, shu_ju))
  zhu_ce_chu_li_qi('account:sync', (tong_bu_yu?: SyncDomain[], chong_tu_ce_lve?: SyncConflictStrategy) => sync.sync(tong_bu_yu, chong_tu_ce_lve))

  zhu_ce_chu_li_qi('app:version', () => app.getVersion())
  zhu_ce_chu_li_qi('app:shortcutStatus', () => getShortcutStatus())
  zhu_ce_chu_li_qi('app:openExternal', async (di_zhi: string) => {
    const jie_xi_di_zhi = new URL(di_zhi)
    if (jie_xi_di_zhi.protocol !== 'http:' && jie_xi_di_zhi.protocol !== 'https:') throw new Error('仅支持打开 http/https 链接')
    await shell.openExternal(jie_xi_di_zhi.toString())
  })

  ipcMain.on('playback:update', (_shi_jian, qu_mu: Track | null, zheng_zai_bo_fang: boolean) => {
    const dang_qian_chuang_kou = getWindow()
    dang_qian_chuang_kou?.setTitle(qu_mu ? `${zheng_zai_bo_fang ? '▶' : 'Ⅱ'} ${qu_mu.name} — MUSIC++` : 'MUSIC++')
  })
  ipcMain.on('playback:command', (_shi_jian, dong_zuo: 'toggle' | 'next' | 'previous') => getWindow()?.webContents.send('playback:command', dong_zuo))
}
