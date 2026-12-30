import { app, BrowserWindow, globalShortcut, Menu, nativeImage, shell, Tray } from 'electron'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { JsonStorage } from './storage'
import { AccountSync } from './accountSync'
import { AudioProxy } from './audioProxy'
import { AudioDiskCache } from './audioDiskCache'
import { SourceHealthTracker } from './sourceHealth'
import { registerIpc } from './ipc'
import { UserApiManager } from './userApiSandbox'
import { MusicService } from './musicService'
import { DownloadService } from './downloadService'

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
let yin_pin_ci_pan_huan_cun: AudioDiskCache | null = null
let yin_yuan_jian_kang: SourceHealthTracker | null = null
let xia_zai_fu_wu: DownloadService | null = null
const kuai_jie_jian_zhuang_tai = { playPause: false, next: false, previous: false }
const yin_yuan_guan_li_qi = new UserApiManager()

// 品牌升级为 Auralis · 星聆 后，显式锁定默认用户数据目录为旧路径 music-plus-desktop，
// 确保既有歌单、本地曲库、账号同步与设置 100% 无损继承（仍尊重命令行显式传入的 --user-data-dir 隔离参数）。
const you_wai_bu_shu_ju_mu_lu = process.argv.some((can_shu) => can_shu === '--user-data-dir' || can_shu.startsWith('--user-data-dir='))
if (!you_wai_bu_shu_ju_mu_lu) {
  try {
    app.setPath('userData', join(app.getPath('appData'), 'music-plus-desktop'))
  } catch {
    // 忽略极少数非标准运行环境路径设置异常
  }
}

const jia_zai_tu_biao_wen_jian = (wen_jian_ming_lie_biao: string[]) => {
  const hou_xuan_lu_jing_lie_biao = wen_jian_ming_lie_biao.flatMap((wen_jian_ming) => [
    join(__dirname, `../../../../resources/${wen_jian_ming}`),
    join(app.getAppPath(), `resources/${wen_jian_ming}`),
  ])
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

const jia_zai_ying_yong_tu_biao = () => jia_zai_tu_biao_wen_jian(['icon.png'])
const jia_zai_tuo_pan_tu_biao = () => jia_zai_tu_biao_wen_jian(['tray-icon.png', 'icon.png'])

const xian_shi_zhu_chuang_kou = (): void => {
  if (!zhu_chuang_kou) return
  if (zhu_chuang_kou.isMinimized()) zhu_chuang_kou.restore()
  zhu_chuang_kou.show()
  zhu_chuang_kou.focus()
}

const fa_song_dao_chuang_kou = (tong_dao: string, ...can_shu: unknown[]): void => {
  if (zhu_chuang_kou && !zhu_chuang_kou.isDestroyed() && !zhu_chuang_kou.webContents.isDestroyed()) zhu_chuang_kou.webContents.send(tong_dao, ...can_shu)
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
    title: 'Auralis · 星聆',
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
  zhu_chuang_kou.on('maximize', () => fa_song_dao_chuang_kou('window:maximized', true))
  zhu_chuang_kou.on('unmaximize', () => fa_song_dao_chuang_kou('window:maximized', false))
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
  const ying_yong_tu_biao = jia_zai_tuo_pan_tu_biao()
  const tuo_pan_tu_biao = ying_yong_tu_biao.isEmpty() ? ying_yong_tu_biao : ying_yong_tu_biao.resize({ width: 32, height: 32 })
  xi_tong_tuo_pan = new Tray(tuo_pan_tu_biao)
  xi_tong_tuo_pan.setToolTip('Auralis · 星聆')
  xi_tong_tuo_pan.setContextMenu(
    Menu.buildFromTemplate([
      { label: '显示 / 隐藏', click: () => (zhu_chuang_kou?.isVisible() ? zhu_chuang_kou.hide() : xian_shi_zhu_chuang_kou()) },
      { label: '播放 / 暂停', click: () => fa_song_dao_chuang_kou('playback:command', 'toggle') },
      { label: '上一首', click: () => fa_song_dao_chuang_kou('playback:command', 'previous') },
      { label: '下一首', click: () => fa_song_dao_chuang_kou('playback:command', 'next') },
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
    const huan_cun_gen_mu_lu = join(app.getPath('userData'), 'cache')
    yin_pin_ci_pan_huan_cun = new AudioDiskCache(join(huan_cun_gen_mu_lu, 'audio'))
    yin_yuan_jian_kang = new SourceHealthTracker(join(huan_cun_gen_mu_lu, 'source-health.json'))
    const yin_pin_dai_li_shi_li = new AudioProxy(join(huan_cun_gen_mu_lu, 'images'), yin_pin_ci_pan_huan_cun)
    yin_pin_dai_li = yin_pin_dai_li_shi_li
    const zhang_hao_tong_bu = new AccountSync(ben_di_cun_chu)
    const yin_yue_fu_wu = new MusicService(
      ben_di_cun_chu,
      yin_yuan_guan_li_qi,
      yin_pin_dai_li_shi_li,
      join(huan_cun_gen_mu_lu, 'api-cache.json'),
      yin_pin_ci_pan_huan_cun,
      yin_yuan_jian_kang,
    )
    xia_zai_fu_wu = new DownloadService(ben_di_cun_chu, yin_yue_fu_wu, ji_lu_lie_biao => {
      fa_song_dao_chuang_kou('downloads:progress', ji_lu_lie_biao)
    })
    await yin_pin_dai_li_shi_li.start()
    registerIpc(
      ben_di_cun_chu,
      zhang_hao_tong_bu,
      yin_pin_dai_li_shi_li,
      () => zhu_chuang_kou,
      yin_yuan_guan_li_qi,
      yin_yue_fu_wu,
      () => ({ ...kuai_jie_jian_zhuang_tai }),
      xia_zai_fu_wu,
    )

    // 启动按健康与延迟排序预热当前主音源及最快 3 个启用内置音源，消除首次点击冷启动初始化等待。
    const dang_qian_zhuang_tai = ben_di_cun_chu.getSnapshot()
    const nei_zhi_kong_zhi = Array.isArray(dang_qian_zhuang_tai.setting.disabledBuiltinApiIds)
      ? dang_qian_zhuang_tai.setting.disabledBuiltinApiIds
      : dang_qian_zhuang_tai.setting.builtinApiEnabled === false
        ? false
        : true
    const quan_bu_yin_yuan = yin_yuan_guan_li_qi.getRuntimeList(dang_qian_zhuang_tai.userApis, nei_zhi_kong_zhi)
      .filter(yin_yuan => yin_yuan.enabled !== false)
    const pai_xu_yu_re = yin_yuan_jian_kang.rankApis(quan_bu_yin_yuan, 'wy', dang_qian_zhuang_tai.selectedApiId)
    for (const yin_yuan of pai_xu_yu_re.slice(0, 4)) void yin_yuan_guan_li_qi.ensureLoaded(yin_yuan).catch(() => undefined)

    chuang_jian_zhu_chuang_kou()
    chuang_jian_xi_tong_tuo_pan()
    void yin_yue_fu_wu.warmup()
    kuai_jie_jian_zhuang_tai.playPause = globalShortcut.register('MediaPlayPause', () =>
      fa_song_dao_chuang_kou('playback:command', 'toggle'),
    )
    kuai_jie_jian_zhuang_tai.next = globalShortcut.register('MediaNextTrack', () =>
      fa_song_dao_chuang_kou('playback:command', 'next'),
    )
    kuai_jie_jian_zhuang_tai.previous = globalShortcut.register('MediaPreviousTrack', () =>
      fa_song_dao_chuang_kou('playback:command', 'previous'),
    )
  })
  app.on('before-quit', () => {
    zheng_zai_tui_chu = true
    xia_zai_fu_wu?.abortAllSync()
    globalShortcut.unregisterAll()
    ben_di_cun_chu?.flushSync()
    yin_yuan_jian_kang?.flushSync()
    yin_pin_ci_pan_huan_cun?.flushSync()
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
