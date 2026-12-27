import '@/utils/errorHandle'
import { init as initLog } from '@/utils/log'
import { bootLog, getBootLog } from '@/utils/bootLog'
import '@/config/globalData'
import { getFontSize } from '@/utils/data'
import { exitApp } from './utils/nativeModules/utils'
import { windowSizeTools } from './utils/windowSizeTools'
import { listenLaunchEvent } from './navigation/regLaunchedEvent'
import { tipDialog } from './utils/tools'
import { recoverPendingStorageRestore } from '@/plugins/storage'

console.log('starting app...')
listenLaunchEvent()

void recoverPendingStorageRestore().then(async() => Promise.all([getFontSize(), windowSizeTools.init()])).then(async([zi_ti_da_xiao]) => {
  global.lx.fontSize = zi_ti_da_xiao
  bootLog('Font size setting loaded.')

  let shi_fou_yi_chu_shi_hua = false
  let chu_li_yi_tui_ru_bian_liang_home_ye_mian: () => void | Promise<void>

  const chang_shi_huo_qu_bian_liang_boot_ri_zhi = () => {
    try {
      return getBootLog()
    } catch (cuo_wu_4) {
      return 'Get boot log failed.'
    }
  }

  const chu_li_chu_shi_hua = async() => {
    if (shi_fou_yi_chu_shi_hua) return
    void initLog()
    const { default: chu_shi_hua } = await import('@/core/init')
    try {
      chu_li_yi_tui_ru_bian_liang_home_ye_mian = await chu_shi_hua()
    } catch (cuo_wu_3: any) {
      void tipDialog({
        title: '初始化失败 (Init Failed)',
        message: `Boot Log:\n${chang_shi_huo_qu_bian_liang_boot_ri_zhi()}\n\n${(cuo_wu_3.stack ?? cuo_wu_3.message) as string}`,
        btnText: 'Exit',
        bgClose: false,
      }).then(() => {
        exitApp()
      })
      return
    }
    shi_fou_yi_chu_shi_hua ||= true
  }
  const { init: chu_shi_hua_bian_liang_navigation, navigations: bian_liang_navigations } = await import('@/navigation')

  chu_shi_hua_bian_liang_navigation(async() => {
    await chu_li_chu_shi_hua()
    if (!shi_fou_yi_chu_shi_hua) return
    // import('@/utils/nativeModules/cryptoTest')

    await bian_liang_navigations.pushHomeScreen().then(() => {
      void chu_li_yi_tui_ru_bian_liang_home_ye_mian()
    }).catch((cuo_wu_2: any) => {
      void tipDialog({
        title: 'Error',
        message: cuo_wu_2.message,
        btnText: 'Exit',
        bgClose: false,
      }).then(() => {
        exitApp()
      })
    })
  })
}).catch((cuo_wu) => {
  void tipDialog({
    title: '初始化失败 (Init Failed)',
    message: `Boot Log:\n\n${(cuo_wu.stack ?? cuo_wu.message) as string}`,
    btnText: 'Exit',
    bgClose: false,
  }).then(() => {
    exitApp()
  })
})
