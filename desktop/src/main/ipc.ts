import { app, dialog, ipcMain, shell } from 'electron'
import { randomUUID } from 'node:crypto'
import { basename, extname, join, resolve } from 'node:path'
import { readFile, rm } from 'node:fs/promises'
import { existsSync, statSync, writeFileSync } from 'node:fs'
import type { BrowserWindow } from 'electron'
import type { DesktopState, Track } from '../shared/ipcTypes'
import type { SyncConflictStrategy, SyncDomain } from '../../../shared/sync/types'
import { AccountSync } from './accountSync'
import { AudioProxy } from './audioProxy'
import { MusicService } from './musicService'
import { BUILTIN_USER_API_ID, BUILTIN_USER_APIS, isBuiltinUserApiId, parseScriptMetadata, UserApiManager } from './userApiSandbox'
import { JsonStorage } from './storage'
import { DownloadService, sanitizeFileName } from './downloadService'
import { computeListeningReport, computeTrackSummary } from './listeningStats'

const yin_pin_kuo_zhan_ming = new Set(['.mp3', '.flac', '.wav', '.m4a', '.aac', '.ogg', '.opus'])

const gui_fan_ben_di_lu_jing_jian = (wen_jian_lu_jing: string): string => {
  const jue_dui_lu_jing = resolve(wen_jian_lu_jing)
  return process.platform === 'win32' ? jue_dui_lu_jing.toLowerCase() : jue_dui_lu_jing
}

const zheng_li_cuo_wu = (cuo_wu: unknown): Error => new Error(cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu))

export function registerIpc(cun_chu: JsonStorage, tong_bu: AccountSync, dai_li: AudioProxy, huo_qu_chuang_kou: () => BrowserWindow | null, yong_hu_jie_kou_bian_liang_manager = new UserApiManager(), yin_yue_bian_liang_service = new MusicService(cun_chu, yong_hu_jie_kou_bian_liang_manager, dai_li), huo_qu_kuai_jie_jian_zhuang_tai: () => { playPause: boolean; next: boolean; previous: boolean } = () => ({ playPause: false, next: false, previous: false }), xia_zai_bian_liang_service = new DownloadService(cun_chu, yin_yue_bian_liang_service, ji_lu_lie_biao => {
  const dang_qian_chuang_kou = huo_qu_chuang_kou()
  if (dang_qian_chuang_kou && !dang_qian_chuang_kou.isDestroyed() && !dang_qian_chuang_kou.webContents.isDestroyed()) {
    dang_qian_chuang_kou.webContents.send('downloads:progress', ji_lu_lie_biao)
  }
})): void {
  const zhu_ce_chu_li_qi = (tong_dao: string, hui_diao: (...can_shu: any[]) => any): void => {
    ipcMain.handle(tong_dao, async (nei_bu_shi_jian_3, ...can_shu) => {
      try { return await hui_diao(...can_shu) } catch (cuo_wu) { throw zheng_li_cuo_wu(cuo_wu) }
    })
  }

  zhu_ce_chu_li_qi('state:get', () => cun_chu.getSnapshot())
  zhu_ce_chu_li_qi('state:set', (zhuang_tai_jian: keyof DesktopState, zhuang_tai_zhi: unknown) => { const jie_guo = cun_chu.set(zhuang_tai_jian, zhuang_tai_zhi); tong_bu.schedule(); return jie_guo })
  zhu_ce_chu_li_qi('state:patch', (geng_xin_zhi: Partial<DesktopState>) => { const jie_guo = cun_chu.patch(geng_xin_zhi); tong_bu.schedule(); return jie_guo })

  zhu_ce_chu_li_qi('music:search', (guan_jian_ci: string, lai_yuan: string, ye_ma?: number, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.search(guan_jian_ci, lai_yuan, ye_ma, xuan_xiang))
  zhu_ce_chu_li_qi('music:charts', (lai_yuan: string, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.charts(lai_yuan, xuan_xiang))
  zhu_ce_chu_li_qi('music:chartTracks', (lai_yuan: string, bang_dan_biao_shi: string, ye_ma?: number, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.chartTracks(lai_yuan, bang_dan_biao_shi, ye_ma, xuan_xiang))
  zhu_ce_chu_li_qi('music:playlists', (lai_yuan: string, pai_xu_biao_shi?: string, ye_ma?: number, biao_qian_biao_shi?: string, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.playlists(lai_yuan, pai_xu_biao_shi, ye_ma, biao_qian_biao_shi, xuan_xiang))
  zhu_ce_chu_li_qi('music:playlist', (lai_yuan: string, ge_dan_biao_shi_2: string, ye_ma?: number, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.playlist(lai_yuan, ge_dan_biao_shi_2, ye_ma, xuan_xiang))
  zhu_ce_chu_li_qi('music:hotSearch', (lai_yuan: string, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.hotSearch(lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:tipSearch', (guan_jian_ci: string, lai_yuan: string, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.tipSearch(guan_jian_ci, lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:searchPlaylists', (guan_jian_ci: string, lai_yuan: string, ye_ma?: number, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.searchPlaylists(guan_jian_ci, lai_yuan as any, ye_ma, xuan_xiang))
  zhu_ce_chu_li_qi('music:playlistTags', (lai_yuan: string, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.playlistTags(lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:importPlaylist', (shu_ru_nei_rong: string, lai_yuan?: string) => yin_yue_bian_liang_service.importPlaylist(shu_ru_nei_rong, lai_yuan as any))
  zhu_ce_chu_li_qi('music:comments', (qu_mu: Track, xuan_xiang?: any) => yin_yue_bian_liang_service.comments(qu_mu, xuan_xiang))
  zhu_ce_chu_li_qi('music:artist', (ge_shou_ming: string, lai_yuan?: string, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.artist(ge_shou_ming, lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:officialInfo', (qu_mu: Track) => yin_yue_bian_liang_service.officialInfo(qu_mu))
  zhu_ce_chu_li_qi('music:recommendations', (lai_yuan?: string, xuan_xiang?: { refresh?: boolean; mode?: 'taste' | 'balanced' | 'discovery' }) => yin_yue_bian_liang_service.recommendations(lai_yuan as any, xuan_xiang))
  zhu_ce_chu_li_qi('music:fmNext', (lai_yuan?: string, xuan_xiang?: { reset?: boolean; mode?: 'taste' | 'balanced' | 'discovery' }) => yin_yue_bian_liang_service.fmNext(lai_yuan as any, xuan_xiang))
  const tui_song_ben_di_qu_mu = (qu_mu_lie_biao: Track[]): void => {
    const dang_qian_chuang_kou = huo_qu_chuang_kou()
    if (dang_qian_chuang_kou && !dang_qian_chuang_kou.isDestroyed() && !dang_qian_chuang_kou.webContents.isDestroyed()) {
      dang_qian_chuang_kou.webContents.send('local:updated', qu_mu_lie_biao)
    }
  }

  zhu_ce_chu_li_qi('music:lyric', async (qu_mu: Track, xuan_xiang?: { refresh?: boolean }) => {
    const jie_guo = await yin_yue_bian_liang_service.lyric(qu_mu, xuan_xiang)
    if ((qu_mu.source === 'local' || Boolean(qu_mu.filePath)) && jie_guo.lyric?.trim()) {
      const ben_di_lie_biao = cun_chu.get().localTracks ?? []
      const mu_biao_lu_jing_jian = qu_mu.filePath ? gui_fan_ben_di_lu_jing_jian(qu_mu.filePath) : ''
      let yi_geng_xin = false
      const geng_xin_hou_lie_biao = ben_di_lie_biao.map(xiang => {
        const ming_zhong =
          xiang.id === qu_mu.id ||
          (Boolean(mu_biao_lu_jing_jian) && Boolean(xiang.filePath) && gui_fan_ben_di_lu_jing_jian(xiang.filePath!) === mu_biao_lu_jing_jian)
        if (!ming_zhong) return xiang
        const xu_yao_xie_hui =
          !xiang.lrc?.trim() ||
          (Boolean(xuan_xiang?.refresh) && (
            xiang.lrc !== jie_guo.lyric ||
            xiang.tlyric !== jie_guo.tlyric ||
            xiang.rlyric !== jie_guo.rlyric ||
            xiang.lxlyric !== jie_guo.lxlyric
          ))
        if (!xu_yao_xie_hui) return xiang
        yi_geng_xin = true
        return {
          ...xiang,
          lrc: jie_guo.lyric,
          ...(jie_guo.tlyric ? { tlyric: jie_guo.tlyric } : {}),
          ...(jie_guo.rlyric ? { rlyric: jie_guo.rlyric } : {}),
          ...(jie_guo.lxlyric ? { lxlyric: jie_guo.lxlyric } : {}),
        }
      })
      if (yi_geng_xin) {
        cun_chu.set('localTracks', geng_xin_hou_lie_biao)
        tui_song_ben_di_qu_mu(geng_xin_hou_lie_biao)
      }
    }
    return jie_guo
  })
  zhu_ce_chu_li_qi('music:pic', (qu_mu: Track, xuan_xiang?: { refresh?: boolean }) => yin_yue_bian_liang_service.pic(qu_mu, xuan_xiang))
  zhu_ce_chu_li_qi('music:resolve', (qu_mu: Track, xuan_xiang?: { quality?: string; refresh?: boolean; excludeUrls?: string[]; skipDiskCache?: boolean; traceId?: string }) => yin_yue_bian_liang_service.resolve(qu_mu, xuan_xiang as any))
  zhu_ce_chu_li_qi('music:prefetch', (qu_mu: Track, xuan_xiang?: { quality?: string; depth?: 'url' | 'light' | 'full'; priority?: 'high' | 'normal' | 'low' }) => yin_yue_bian_liang_service.prefetch(qu_mu, xuan_xiang as any))
  zhu_ce_chu_li_qi('music:cancelPrefetch', (qu_mu_jian: string) => {
    yin_yue_bian_liang_service.cancelPrefetch(qu_mu_jian)
    return undefined
  })
  zhu_ce_chu_li_qi('music:prefetchDetail', (lai_yuan: string, lei_xing: 'playlist' | 'chartTracks', mu_biao_shi: string) => {
    void yin_yue_bian_liang_service.prefetchDetail(lai_yuan as any, lei_xing, mu_biao_shi).catch(() => undefined)
    return undefined
  })
  zhu_ce_chu_li_qi('music:proxyImage', (di_zhi: string) => dai_li.wrapImage(di_zhi))

  xia_zai_bian_liang_service.onLocalTracksChange(tui_song_ben_di_qu_mu)

  zhu_ce_chu_li_qi('downloads:list', () => xia_zai_bian_liang_service.list())
  zhu_ce_chu_li_qi('downloads:start', (qu_mu: Track, yin_zhi?: string) => xia_zai_bian_liang_service.start(qu_mu, yin_zhi as any))
  zhu_ce_chu_li_qi('downloads:cancel', (ren_wu_biao_shi_2: string) => xia_zai_bian_liang_service.cancel(ren_wu_biao_shi_2))
  zhu_ce_chu_li_qi('downloads:retry', (id: string) => xia_zai_bian_liang_service.retry(id))
  zhu_ce_chu_li_qi('downloads:remove', (ren_wu_biao_shi: string, shan_chu_wen_jian?: boolean) => xia_zai_bian_liang_service.remove(ren_wu_biao_shi, shan_chu_wen_jian))
  zhu_ce_chu_li_qi('downloads:selectDir', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] })
    if (jie_guo.canceled || !jie_guo.filePaths[0]) return null
    cun_chu.set('setting', { downloadDir: jie_guo.filePaths[0] })
    tong_bu.schedule()
    return jie_guo.filePaths[0]
  })
  zhu_ce_chu_li_qi('downloads:openFile', async (wen_jian_lu_jing: string) => { await shell.openPath(wen_jian_lu_jing) })
  zhu_ce_chu_li_qi('downloads:showInFolder', (wen_jian_lu_jing: string) => { shell.showItemInFolder(wen_jian_lu_jing) })

  zhu_ce_chu_li_qi('library:recordListen', (ting_ge_shi_jian: DesktopState['listeningEvents'] extends Array<infer T> ? T : never) => {
    const dang_qian_shi_jian = cun_chu.getSnapshot().listeningEvents ?? []
    cun_chu.set('listeningEvents', [...dang_qian_shi_jian, ting_ge_shi_jian].slice(-3000))
    tong_bu.schedule()
  })
  zhu_ce_chu_li_qi('library:recordRecommendationFeedback', (zai_he: any) => { yin_yue_bian_liang_service.recordRecommendationFeedback(zai_he); tong_bu.schedule() })
  zhu_ce_chu_li_qi('library:getReport', (zhou_qi: any) => computeListeningReport(cun_chu.getSnapshot().listeningEvents ?? [], zhou_qi))
  zhu_ce_chu_li_qi('library:getTrackSummary', (qu_mu_biao_shi_2: string) => computeTrackSummary(cun_chu.getSnapshot().listeningEvents ?? [], qu_mu_biao_shi_2))
  zhu_ce_chu_li_qi('library:clearHistory', () => { cun_chu.patch({ listeningEvents: [], recentTracks: [], listeningDays: [] }); tong_bu.schedule() })

  zhu_ce_chu_li_qi('window:minimize', () => { huo_qu_chuang_kou()?.minimize() })
  zhu_ce_chu_li_qi('window:toggleMaximize', () => { const dang_qian_chuang_kou = huo_qu_chuang_kou(); if (!dang_qian_chuang_kou) return false; if (dang_qian_chuang_kou.isMaximized()) dang_qian_chuang_kou.unmaximize(); else dang_qian_chuang_kou.maximize(); return dang_qian_chuang_kou.isMaximized() })
  zhu_ce_chu_li_qi('window:close', () => { huo_qu_chuang_kou()?.close() })
  zhu_ce_chu_li_qi('window:isMaximized', () => Boolean(huo_qu_chuang_kou()?.isMaximized()))
  zhu_ce_chu_li_qi('window:toggleFullscreen', () => { const dang_qian_chuang_kou = huo_qu_chuang_kou(); if (!dang_qian_chuang_kou) return false; dang_qian_chuang_kou.setFullScreen(!dang_qian_chuang_kou.isFullScreen()); return dang_qian_chuang_kou.isFullScreen() })

  zhu_ce_chu_li_qi('local:importFiles', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'], filters: [{ name: '音频文件', extensions: [...yin_pin_kuo_zhan_ming].map(kuo_zhan => kuo_zhan.slice(1)) }] })
    if (jie_guo.canceled) return cun_chu.get().localTracks
    const dang_qian_zhuang_tai = cun_chu.get()
    const dao_ru_qu_mu = jie_guo.filePaths.filter(wen_jian_lu_jing => yin_pin_kuo_zhan_ming.has(extname(wen_jian_lu_jing).toLowerCase())).map(wen_jian_lu_jing => {
      const biao_ti = basename(wen_jian_lu_jing, extname(wen_jian_lu_jing))
      const pi_pei = /^(.+?)\s+-\s+(.+)$/.exec(biao_ti)
      const ge_shou = pi_pei?.[1]?.trim() ?? ''
      const ge_ming = pi_pei?.[2]?.trim() ?? biao_ti
      return { id: `local:${randomUUID()}`, source: 'local', name: ge_ming, singer: ge_shou, filePath: wen_jian_lu_jing, ext: extname(wen_jian_lu_jing).slice(1).toLowerCase() } as Track
    })
    const lu_jing_suo_yin = new Map(
      dang_qian_zhuang_tai.localTracks
        .filter(qu_mu => qu_mu.filePath)
        .map(qu_mu => [gui_fan_ben_di_lu_jing_jian(qu_mu.filePath!), qu_mu]),
    )
    for (const qu_mu of dao_ru_qu_mu) {
      const lu_jing_jian = gui_fan_ben_di_lu_jing_jian(qu_mu.filePath!)
      const yi_you_qu_mu = lu_jing_suo_yin.get(lu_jing_jian)
      lu_jing_suo_yin.set(lu_jing_jian, yi_you_qu_mu ? { ...yi_you_qu_mu, filePath: qu_mu.filePath } : qu_mu)
    }
    const qu_mu_lie_biao = [...lu_jing_suo_yin.values()]
    cun_chu.set('localTracks', qu_mu_lie_biao)
    tong_bu.schedule()
    return qu_mu_lie_biao
  })
  zhu_ce_chu_li_qi('local:removeTrack', (qu_mu_biao_shi: string) => { const qu_mu_lie_biao = cun_chu.get().localTracks.filter(qu_mu => qu_mu.id !== qu_mu_biao_shi); cun_chu.set('localTracks', qu_mu_lie_biao); tong_bu.schedule(); return qu_mu_lie_biao })

  zhu_ce_chu_li_qi('dialog:audio', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'], filters: [{ name: '音频文件', extensions: [...yin_pin_kuo_zhan_ming].map(kuo_zhan => kuo_zhan.slice(1)) }] })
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
    const jie_guo = await dialog.showSaveDialog({ defaultPath: join(app.getPath('documents'), 'auralis-backup.json'), filters: [{ name: 'Auralis · 星聆 备份', extensions: ['json'] }] })
    if (jie_guo.canceled || !jie_guo.filePath) return { ok: false, canceled: true }
    const zhuang_tai = cun_chu.get()
    const bei_fen_shu_ju = { ...zhuang_tai, accountSession: null, accountSyncState: { ...zhuang_tai.accountSyncState, status: 'idle', lastError: undefined } }
    writeFileSync(jie_guo.filePath, JSON.stringify(bei_fen_shu_ju, null, 2), 'utf8')
    return { ok: true, filePath: jie_guo.filePath }
  })
  zhu_ce_chu_li_qi('dialog:exportLyric', async (wen_jian_ming: string, ge_ci_nei_rong: string) => {
    let ming_cheng = sanitizeFileName(wen_jian_ming).replace(/\.lrc$/i, '')
    ming_cheng = `${ming_cheng || '歌词'}.lrc`
    const jie_guo = await dialog.showSaveDialog({ defaultPath: join(app.getPath('documents'), ming_cheng), filters: [{ name: 'LRC 歌词', extensions: ['lrc'] }] })
    if (jie_guo.canceled || !jie_guo.filePath) return { ok: false, canceled: true }
    writeFileSync(jie_guo.filePath, ge_ci_nei_rong, 'utf8')
    return { ok: true, filePath: jie_guo.filePath }
  })
  const huo_qu_huan_cun_tong_ji = async () => {
    const [tu_pian_tong_ji, jie_kou_tong_ji, yin_pin_tong_ji] = await Promise.all([
      dai_li.getImageCacheStats(),
      yin_yue_bian_liang_service.getApiCacheStats(),
      dai_li.getAudioCacheStats(),
    ])
    return {
      imageBytes: tu_pian_tong_ji.bytes,
      imageFiles: tu_pian_tong_ji.files,
      apiBytes: jie_kou_tong_ji.bytes,
      audioBytes: yin_pin_tong_ji.bytes,
      audioFiles: yin_pin_tong_ji.files,
      totalBytes: tu_pian_tong_ji.bytes + jie_kou_tong_ji.bytes + yin_pin_tong_ji.bytes,
    }
  }
  zhu_ce_chu_li_qi('app:getCacheInfo', () => huo_qu_huan_cun_tong_ji())
  zhu_ce_chu_li_qi('app:clearCache', async () => {
    const [tu_pian_qing_li_zi_jie, jie_kou_qing_li_zi_jie, yin_pin_qing_li_zi_jie] = await Promise.all([
      dai_li.clearImageCache(),
      yin_yue_bian_liang_service.clearCaches(),
      dai_li.clearAudioCache(),
    ])
    const zui_xin_tong_ji = await huo_qu_huan_cun_tong_ji()
    return {
      clearedBytes: tu_pian_qing_li_zi_jie + jie_kou_qing_li_zi_jie + yin_pin_qing_li_zi_jie,
      ...zui_xin_tong_ji,
    }
  })
  zhu_ce_chu_li_qi('dialog:importBackup', async () => {
    const jie_guo = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'Auralis · 星聆 备份', extensions: ['json'] }] })
    const wen_jian_lu_jing = jie_guo.filePaths[0]
    if (jie_guo.canceled || !wen_jian_lu_jing) return { ok: false, importedPlaylists: 0, importedTracks: 0, canceled: true }
    const jie_xi_shu_ju: unknown = JSON.parse(await readFile(wen_jian_lu_jing, 'utf8'))
    if (!jie_xi_shu_ju || typeof jie_xi_shu_ju !== 'object' || Array.isArray(jie_xi_shu_ju)) throw new Error('备份文件格式无效')
    const bei_fen = jie_xi_shu_ju as Partial<DesktopState>
    const dang_qian_zhuang_tai = cun_chu.get()
    const geng_xin_bu_ding: Partial<DesktopState> = {}
    const he_fa_shu_ju: Partial<Record<keyof DesktopState, (zhi: unknown) => boolean>> = {
      userList: Array.isArray, lists: zhi => Boolean(zhi && typeof zhi === 'object' && !Array.isArray(zhi)), playlistCovers: zhi => Boolean(zhi && typeof zhi === 'object' && !Array.isArray(zhi)),
      recentTracks: Array.isArray, localTracks: Array.isArray, dislikeList: Array.isArray, searchHistory: Array.isArray, selectedApiId: zhi => typeof zhi === 'string',
      theme: zhi => typeof zhi === 'string', fontSize: zhi => typeof zhi === 'number', listeningEvents: Array.isArray, customLyrics: zhi => Boolean(zhi && typeof zhi === 'object' && !Array.isArray(zhi)), immersive: zhi => Boolean(zhi && typeof zhi === 'object' && !Array.isArray(zhi)),
    }
    for (const [jian, jian_yan] of Object.entries(he_fa_shu_ju) as [keyof DesktopState, (zhi: unknown) => boolean][]) {
      const zhi = bei_fen[jian]
      if (zhi !== undefined && jian_yan(zhi)) (geng_xin_bu_ding as any)[jian] = zhi
    }
    if (Array.isArray(bei_fen.userApis)) geng_xin_bu_ding.userApis = bei_fen.userApis.filter(yin_yuan => !yin_yuan.builtin)
    if (bei_fen.setting && typeof bei_fen.setting === 'object' && !Array.isArray(bei_fen.setting)) geng_xin_bu_ding.setting = { ...dang_qian_zhuang_tai.setting, ...bei_fen.setting, downloadDir: dang_qian_zhuang_tai.setting.downloadDir }
    cun_chu.patch(geng_xin_bu_ding)
    tong_bu.schedule()
    const dao_ru_ge_dan_shu = Object.keys(bei_fen.lists ?? {}).filter(ge_dan_biao_shi => !['default', 'love', 'temp'].includes(ge_dan_biao_shi)).length
    const dao_ru_qu_mu_shu = Object.values(bei_fen.lists ?? {}).reduce((zong_shu, lie_biao) => zong_shu + (Array.isArray(lie_biao) ? lie_biao.length : 0), 0) + (bei_fen.localTracks?.length ?? 0)
    return { ok: true, importedPlaylists: dao_ru_ge_dan_shu, importedTracks: dao_ru_qu_mu_shu }
  })

  const huo_qu_yin_yuan_lie_biao = () => {
    const zhuang_tai = cun_chu.get()
    const nei_zhi_kong_zhi = Array.isArray(zhuang_tai.setting.disabledBuiltinApiIds)
      ? zhuang_tai.setting.disabledBuiltinApiIds
      : zhuang_tai.setting.builtinApiEnabled === false ? false : true
    return yong_hu_jie_kou_bian_liang_manager.getRuntimeList(zhuang_tai.userApis, nei_zhi_kong_zhi)
  }

  zhu_ce_chu_li_qi('api:list', () => huo_qu_yin_yuan_lie_biao())
  zhu_ce_chu_li_qi('api:import', (jiao_ben: string) => {
    const yin_yuan_ji_lu = parseScriptMetadata(jiao_ben)
    cun_chu.set('userApis', [...cun_chu.get().userApis.filter(yin_yuan => yin_yuan.id !== yin_yuan_ji_lu.id), yin_yuan_ji_lu])
    void yong_hu_jie_kou_bian_liang_manager.ensureLoaded(yin_yuan_ji_lu).catch(() => undefined)
    tong_bu.schedule()
    return yin_yuan_ji_lu
  })
  zhu_ce_chu_li_qi('api:remove', (yin_yuan_biao_shi_4: string) => {
    if (isBuiltinUserApiId(yin_yuan_biao_shi_4)) throw new Error('内置音源不可删除')
    yong_hu_jie_kou_bian_liang_manager.unload(yin_yuan_biao_shi_4)
    const dang_qian_zhuang_tai = cun_chu.get()
    const sheng_yu_yin_yuan = dang_qian_zhuang_tai.userApis.filter(yin_yuan => yin_yuan.id !== yin_yuan_biao_shi_4)
    const geng_xin_zhi: Partial<DesktopState> = { userApis: sheng_yu_yin_yuan }
    if (dang_qian_zhuang_tai.selectedApiId === yin_yuan_biao_shi_4) geng_xin_zhi.selectedApiId = BUILTIN_USER_API_ID
    cun_chu.patch(geng_xin_zhi)
    tong_bu.schedule()
    return huo_qu_yin_yuan_lie_biao()
  })
  zhu_ce_chu_li_qi('api:select', (yin_yuan_biao_shi_3: string) => {
    const yi_cun_zai = isBuiltinUserApiId(yin_yuan_biao_shi_3) || cun_chu.get().userApis.some(yin_yuan => yin_yuan.id === yin_yuan_biao_shi_3)
    if (!yi_cun_zai) throw new Error('音源不存在')
    cun_chu.set('selectedApiId', yin_yuan_biao_shi_3)
    const mu_biao_yin_yuan = huo_qu_yin_yuan_lie_biao().find(yin_yuan => yin_yuan.id === yin_yuan_biao_shi_3)
    if (mu_biao_yin_yuan) void yong_hu_jie_kou_bian_liang_manager.ensureLoaded(mu_biao_yin_yuan).catch(() => undefined)
    tong_bu.schedule()
    return huo_qu_yin_yuan_lie_biao()
  })
  zhu_ce_chu_li_qi('api:toggle', (yin_yuan_biao_shi_2: string, yi_qi_yong: boolean) => {
    if (isBuiltinUserApiId(yin_yuan_biao_shi_2)) {
      const dang_qian_she_zhi = cun_chu.get().setting
      const yi_jin_yong_ji_he = new Set(Array.isArray(dang_qian_she_zhi.disabledBuiltinApiIds) ? dang_qian_she_zhi.disabledBuiltinApiIds : dang_qian_she_zhi.builtinApiEnabled === false ? BUILTIN_USER_APIS.map(a => a.id) : [])
      if (yi_qi_yong) yi_jin_yong_ji_he.delete(yin_yuan_biao_shi_2)
      else yi_jin_yong_ji_he.add(yin_yuan_biao_shi_2)
      const xin_she_zhi = { ...dang_qian_she_zhi, disabledBuiltinApiIds: [...yi_jin_yong_ji_he] }
      delete xin_she_zhi.builtinApiEnabled
      cun_chu.set('setting', xin_she_zhi)
      return huo_qu_yin_yuan_lie_biao()
    }
    if (!cun_chu.get().userApis.some(yin_yuan => yin_yuan.id === yin_yuan_biao_shi_2)) throw new Error('音源不存在')
    cun_chu.set('userApis', cun_chu.get().userApis.map(yin_yuan => yin_yuan.id === yin_yuan_biao_shi_2 ? { ...yin_yuan, enabled: Boolean(yi_qi_yong) } : yin_yuan))
    tong_bu.schedule()
    return huo_qu_yin_yuan_lie_biao()
  })
  zhu_ce_chu_li_qi('api:test', async (yin_yuan_biao_shi: string) => {
    const yin_yuan_ji_lu = huo_qu_yin_yuan_lie_biao().find(yin_yuan => yin_yuan.id === yin_yuan_biao_shi)
    if (!yin_yuan_ji_lu) throw new Error('音源不存在')
    return yong_hu_jie_kou_bian_liang_manager.testApi(yin_yuan_ji_lu)
  })

  zhu_ce_chu_li_qi('account:request', (lu_jing: string, fang_fa?: string, shu_ju?: unknown) => tong_bu.request(lu_jing, fang_fa, shu_ju))
  zhu_ce_chu_li_qi('account:sync', (tong_bu_yu?: SyncDomain[], chong_tu_ce_lve?: SyncConflictStrategy) => tong_bu.sync(tong_bu_yu, chong_tu_ce_lve))

  zhu_ce_chu_li_qi('app:version', () => app.getVersion())
  zhu_ce_chu_li_qi('app:shortcutStatus', () => huo_qu_kuai_jie_jian_zhuang_tai())
  zhu_ce_chu_li_qi('app:openExternal', async (di_zhi: string) => {
    const jie_xi_di_zhi = new URL(di_zhi)
    if (jie_xi_di_zhi.protocol !== 'http:' && jie_xi_di_zhi.protocol !== 'https:') throw new Error('仅支持打开 http/https 链接')
    await shell.openExternal(jie_xi_di_zhi.toString())
  })

  ipcMain.on('playback:update', (nei_bu_shi_jian_2, qu_mu: Track | null, zheng_zai_bo_fang: boolean) => {
    const dang_qian_chuang_kou = huo_qu_chuang_kou()
    if (!dang_qian_chuang_kou || dang_qian_chuang_kou.isDestroyed() || dang_qian_chuang_kou.webContents.isDestroyed()) return
    dang_qian_chuang_kou?.setTitle(qu_mu ? `${zheng_zai_bo_fang ? '▶' : 'Ⅱ'} ${qu_mu.name} — Auralis · 星聆` : 'Auralis · 星聆')
  })
  ipcMain.on('playback:command', (nei_bu_shi_jian, dong_zuo: 'toggle' | 'next' | 'previous') => { const dang_qian_chuang_kou = huo_qu_chuang_kou(); if (dang_qian_chuang_kou && !dang_qian_chuang_kou.isDestroyed() && !dang_qian_chuang_kou.webContents.isDestroyed()) dang_qian_chuang_kou.webContents.send('playback:command', dong_zuo) })
}
