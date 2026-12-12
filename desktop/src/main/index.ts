import { app, BrowserWindow, globalShortcut, Menu, nativeImage, Tray } from 'electron'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { JsonStorage } from './storage'
import { AccountSync } from './accountSync'
import { AudioProxy } from './audioProxy'
import { registerIpc } from './ipc'
import { UserApiManager } from './userApiSandbox'
import { MusicService } from './musicService'

process.on('unhandledRejection', error => {
  console.warn('[main] unhandledRejection:', error instanceof Error ? error.message : String(error))
})

process.on('uncaughtException', error => {
  console.error('[main] uncaughtException:', error instanceof Error ? error.stack || error.message : String(error))
})

let window: BrowserWindow | null = null
let tray: Tray | null = null
let quitting = false
let store: JsonStorage | null = null
let proxy: AudioProxy | null = null
const shortcutStatus = { playPause: false, next: false, previous: false }
const userApiManager = new UserApiManager()

const loadAppIcon = () => {
  const candidates = [
    join(__dirname, '../../../../resources/icon.png'),
    join(app.getAppPath(), 'resources/icon.png'),
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      try {
        const img = nativeImage.createFromBuffer(readFileSync(candidate))
        if (!img.isEmpty()) return img
      } catch {
        // 尝试下一候选路径
      }
    }
  }
  return nativeImage.createEmpty()
}

const showWindow = (): void => {
  if (!window) return
  if (window.isMinimized()) window.restore()
  window.show()
  window.focus()
}

const createWindow = (): void => {
  if (window) return showWindow()
  const icon = loadAppIcon()
  window = new BrowserWindow({
    width: 1240,
    height: 780,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#F5F6F8',
    title: 'MUSIC++',
    ...(icon.isEmpty() ? {} : { icon }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  if (process.env.VITE_DEV_SERVER_URL) void window.loadURL(process.env.VITE_DEV_SERVER_URL)
  else void window.loadFile(join(__dirname, '../../../renderer/index.html'))
  window.on('maximize', () => window?.webContents.send('window:maximized', true))
  window.on('unmaximize', () => window?.webContents.send('window:maximized', false))
  window.on('close', event => {
    if (!quitting && store?.getSnapshot().setting.minimizeToTray) {
      event.preventDefault()
      window?.hide()
      return
    }
    if (quitting) store?.flushSync()
    quitting = true
  })
  window.on('closed', () => {
    window = null
  })
}

const createTray = (): void => {
  const icon = loadAppIcon()
  const trayIcon = icon.isEmpty() ? icon : icon.resize({ width: 32, height: 32 })
  tray = new Tray(trayIcon)
  tray.setToolTip('MUSIC++')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '显示 / 隐藏', click: () => (window?.isVisible() ? window.hide() : showWindow()) },
      { label: '播放 / 暂停', click: () => window?.webContents.send('playback:command', 'toggle') },
      { label: '上一首', click: () => window?.webContents.send('playback:command', 'previous') },
      { label: '下一首', click: () => window?.webContents.send('playback:command', 'next') },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          quitting = true
          app.quit()
        },
      },
    ]),
  )
  tray.on('double-click', showWindow)
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!window) createWindow()
    else showWindow()
  })
  app.whenReady().then(async () => {
    store = new JsonStorage()
    const audioProxy = new AudioProxy(join(app.getPath('userData'), 'cache', 'images'))
    proxy = audioProxy
    const sync = new AccountSync(store)
    const musicService = new MusicService(store, userApiManager, audioProxy, join(app.getPath('userData'), 'cache', 'api-cache.json'))
    await audioProxy.start()
    registerIpc(store, sync, audioProxy, () => window, userApiManager, musicService, () => ({ ...shortcutStatus }))

    // 启动预热当前主音源和默认排序前两个启用内置音源。
    const currentState = store.getSnapshot()
    const control = Array.isArray(currentState.setting.disabledBuiltinApiIds)
      ? currentState.setting.disabledBuiltinApiIds
      : currentState.setting.builtinApiEnabled === false ? false : true
    const allApis = userApiManager.getRuntimeList(currentState.userApis, control)
    const active = allApis.find(api => api.id === currentState.selectedApiId && api.enabled !== false)
    const warmup = [
      ...(active ? [active] : []),
      ...allApis.filter(api => api.builtin && api.enabled !== false && api.id !== active?.id).slice(0, 2),
    ]
    for (const api of warmup) void userApiManager.ensureLoaded(api).catch(() => undefined)

    createWindow()
    createTray()
    void musicService.warmup()
    shortcutStatus.playPause = globalShortcut.register('MediaPlayPause', () =>
      window?.webContents.send('playback:command', 'toggle'),
    )
    shortcutStatus.next = globalShortcut.register('MediaNextTrack', () =>
      window?.webContents.send('playback:command', 'next'),
    )
    shortcutStatus.previous = globalShortcut.register('MediaPreviousTrack', () =>
      window?.webContents.send('playback:command', 'previous'),
    )
  })
  app.on('before-quit', () => {
    quitting = true
    globalShortcut.unregisterAll()
    store?.flushSync()
    proxy?.close()
  })
  app.on('activate', () => {
    if (!window) createWindow()
    else showWindow()
  })
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
