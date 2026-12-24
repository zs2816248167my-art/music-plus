import { app, BrowserWindow, globalShortcut, Menu, nativeImage, shell, Tray } from 'electron'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { JsonStorage } from './storage'
import { AccountSync } from './accountSync'
import { AudioProxy } from './audioProxy'
import { registerIpc } from './ipc'
import { UserApiManager } from './userApiSandbox'
import { MusicService } from './musicService'

process.on('unhandledRejection', cuo_wu => {
  console.warn('[main] unhandledRejection:', cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu))
})

process.on('uncaughtException', cuo_wu => {
  console.error('[main] uncaughtException:', cuo_wu instanceof Error ? cuo_wu.stack || cuo_wu.message : String(cuo_wu))
})

let zhu_chuang_kou: BrowserWindow | null = null
let xi_tong_tuo_pan: Tray | null = null
let zheng_zai_tui_chu = false
let ben_di_cun_chu: JsonStorage | null = null
let yin_pin_dai_li: AudioProxy | null = null
const kuai_jie_jian_zhuang_tai = { playPause: false, next: false, previous: false }
const yin_yuan_guan_li_qi = new UserApiManager()

const jia_zai_ying_yong_tu_biao = () => {
  const hou_xuan_lu_jing_lie_biao = [
    join(__dirname, '../../../../resources/icon.png'),
    join(app.getAppPath(), 'resources/icon.png'),
  ]
  for (const hou_xuan_lu_jing of hou_xuan_lu_jing_lie_biao) {
    if (existsSync(hou_xuan_lu_jing)) {
      try {
        const tu_xiang = nativeImage.createFromBuffer(readFileSync(hou_xuan_lu_jing))
        if (!tu_xiang.isEmpty()) return tu_xiang
      } catch {
        // 尝试下一候选路径
      }
    }
  }
  return nativeImage.createEmpty()
}

const xian_shi_zhu_chuang_kou = (): void => {
  if (!zhu_chuang_kou) return
  if (zhu_chuang_kou.isMinimized()) zhu_chuang_kou.restore()
  zhu_chuang_kou.show()
  zhu_chuang_kou.focus()
}

const chuang_jian_zhu_chuang_kou = (): void => {
  if (zhu_chuang_kou) return xian_shi_zhu_chuang_kou()
  const ying_yong_tu_biao = jia_zai_ying_yong_tu_biao()
  zhu_chuang_kou = new BrowserWindow({
    width: 1240,
    height: 780,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#F5F6F8',
    title: 'MUSIC++',
    ...(ying_yong_tu_biao.isEmpty() ? {} : { icon: ying_yong_tu_biao }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  if (process.env.VITE_DEV_SERVER_URL) void zhu_chuang_kou.loadURL(process.env.VITE_DEV_SERVER_URL)
  else void zhu_chuang_kou.loadFile(join(__dirname, '../../../renderer/index.html'))
  // 拦截页面新窗口，统一交给系统浏览器打开，避免桌面端出现无控制权的空白窗口。
  zhu_chuang_kou.webContents.setWindowOpenHandler(({ url: mu_biao_di_zhi }) => {
    if (/^https?:\/\//i.test(mu_biao_di_zhi)) void shell.openExternal(mu_biao_di_zhi)
    return { action: 'deny' }
  })
  zhu_chuang_kou.on('maximize', () => zhu_chuang_kou?.webContents.send('window:maximized', true))
  zhu_chuang_kou.on('unmaximize', () => zhu_chuang_kou?.webContents.send('window:maximized', false))
  zhu_chuang_kou.on('close', guan_bi_shi_jian => {
    if (!zheng_zai_tui_chu && ben_di_cun_chu?.getSnapshot().setting.minimizeToTray) {
      guan_bi_shi_jian.preventDefault()
      zhu_chuang_kou?.hide()
      return
    }
    if (zheng_zai_tui_chu) ben_di_cun_chu?.flushSync()
    zheng_zai_tui_chu = true
  })
  zhu_chuang_kou.on('closed', () => {
    zhu_chuang_kou = null
  })
}

const chuang_jian_xi_tong_tuo_pan = (): void => {
  const ying_yong_tu_biao = jia_zai_ying_yong_tu_biao()
  const tuo_pan_tu_biao = ying_yong_tu_biao.isEmpty() ? ying_yong_tu_biao : ying_yong_tu_biao.resize({ width: 32, height: 32 })
  xi_tong_tuo_pan = new Tray(tuo_pan_tu_biao)
  xi_tong_tuo_pan.setToolTip('MUSIC++')
  xi_tong_tuo_pan.setContextMenu(
    Menu.buildFromTemplate([
      { label: '显示 / 隐藏', click: () => (zhu_chuang_kou?.isVisible() ? zhu_chuang_kou.hide() : xian_shi_zhu_chuang_kou()) },
      { label: '播放 / 暂停', click: () => zhu_chuang_kou?.webContents.send('playback:command', 'toggle') },
      { label: '上一首', click: () => zhu_chuang_kou?.webContents.send('playback:command', 'previous') },
      { label: '下一首', click: () => zhu_chuang_kou?.webContents.send('playback:command', 'next') },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          zheng_zai_tui_chu = true
          app.quit()
        },
      },
    ]),
  )
  xi_tong_tuo_pan.on('double-click', xian_shi_zhu_chuang_kou)
}

const huo_de_dan_shi_li_suo = app.requestSingleInstanceLock()
if (!huo_de_dan_shi_li_suo) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!zhu_chuang_kou) chuang_jian_zhu_chuang_kou()
    else xian_shi_zhu_chuang_kou()
  })
  app.whenReady().then(async () => {
    ben_di_cun_chu = new JsonStorage()
    const yin_pin_dai_li_shi_li = new AudioProxy(join(app.getPath('userData'), 'cache', 'images'))
    yin_pin_dai_li = yin_pin_dai_li_shi_li
    const zhang_hao_tong_bu = new AccountSync(ben_di_cun_chu)
    const yin_yue_fu_wu = new MusicService(
      ben_di_cun_chu,
      yin_yuan_guan_li_qi,
      yin_pin_dai_li_shi_li,
      join(app.getPath('userData'), 'cache', 'api-cache.json'),
    )
    await yin_pin_dai_li_shi_li.start()
    registerIpc(
      ben_di_cun_chu,
      zhang_hao_tong_bu,
      yin_pin_dai_li_shi_li,
      () => zhu_chuang_kou,
      yin_yuan_guan_li_qi,
      yin_yue_fu_wu,
      () => ({ ...kuai_jie_jian_zhuang_tai }),
    )

    // 启动预热当前主音源和默认排序前两个启用内置音源。
    const dang_qian_zhuang_tai = ben_di_cun_chu.getSnapshot()
    const nei_zhi_kong_zhi = Array.isArray(dang_qian_zhuang_tai.setting.disabledBuiltinApiIds)
      ? dang_qian_zhuang_tai.setting.disabledBuiltinApiIds
      : dang_qian_zhuang_tai.setting.builtinApiEnabled === false
        ? false
        : true
    const quan_bu_yin_yuan = yin_yuan_guan_li_qi.getRuntimeList(dang_qian_zhuang_tai.userApis, nei_zhi_kong_zhi)
    const dang_qian_zhu_yin_yuan = quan_bu_yin_yuan.find(
      yin_yuan => yin_yuan.id === dang_qian_zhuang_tai.selectedApiId && yin_yuan.enabled !== false,
    )
    const yu_re_yin_yuan_lie_biao = [
      ...(dang_qian_zhu_yin_yuan ? [dang_qian_zhu_yin_yuan] : []),
      ...quan_bu_yin_yuan
        .filter(yin_yuan => yin_yuan.builtin && yin_yuan.enabled !== false && yin_yuan.id !== dang_qian_zhu_yin_yuan?.id)
        .slice(0, 2),
    ]
    for (const yin_yuan of yu_re_yin_yuan_lie_biao) void yin_yuan_guan_li_qi.ensureLoaded(yin_yuan).catch(() => undefined)

    chuang_jian_zhu_chuang_kou()
    chuang_jian_xi_tong_tuo_pan()
    void yin_yue_fu_wu.warmup()
    kuai_jie_jian_zhuang_tai.playPause = globalShortcut.register('MediaPlayPause', () =>
      zhu_chuang_kou?.webContents.send('playback:command', 'toggle'),
    )
    kuai_jie_jian_zhuang_tai.next = globalShortcut.register('MediaNextTrack', () =>
      zhu_chuang_kou?.webContents.send('playback:command', 'next'),
    )
    kuai_jie_jian_zhuang_tai.previous = globalShortcut.register('MediaPreviousTrack', () =>
      zhu_chuang_kou?.webContents.send('playback:command', 'previous'),
    )
  })
  app.on('before-quit', () => {
    zheng_zai_tui_chu = true
    globalShortcut.unregisterAll()
    ben_di_cun_chu?.flushSync()
    yin_pin_dai_li?.close()
    xi_tong_tuo_pan?.destroy()
    xi_tong_tuo_pan = null
  })
  app.on('activate', () => {
    if (!zhu_chuang_kou) chuang_jian_zhu_chuang_kou()
    else xian_shi_zhu_chuang_kou()
  })
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
