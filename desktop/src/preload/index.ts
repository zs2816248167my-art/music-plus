import { contextBridge, ipcRenderer } from 'electron'
import type { MusicPlusApi } from '../shared/ipcTypes'

const api: MusicPlusApi = {
  state: {
    get: () => ipcRenderer.invoke('state:get'),
    set: (key, value) => ipcRenderer.invoke('state:set', key, value),
    patch: values => ipcRenderer.invoke('state:patch', values),
  },
  music: {
    search: (keyword, source, page, options) => ipcRenderer.invoke('music:search', keyword, source, page, options),
    charts: (source, options) => ipcRenderer.invoke('music:charts', source, options),
    chartTracks: (source, bangid, page, options) => ipcRenderer.invoke('music:chartTracks', source, bangid, page, options),
    playlists: (source, sortId, page, tagId, options) => ipcRenderer.invoke('music:playlists', source, sortId, page, tagId, options),
    playlist: (source, id, page, options) => ipcRenderer.invoke('music:playlist', source, id, page, options),
    hotSearch: (source, options) => ipcRenderer.invoke('music:hotSearch', source, options),
    tipSearch: (keyword, source, options) => ipcRenderer.invoke('music:tipSearch', keyword, source, options),
    searchPlaylists: (keyword, source, page, options) => ipcRenderer.invoke('music:searchPlaylists', keyword, source, page, options),
    playlistTags: (source, options) => ipcRenderer.invoke('music:playlistTags', source, options),
    importPlaylist: (input, source) => ipcRenderer.invoke('music:importPlaylist', input, source),
    comments: (track, options) => ipcRenderer.invoke('music:comments', track, options),
    artist: (name, source, options) => ipcRenderer.invoke('music:artist', name, source, options),
    officialInfo: track => ipcRenderer.invoke('music:officialInfo', track),
    recommendations: (source, options) => ipcRenderer.invoke('music:recommendations', source, options),
    fmNext: (source, options) => ipcRenderer.invoke('music:fmNext', source, options),
    lyric: (track, options) => ipcRenderer.invoke('music:lyric', track, options),
    pic: (track, options) => ipcRenderer.invoke('music:pic', track, options),
    resolve: (track, options) => ipcRenderer.invoke('music:resolve', track, options),
    prefetch: (track, options) => ipcRenderer.invoke('music:prefetch', track, options),
    prefetchDetail: (source, kind, id) => ipcRenderer.invoke('music:prefetchDetail', source, kind, id),
    proxyImage: url => ipcRenderer.invoke('music:proxyImage', url),
  },
  local: {
    importFiles: () => ipcRenderer.invoke('local:importFiles'),
    removeTrack: id => ipcRenderer.invoke('local:removeTrack', id),
  },
  downloads: {
    list: () => ipcRenderer.invoke('downloads:list'),
    start: (track, quality) => ipcRenderer.invoke('downloads:start', track, quality),
    cancel: id => ipcRenderer.invoke('downloads:cancel', id),
    remove: (id, deleteFile) => ipcRenderer.invoke('downloads:remove', id, deleteFile),
    selectDir: () => ipcRenderer.invoke('downloads:selectDir'),
    openFile: filePath => ipcRenderer.invoke('downloads:openFile', filePath),
    showInFolder: filePath => ipcRenderer.invoke('downloads:showInFolder', filePath),
    onProgress: callback => {
      const listener = (_event: Electron.IpcRendererEvent, records: Parameters<typeof callback>[0]) => callback(records)
      ipcRenderer.on('downloads:progress', listener)
      return () => ipcRenderer.removeListener('downloads:progress', listener)
    },
  },
  library: {
    recordListen: event => ipcRenderer.invoke('library:recordListen', event),
    recordRecommendationFeedback: payload => ipcRenderer.invoke('library:recordRecommendationFeedback', payload),
    getReport: period => ipcRenderer.invoke('library:getReport', period),
    getTrackSummary: trackId => ipcRenderer.invoke('library:getTrackSummary', trackId),
    clearHistory: () => ipcRenderer.invoke('library:clearHistory'),
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
    onMaximizedChange: callback => {
      const listener = (_event: Electron.IpcRendererEvent, maximized: boolean) => callback(maximized)
      ipcRenderer.on('window:maximized', listener)
      return () => ipcRenderer.removeListener('window:maximized', listener)
    },
  },
  playback: {
    command: action => ipcRenderer.send('playback:command', action),
    update: (track, playing) => ipcRenderer.send('playback:update', track, playing),
    onCommand: callback => {
      const listener = (_event: Electron.IpcRendererEvent, action: 'toggle' | 'next' | 'previous' | 'quit') => callback(action)
      ipcRenderer.on('playback:command', listener)
      return () => ipcRenderer.removeListener('playback:command', listener)
    },
  },
  dialog: {
    openAudio: () => ipcRenderer.invoke('dialog:audio'),
    openScript: () => ipcRenderer.invoke('dialog:script'),
    openImage: () => ipcRenderer.invoke('dialog:image'),
    exportBackup: () => ipcRenderer.invoke('dialog:exportBackup'),
    importBackup: () => ipcRenderer.invoke('dialog:importBackup'),
  },
  apis: {
    list: () => ipcRenderer.invoke('api:list'),
    import: script => ipcRenderer.invoke('api:import', script),
    remove: id => ipcRenderer.invoke('api:remove', id),
    select: id => ipcRenderer.invoke('api:select', id),
    toggle: (id, enabled) => ipcRenderer.invoke('api:toggle', id, enabled),
    test: id => ipcRenderer.invoke('api:test', id),
  },
  account: {
    request: (path, method, data) => ipcRenderer.invoke('account:request', path, method, data),
    sync: (domains, strategy) => ipcRenderer.invoke('account:sync', domains, strategy),
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:version'),
    getShortcutStatus: () => ipcRenderer.invoke('app:shortcutStatus'),
    openExternal: url => ipcRenderer.invoke('app:openExternal', url),
  },
}

contextBridge.exposeInMainWorld('musicPlus', api)
