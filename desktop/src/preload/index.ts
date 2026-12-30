import { contextBridge, ipcRenderer } from 'electron'
import type { MusicPlusApi } from '../shared/ipcTypes'

const zhu_jin_cheng_jie_kou: MusicPlusApi = {
  state: {
    get: () => ipcRenderer.invoke('state:get'),
    set: (zhuang_tai_jian, zhuang_tai_zhi) => ipcRenderer.invoke('state:set', zhuang_tai_jian, zhuang_tai_zhi),
    patch: geng_xin_zhi => ipcRenderer.invoke('state:patch', geng_xin_zhi),
  },
  music: {
    search: (guan_jian_ci, lai_yuan, ye_ma, xuan_xiang) => ipcRenderer.invoke('music:search', guan_jian_ci, lai_yuan, ye_ma, xuan_xiang),
    charts: (lai_yuan, xuan_xiang) => ipcRenderer.invoke('music:charts', lai_yuan, xuan_xiang),
    chartTracks: (lai_yuan, bang_dan_biao_shi, ye_ma, xuan_xiang) => ipcRenderer.invoke('music:chartTracks', lai_yuan, bang_dan_biao_shi, ye_ma, xuan_xiang),
    playlists: (lai_yuan, pai_xu_biao_shi, ye_ma, biao_qian_biao_shi, xuan_xiang) => ipcRenderer.invoke('music:playlists', lai_yuan, pai_xu_biao_shi, ye_ma, biao_qian_biao_shi, xuan_xiang),
    playlist: (lai_yuan, ge_dan_biao_shi, ye_ma, xuan_xiang) => ipcRenderer.invoke('music:playlist', lai_yuan, ge_dan_biao_shi, ye_ma, xuan_xiang),
    hotSearch: (lai_yuan, xuan_xiang) => ipcRenderer.invoke('music:hotSearch', lai_yuan, xuan_xiang),
    tipSearch: (guan_jian_ci, lai_yuan, xuan_xiang) => ipcRenderer.invoke('music:tipSearch', guan_jian_ci, lai_yuan, xuan_xiang),
    searchPlaylists: (guan_jian_ci, lai_yuan, ye_ma, xuan_xiang) => ipcRenderer.invoke('music:searchPlaylists', guan_jian_ci, lai_yuan, ye_ma, xuan_xiang),
    playlistTags: (lai_yuan, xuan_xiang) => ipcRenderer.invoke('music:playlistTags', lai_yuan, xuan_xiang),
    importPlaylist: (shu_ru_nei_rong, lai_yuan) => ipcRenderer.invoke('music:importPlaylist', shu_ru_nei_rong, lai_yuan),
    comments: (qu_mu, xuan_xiang) => ipcRenderer.invoke('music:comments', qu_mu, xuan_xiang),
    artist: (ge_shou_ming, lai_yuan, xuan_xiang) => ipcRenderer.invoke('music:artist', ge_shou_ming, lai_yuan, xuan_xiang),
    officialInfo: qu_mu => ipcRenderer.invoke('music:officialInfo', qu_mu),
    recommendations: (lai_yuan, xuan_xiang) => ipcRenderer.invoke('music:recommendations', lai_yuan, xuan_xiang),
    fmNext: (lai_yuan, xuan_xiang) => ipcRenderer.invoke('music:fmNext', lai_yuan, xuan_xiang),
    lyric: (qu_mu, xuan_xiang) => ipcRenderer.invoke('music:lyric', qu_mu, xuan_xiang),
    pic: (qu_mu, xuan_xiang) => ipcRenderer.invoke('music:pic', qu_mu, xuan_xiang),
    resolve: (qu_mu, xuan_xiang) => ipcRenderer.invoke('music:resolve', qu_mu, xuan_xiang),
    prefetch: (qu_mu, xuan_xiang) => ipcRenderer.invoke('music:prefetch', qu_mu, xuan_xiang),
    cancelPrefetch: qu_mu_jian => ipcRenderer.invoke('music:cancelPrefetch', qu_mu_jian),
    prefetchDetail: (lai_yuan, lei_xing, mu_biao_shi) => ipcRenderer.invoke('music:prefetchDetail', lai_yuan, lei_xing, mu_biao_shi),
    proxyImage: di_zhi => ipcRenderer.invoke('music:proxyImage', di_zhi),
  },
  local: {
    importFiles: () => ipcRenderer.invoke('local:importFiles'),
    removeTrack: qu_mu_biao_shi_2 => ipcRenderer.invoke('local:removeTrack', qu_mu_biao_shi_2),
    onUpdated: hui_diao => {
      const jian_ting_qi = (nei_bu_shi_jian_4: Electron.IpcRendererEvent, qu_mu_lie_biao: Parameters<typeof hui_diao>[0]) => hui_diao(qu_mu_lie_biao)
      ipcRenderer.on('local:updated', jian_ting_qi)
      return () => ipcRenderer.removeListener('local:updated', jian_ting_qi)
    },
  },
  downloads: {
    list: () => ipcRenderer.invoke('downloads:list'),
    start: (qu_mu, yin_zhi) => ipcRenderer.invoke('downloads:start', qu_mu, yin_zhi),
    retry: ren_wu_biao_shi_3 => ipcRenderer.invoke('downloads:retry', ren_wu_biao_shi_3),
    cancel: ren_wu_biao_shi_2 => ipcRenderer.invoke('downloads:cancel', ren_wu_biao_shi_2),
    remove: (ren_wu_biao_shi, shan_chu_wen_jian) => ipcRenderer.invoke('downloads:remove', ren_wu_biao_shi, shan_chu_wen_jian),
    selectDir: () => ipcRenderer.invoke('downloads:selectDir'),
    openFile: wen_jian_lu_jing => ipcRenderer.invoke('downloads:openFile', wen_jian_lu_jing),
    showInFolder: wen_jian_lu_jing => ipcRenderer.invoke('downloads:showInFolder', wen_jian_lu_jing),
    onProgress: hui_diao => {
      const jian_ting_qi = (nei_bu_shi_jian_3: Electron.IpcRendererEvent, ji_lu_lie_biao: Parameters<typeof hui_diao>[0]) => hui_diao(ji_lu_lie_biao)
      ipcRenderer.on('downloads:progress', jian_ting_qi)
      return () => ipcRenderer.removeListener('downloads:progress', jian_ting_qi)
    },
  },
  library: {
    recordListen: ting_ge_shi_jian => ipcRenderer.invoke('library:recordListen', ting_ge_shi_jian),
    recordRecommendationFeedback: zai_he => ipcRenderer.invoke('library:recordRecommendationFeedback', zai_he),
    getReport: zhou_qi => ipcRenderer.invoke('library:getReport', zhou_qi),
    getTrackSummary: qu_mu_biao_shi => ipcRenderer.invoke('library:getTrackSummary', qu_mu_biao_shi),
    clearHistory: () => ipcRenderer.invoke('library:clearHistory'),
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
    onMaximizedChange: hui_diao => {
      const jian_ting_qi = (nei_bu_shi_jian_2: Electron.IpcRendererEvent, yi_zui_da_hua: boolean) => hui_diao(yi_zui_da_hua)
      ipcRenderer.on('window:maximized', jian_ting_qi)
      return () => ipcRenderer.removeListener('window:maximized', jian_ting_qi)
    },
  },
  playback: {
    command: dong_zuo => ipcRenderer.send('playback:command', dong_zuo),
    update: (qu_mu, zheng_zai_bo_fang) => ipcRenderer.send('playback:update', qu_mu, zheng_zai_bo_fang),
    onCommand: hui_diao => {
      const jian_ting_qi = (nei_bu_shi_jian: Electron.IpcRendererEvent, dong_zuo: 'toggle' | 'next' | 'previous' | 'quit') => hui_diao(dong_zuo)
      ipcRenderer.on('playback:command', jian_ting_qi)
      return () => ipcRenderer.removeListener('playback:command', jian_ting_qi)
    },
  },
  dialog: {
    openAudio: () => ipcRenderer.invoke('dialog:audio'),
    openScript: () => ipcRenderer.invoke('dialog:script'),
    openImage: () => ipcRenderer.invoke('dialog:image'),
    exportBackup: () => ipcRenderer.invoke('dialog:exportBackup'),
    importBackup: () => ipcRenderer.invoke('dialog:importBackup'),
    exportLyric: (wen_jian_ming, ge_ci_nei_rong) => ipcRenderer.invoke('dialog:exportLyric', wen_jian_ming, ge_ci_nei_rong),
  },
  apis: {
    list: () => ipcRenderer.invoke('api:list'),
    import: jiao_ben => ipcRenderer.invoke('api:import', jiao_ben),
    remove: yin_yuan_biao_shi_4 => ipcRenderer.invoke('api:remove', yin_yuan_biao_shi_4),
    select: yin_yuan_biao_shi_3 => ipcRenderer.invoke('api:select', yin_yuan_biao_shi_3),
    toggle: (yin_yuan_biao_shi_2, yi_qi_yong) => ipcRenderer.invoke('api:toggle', yin_yuan_biao_shi_2, yi_qi_yong),
    test: yin_yuan_biao_shi => ipcRenderer.invoke('api:test', yin_yuan_biao_shi),
  },
  account: {
    request: (lu_jing, fang_fa, shu_ju) => ipcRenderer.invoke('account:request', lu_jing, fang_fa, shu_ju),
    sync: (tong_bu_yu, chong_tu_ce_lve) => ipcRenderer.invoke('account:sync', tong_bu_yu, chong_tu_ce_lve),
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:version'),
    getShortcutStatus: () => ipcRenderer.invoke('app:shortcutStatus'),
    openExternal: di_zhi => ipcRenderer.invoke('app:openExternal', di_zhi),
    getCacheInfo: () => ipcRenderer.invoke('app:getCacheInfo'),
    clearCache: () => ipcRenderer.invoke('app:clearCache'),
  },
}

contextBridge.exposeInMainWorld('musicPlus', zhu_jin_cheng_jie_kou)
