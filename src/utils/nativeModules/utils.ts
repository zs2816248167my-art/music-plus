import { AppState, NativeEventEmitter, NativeModules } from 'react-native'

const { UtilsModule } = NativeModules

export const exitApp = UtilsModule.exitApp

export const getSupportedAbis = UtilsModule.getSupportedAbis

export const getInstalledApkAbi = UtilsModule.getInstalledApkAbi as () => Promise<string>
export const canInstallPackages = UtilsModule.canInstallPackages as () => Promise<boolean>

export const requestPackageInstallPermission = async() => new Promise<boolean>((resolve) => {
  const bian_liang_subscription_3 = AppState.addEventListener('change', zhuang_tai_3 => {
    if (zhuang_tai_3 != 'active') return
    bian_liang_subscription_3.remove()
    void canInstallPackages().then(resolve).catch(() => { resolve(false) })
  })
  UtilsModule.openPackageInstallPermission().then((yi_da_kai: boolean) => {
    if (yi_da_kai) return
    bian_liang_subscription_3.remove()
    resolve(false)
  }).catch(() => {
    bian_liang_subscription_3.remove()
    resolve(false)
  })
})

export const installApk = (wen_jian_lu_jing_2: string, wen_jian_bian_liang_provider_bian: string) => UtilsModule.installApk(wen_jian_lu_jing_2, wen_jian_bian_liang_provider_bian)


export const screenkeepAwake = () => {
  if (global.lx.isScreenKeepAwake) return
  global.lx.isScreenKeepAwake = true
  UtilsModule.screenkeepAwake()
}
export const screenUnkeepAwake = () => {
  // console.log('screenUnkeepAwake')
  if (!global.lx.isScreenKeepAwake) return
  global.lx.isScreenKeepAwake = false
  UtilsModule.screenUnkeepAwake()
}

export const getWIFIIPV4Address = UtilsModule.getWIFIIPV4Address as () => Promise<string>

export const getDeviceName = async(): Promise<string> => {
  return UtilsModule.getDeviceName().then((she_bei_ming_cheng: string) => she_bei_ming_cheng || 'Unknown')
}

export const isNotificationsEnabled = UtilsModule.isNotificationsEnabled as () => Promise<boolean>

export const requestNotificationPermission = async() => new Promise<boolean>((resolve) => {
  let bian_liang_subscription_2 = AppState.addEventListener('change', (zhuang_tai_2) => {
    if (zhuang_tai_2 != 'active') return
    bian_liang_subscription_2.remove()
    setTimeout(() => {
      void isNotificationsEnabled().then(resolve)
    }, 1000)
  })
  UtilsModule.openNotificationPermissionActivity().then((jie_guo_2: boolean) => {
    if (jie_guo_2) return
    bian_liang_subscription_2.remove()
    resolve(false)
  })
})

export const shareText = async(fen_xiang_biao_ti: string, biao_ti_2: string, wen_ben: string): Promise<void> => {
  UtilsModule.shareText(fen_xiang_biao_ti, biao_ti_2, wen_ben)
}

export const shareFile = async(wen_jian_lu_jing: string, bian_liang_mime_lei_xing: string, biao_ti: string): Promise<void> => {
  await UtilsModule.shareFile(wen_jian_lu_jing, bian_liang_mime_lei_xing, biao_ti)
}

export const getSystemLocales = async(): Promise<string> => {
  return UtilsModule.getSystemLocales()
}

export const onScreenStateChange = (chu_li_qi_2: (state: 'ON' | 'OFF') => void): () => void => {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const shi_jian_bian_liang_emitter_2 = new NativeEventEmitter(UtilsModule)
  const shi_jian_ting_qi_2 = shi_jian_bian_liang_emitter_2.addListener('screen-state', shi_jian_2 => {
    chu_li_qi_2(shi_jian_2.state as 'ON' | 'OFF')
  })

  return () => {
    shi_jian_ting_qi_2.remove()
  }
}

export const getWindowSize = async(): Promise<{ width: number, height: number }> => {
  return UtilsModule.getWindowSize()
}

export const onWindowSizeChange = (chu_li_qi: (size: { width: number, height: number }) => void): () => void => {
  UtilsModule.listenWindowSizeChanged()
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const shi_jian_bian_liang_emitter = new NativeEventEmitter(UtilsModule)
  const shi_jian_ting_qi = shi_jian_bian_liang_emitter.addListener('screen-size-changed', shi_jian => {
    chu_li_qi(shi_jian as { width: number, height: number })
  })

  return () => {
    shi_jian_ting_qi.remove()
  }
}

export const isIgnoringBatteryOptimization = async(): Promise<boolean> => {
  return UtilsModule.isIgnoringBatteryOptimization()
}

export const requestIgnoreBatteryOptimization = async() => new Promise<boolean>((resolve) => {
  let bian_liang_subscription = AppState.addEventListener('change', (zhuang_tai) => {
    if (zhuang_tai != 'active') return
    bian_liang_subscription.remove()
    setTimeout(() => {
      void isIgnoringBatteryOptimization().then(resolve)
    }, 1000)
  })
  UtilsModule.requestIgnoreBatteryOptimization().then((jie_guo: boolean) => {
    if (jie_guo) return
    bian_liang_subscription.remove()
    resolve(false)
  })
})
