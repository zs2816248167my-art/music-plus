import { Platform, ToastAndroid, BackHandler, Linking, Dimensions, Alert, Appearance, PermissionsAndroid, AppState, StyleSheet, type ScaledSize } from 'react-native'
// import ExtraDimensions from 'react-native-extra-dimensions-android'
import Clipboard from '@react-native-clipboard/clipboard'
import { storageDataPrefix } from '@/config/constant'
import { gzipFile, readFile, temporaryDirectoryPath, unGzipFile, unlink, writeFile } from '@/utils/fs'
import { getSystemLocales, isIgnoringBatteryOptimization, isNotificationsEnabled, requestNotificationPermission, requestIgnoreBatteryOptimization, shareText } from '@/utils/nativeModules/utils'
import musicSdk from '@/utils/musicSdk'
import { getData, removeData, saveData } from '@/plugins/storage'
import BackgroundTimer from 'react-native-background-timer'
import { scaleSizeH, scaleSizeW, setSpText } from './pixelRatio'
import { toOldMusicInfo } from './index'
import { stringMd5 } from 'react-native-quick-md5'
import { windowSizeTools } from '@/utils/windowSizeTools'


// https://stackoverflow.com/a/47349998
export const getDeviceLanguage = async() => {
  // let deviceLanguage = Platform.OS === 'ios'
  //   ? NativeModules.SettingsManager.settings.AppleLocale ||
  //     NativeModules.SettingsManager.settings.AppleLanguages[0] // iOS 13
  //   : await getSystemLocales()
  // deviceLanguage = typeof deviceLanguage === 'string' ? deviceLanguage.substring(0, 5).toLocaleLowerCase() : ''
  return getSystemLocales()
}


export const isAndroid = Platform.OS === 'android'
// @ts-expect-error
export const osVer = Platform.constants.Release as string

export const isActive = () => AppState.currentState == 'active'

export const TEMP_FILE_PATH = temporaryDirectoryPath + '/tempFile'

// fix https://github.com/facebook/react-native/issues/4934
// export const getWindowSise = (windowDimensions?: ReturnType<(typeof Dimensions)['get']>) => {
//   return windowSizeTools.getSize()
//   // windowDimensions ??= Dimensions.get('window')
//   // if (Platform.OS === 'ios') return windowDimensions
//   // return windowDimensions
//   // const windowSize = {
//   //   width: ExtraDimensions.getRealWindowWidth(),
//   //   height: ExtraDimensions.getRealWindowHeight(),
//   // }
//   // if (
//   //   (windowDimensions.height > windowDimensions.width && windowSize.height < windowSize.width) ||
//   //   (windowDimensions.width > windowDimensions.height && windowSize.width < windowSize.height)
//   // ) {
//   //   windowSize.height = windowSize.width
//   // }
//   // windowSize.width = windowDimensions.width

//   // if (ExtraDimensions.isSoftMenuBarEnabled()) {
//   //   windowSize.height -= ExtraDimensions.getSoftMenuBarHeight()
//   // }
//   // return windowSize
// }

export const checkStoragePermissions = async() => PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE)

export const requestStoragePermission = async() => {
  const shi_fou_bian_liang_granted = await checkStoragePermissions()
  if (shi_fou_bian_liang_granted) return shi_fou_bian_liang_granted

  try {
    const bian_liang_granted = await PermissionsAndroid.requestMultiple(
      [
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      ],
      // {
      //   title: '存储读写权限申请',
      //   message:
      //   buttonNeutral: '一会再问我',
      //   buttonNegative: '取消',
      //   buttonPositive: '确定',
      // },
    )
    // console.log(granted)
    // console.log(Object.values(granted).every(r => r === PermissionsAndroid.RESULTS.GRANTED))
    // console.log(PermissionsAndroid.RESULTS)
    const bian_liang_granteds = Object.values(bian_liang_granted)
    return bian_liang_granteds.every(jie_guo_3 => jie_guo_3 === PermissionsAndroid.RESULTS.GRANTED)
      ? true
      : bian_liang_granteds.includes(PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN)
        ? null
        : false
    // if (granted === PermissionsAndroid.RESULTS.GRANTED) {
    //   console.log('You can use the storage')
    // } else {
    //   console.log('Storage permission denied')
    // }
  } catch (cuo_wu_2: any) {
    // console.warn(err)
    return false
  }
}


/**
 * 显示toast
 * @param xiao_xi_4 消息
 * @param shi_chang 时长
 * @param wei_zhi 位置
 */
export const toast = (xiao_xi_4: string, shi_chang: 'long' | 'short' = 'short', wei_zhi: 'top' | 'center' | 'bottom' = 'bottom') => {
  let nei_bu_shi_chang
  switch (shi_chang) {
    case 'long':
      nei_bu_shi_chang = ToastAndroid.LONG
      break
    case 'short':
    default:
      nei_bu_shi_chang = ToastAndroid.SHORT
      break
  }
  let nei_bu_wei_zhi
  let pian_yi: number
  switch (wei_zhi) {
    case 'top':
      nei_bu_wei_zhi = ToastAndroid.TOP
      pian_yi = 120
      break
    case 'center':
      nei_bu_wei_zhi = ToastAndroid.CENTER
      pian_yi = 0
      break
    case 'bottom':
    default:
      nei_bu_wei_zhi = ToastAndroid.BOTTOM
      pian_yi = 120
      break
  }
  ToastAndroid.showWithGravityAndOffset(xiao_xi_4, nei_bu_shi_chang, nei_bu_wei_zhi, 0, pian_yi)
}

export const openUrl = async(di_zhi: string): Promise<void> => Linking.canOpenURL(di_zhi).then(async() => Linking.openURL(di_zhi))

export const assertApiSupport = (lai_yuan: LX.Source): boolean => {
  return lai_yuan == 'local' || global.lx.qualityList[lai_yuan] != null
}

// const handleRemoveDataMultiple = async keys => {
//   await removeDataMultiple(keys.splice(0, 500))
//   if (keys.length) return handleRemoveDataMultiple(keys)
// }

export const exitApp = () => {
  BackHandler.exitApp()
}

export const handleSaveFile = async(lu_jing_2: string, shu_ju_2: any) => {
  // if (!path.endsWith('.json')) path += '.json'
  // const buffer = gzip(data)
  const lin_shi_wen_jian_lu_jing_2 = `${temporaryDirectoryPath}/tempFile.json`
  await writeFile(lin_shi_wen_jian_lu_jing_2, JSON.stringify(shu_ju_2))
  await gzipFile(lin_shi_wen_jian_lu_jing_2, lu_jing_2)
  await unlink(lin_shi_wen_jian_lu_jing_2)
}
export const handleReadFile = async<T = unknown>(lu_jing: string): Promise<T> => {
  let shi_fou_shu_ju_chuan = lu_jing.endsWith('.json')
  let shu_ju
  if (shi_fou_shu_ju_chuan) {
    shu_ju = await readFile(lu_jing)
  } else {
    const lin_shi_wen_jian_lu_jing = `${temporaryDirectoryPath}/tempFile.json`
    await unGzipFile(lu_jing, lin_shi_wen_jian_lu_jing)
    shu_ju = await readFile(lin_shi_wen_jian_lu_jing)
    await unlink(lin_shi_wen_jian_lu_jing)
  }
  shu_ju = JSON.parse(shu_ju)

  // 修复PC v1.14.0出现的导出数据被序列化两次的问题
  if (typeof shu_ju != 'object') {
    try {
      shu_ju = JSON.parse(shu_ju as string)
    } catch (cuo_wu) {
      return shu_ju
    }
  }

  return shu_ju
}

export const confirmDialog = async({
  title: biao_ti_2 = '',
  message: xiao_xi_3 = '',
  cancelButtonText: qu_xiao_an_niu_wen_ben = global.i18n.t('dialog_cancel'),
  confirmButtonText: que_ren_an_niu_wen_ben = global.i18n.t('dialog_confirm'),
  bgClose: bei_jing_guan_bi_2 = true,
}) => {
  return new Promise<boolean>(resolve => {
    Alert.alert(biao_ti_2, xiao_xi_3, [
      {
        text: qu_xiao_an_niu_wen_ben,
        onPress() {
          resolve(false)
        },
      },
      {
        text: que_ren_an_niu_wen_ben,
        onPress() {
          resolve(true)
        },
      },
    ], {
      cancelable: bei_jing_guan_bi_2,
      onDismiss() {
        resolve(false)
      },
    })
  })
}

export const tipDialog = async({
  title: biao_ti = '',
  message: xiao_xi_2 = '',
  btnText: an_niu_wen_ben = global.i18n.t('dialog_confirm'),
  bgClose: bei_jing_guan_bi = true,
}) => {
  return new Promise<void>(resolve => {
    Alert.alert(biao_ti, xiao_xi_2, [
      {
        text: an_niu_wen_ben,
        onPress() {
          resolve()
        },
      },
    ], {
      cancelable: bei_jing_guan_bi,
      onDismiss() {
        resolve()
      },
    })
  })
}

export const clipboardWriteText = (zi_fu_chuan: string) => {
  Clipboard.setString(zi_fu_chuan)
}


export const checkNotificationPermission = async() => {
  const shi_fou_yin_cang_2 = await getData(storageDataPrefix.notificationTipEnable)
  if (shi_fou_yin_cang_2 != null) return
  const yi_qi_yong_2 = await isNotificationsEnabled()
  if (yi_qi_yong_2) return
  return new Promise<void>((resolve) => {
    Alert.alert(
      global.i18n.t('notifications_check_title'),
      global.i18n.t('notifications_check_tip'),
      [
        {
          text: global.i18n.t('never_show'),
          onPress: () => {
            void saveData(storageDataPrefix.notificationTipEnable, '1')
            toast(global.i18n.t('disagree_tip'))
            resolve()
          },
        },
        {
          text: global.i18n.t('disagree'),
          onPress: () => {
            toast(global.i18n.t('disagree_tip'))
            resolve()
          },
        },
        {
          text: global.i18n.t('agree_go'),
          onPress: () => {
            requestAnimationFrame(() => {
              void requestNotificationPermission().then((jie_guo_2) => {
                if (!jie_guo_2) toast(global.i18n.t('disagree_tip'))
                resolve()
              })
            })
          },
        },
      ],
    )
  })
}


export const checkIgnoringBatteryOptimization = async() => {
  const shi_fou_yin_cang = await getData(storageDataPrefix.ignoringBatteryOptimizationTipEnable)
  if (shi_fou_yin_cang != null) return
  const yi_qi_yong = await isIgnoringBatteryOptimization()
  if (yi_qi_yong) return
  return new Promise<void>((resolve) => {
    Alert.alert(
      global.i18n.t('ignoring_battery_optimization_check_title'),
      global.i18n.t('ignoring_battery_optimization_check_tip'),
      [
        {
          text: global.i18n.t('never_show'),
          onPress: () => {
            void saveData(storageDataPrefix.ignoringBatteryOptimizationTipEnable, '1')
            toast(global.i18n.t('disagree_tip'))
            resolve()
          },
        },
        {
          text: global.i18n.t('disagree'),
          onPress: () => {
            toast(global.i18n.t('disagree_tip'))
            resolve()
          },
        },
        {
          text: global.i18n.t('agree_to'),
          onPress: () => {
            requestAnimationFrame(() => {
              void requestIgnoreBatteryOptimization().then((jie_guo) => {
                if (!jie_guo) toast(global.i18n.t('disagree_tip'))
                resolve()
              })
            })
          },
        },
      ],
    )
  })
}
export const resetNotificationPermissionCheck = async() => {
  return removeData(storageDataPrefix.notificationTipEnable)
}
export const resetIgnoringBatteryOptimizationCheck = async() => {
  return removeData(storageDataPrefix.ignoringBatteryOptimizationTipEnable)
}

export const formatMusicName = (ge_shi_hua: string, ming_cheng_2: string, ge_shou_2: string) => {
  return ge_shi_hua.replace('歌手', ge_shou_2).replace('歌名', ming_cheng_2)
}

export const shareMusic = (fen_xiang_lei_xing: LX.ShareType, xia_zai_wen_jian_ming_cheng: LX.AppSetting['download.fileName'], yin_yue_xin_xi: LX.Music.MusicInfo) => {
  const ming_cheng = yin_yue_xin_xi.name
  const ge_shou = yin_yue_xin_xi.singer
  const xiang_qing_di_zhi = yin_yue_xin_xi.source == 'local' ? '' : musicSdk[yin_yue_xin_xi.source]?.getMusicDetailPageUrl(toOldMusicInfo(yin_yue_xin_xi)) ?? ''
  const yin_yue_biao_ti = formatMusicName(xia_zai_wen_jian_ming_cheng, ming_cheng, ge_shou)
  switch (fen_xiang_lei_xing) {
    case 'system':
      void shareText(global.i18n.t('share_card_title_music', { name: ming_cheng }), global.i18n.t('share_title_music'), `${yin_yue_biao_ti.replace(/\s/g, '')}${xiang_qing_di_zhi ? '\n' + xiang_qing_di_zhi : ''}`)
      break
    case 'clipboard':
      clipboardWriteText(`${yin_yue_biao_ti}${xiang_qing_di_zhi ? '\n' + xiang_qing_di_zhi : ''}`)
      toast(global.i18n.t('copy_name_tip'))
      break
  }
}

export const onDimensionChange = (chu_li_qi: (info: { window: ScaledSize, screen: ScaledSize }) => void) => {
  return Dimensions.addEventListener('change', chu_li_qi)
}


export const getAppearance = () => {
  return Appearance.getColorScheme() ?? 'light'
}

export const onAppearanceChange = (hui_diao: (colorScheme: Parameters<Parameters<typeof Appearance['addChangeListener']>[0]>[0]['colorScheme']) => void) => {
  return Appearance.addChangeListener(({ colorScheme: yan_se_bian_liang_scheme }) => {
    hui_diao(yan_se_bian_liang_scheme)
  })
}

let shi_fou_bian_liang_supported_zi_dong_zhu_ti: boolean | null = null
export const getIsSupportedAutoTheme = () => {
  if (shi_fou_bian_liang_supported_zi_dong_zhu_ti == null) {
    const bian_liang_os_ban_ben_shu_zi = parseInt(osVer)
    shi_fou_bian_liang_supported_zi_dong_zhu_ti = isAndroid
      ? bian_liang_os_ban_ben_shu_zi >= 5
      : bian_liang_os_ban_ben_shu_zi >= 13
  }
  return shi_fou_bian_liang_supported_zi_dong_zhu_ti
}


export const showImportTip = (lei_xing_2: string) => {
  let xiao_xi
  switch (lei_xing_2) {
    case 'defautlList':
    case 'playList':
    case 'playList_v2':
      xiao_xi = global.i18n.t('list_import_tip__playlist')
      break
    case 'setting':
    case 'setting_v2':
      xiao_xi = global.i18n.t('list_import_tip__setting')
      break
    case 'allData':
    case 'allData_v2':
      xiao_xi = global.i18n.t('list_import_tip__alldata')
      break
    case 'playListPart':
    case 'playListPart_v2':
      xiao_xi = global.i18n.t('list_import_tip__playlist_part')
      break

    default:
      xiao_xi = global.i18n.t('list_import_tip__unknown')
      break
  }
  void tipDialog({
    title: global.i18n.t('list_import_tip__failed'),
    message: xiao_xi,
    btnText: global.i18n.t('ok'),
  })
}


/**
 * 生成节流函数
 * @param han_shu_2 回调
 * @param yan_chi_2 延迟
 * @returns
 */
export function throttleBackgroundTimer<Args extends any[]>(han_shu_2: (...args: Args) => void | Promise<void>, yan_chi_2 = 100) {
  let ding_shi_qi_2: number | null = null
  let nei_bu_can_shu_zu_2: Args
  return (...can_shu_zu_2: Args) => {
    nei_bu_can_shu_zu_2 = can_shu_zu_2
    if (ding_shi_qi_2) return
    ding_shi_qi_2 = BackgroundTimer.setTimeout(() => {
      ding_shi_qi_2 = null
      void han_shu_2(...nei_bu_can_shu_zu_2)
    }, yan_chi_2)
  }
}

/**
 * 生成防抖函数
 * @param han_shu 回调
 * @param yan_chi 延迟
 * @returns
 */
export function debounceBackgroundTimer<Args extends any[]>(han_shu: (...args: Args) => void | Promise<void>, yan_chi = 100) {
  let ding_shi_qi: number | null = null
  let nei_bu_can_shu_zu: Args
  return (...can_shu_zu: Args) => {
    nei_bu_can_shu_zu = can_shu_zu
    if (ding_shi_qi) BackgroundTimer.clearTimeout(ding_shi_qi)
    ding_shi_qi = BackgroundTimer.setTimeout(() => {
      ding_shi_qi = null
      void han_shu(...nei_bu_can_shu_zu)
    }, yan_chi)
  }
}

// eslint-disable-next-line @typescript-eslint/ban-types
type Styles = StyleSheet.NamedStyles<Record<string, {}>>
type Style = Styles[keyof Styles]
const bian_liang_trasforme_shu_xing: Array<keyof Style> = [
  // @ts-expect-error
  'fontSize',
  // @ts-expect-error
  'lineHeight',
  // 'margin',
  // 'marginLeft',
  // 'marginRight',
  // 'marginTop',
  // 'marginBottom',
  // 'padding',
  // 'paddingLeft',
  // 'paddingRight',
  // 'paddingTop',
  // 'paddingBottom',
  'left',
  'right',
  'top',
  'bottom',
]
export const trasformeStyle = <T extends Style>(yang_shi_2: T): T => {
  const xin_feng_ge_2: T = { ...yang_shi_2 }

  for (const [can_shu, shu_zhi] of Object.entries(xin_feng_ge_2) as Array<[keyof Style, Style[keyof Style]]>) {
    if (typeof shu_zhi != 'number') continue
    switch (can_shu) {
      case 'height':
      case 'minHeight':
      case 'marginTop':
      case 'marginBottom':
      case 'paddingTop':
      case 'paddingBottom':
      case 'paddingVertical':
        xin_feng_ge_2[can_shu] = scaleSizeH(shu_zhi)
        break
      case 'width':
      case 'minWidth':
      case 'marginLeft':
      case 'marginRight':
      case 'paddingLeft':
      case 'paddingRight':
      case 'paddingHorizontal':
      case 'gap':
        xin_feng_ge_2[can_shu] = scaleSizeW(shu_zhi)
        break
      case 'padding':
        xin_feng_ge_2.paddingRight = xin_feng_ge_2.paddingLeft = scaleSizeW(shu_zhi)
        xin_feng_ge_2.paddingBottom = xin_feng_ge_2.paddingTop = scaleSizeH(shu_zhi)
        break
      case 'margin':
        xin_feng_ge_2.marginRight = xin_feng_ge_2.marginLeft = scaleSizeW(shu_zhi)
        xin_feng_ge_2.marginBottom = xin_feng_ge_2.marginTop = scaleSizeH(shu_zhi)
        break
      default:
        // @ts-expect-error
        if (bian_liang_trasforme_shu_xing.includes(can_shu)) xin_feng_ge_2[can_shu] = setSpText(shu_zhi)
        break
    }
  }
  return xin_feng_ge_2
}

export const createStyle = <T extends StyleSheet.NamedStyles<T>>(yang_shi: T | StyleSheet.NamedStyles<T>): T => {
  const xin_feng_ge: Record<string, Style> = { ...yang_shi }
  for (const [shu_liang, wen_ben] of Object.entries(xin_feng_ge)) {
    xin_feng_ge[shu_liang] = trasformeStyle(wen_ben)
  }
  // @ts-expect-error
  return StyleSheet.create(xin_feng_ge as StyleSheet.NamedStyles<T>)
}

export const isHorizontalMode = (kuan_du: number, gao_du: number): boolean => {
  return kuan_du / gao_du > 1.2
}


export interface RowInfo {
  rowNum: number | undefined
  rowWidth: `${number}%`
}

export type RowInfoType = 'full' | 'medium'

export const getRowInfo = (lei_xing: RowInfoType = 'full'): RowInfo => {
  const bian_liang_win = windowSizeTools.getSize()
  let shi_fou_duo_xiang_hang = isHorizontalMode(bian_liang_win.width, bian_liang_win.height)
  if (lei_xing == 'medium' && bian_liang_win.width / bian_liang_win.height < 1.8) shi_fou_duo_xiang_hang = false
  // console.log('getRowInfo')
  return {
    rowNum: shi_fou_duo_xiang_hang ? 2 : undefined,
    rowWidth: shi_fou_duo_xiang_hang ? '50%' : '100%',
  }
}

export const toMD5 = stringMd5


export const remoteLyricTip = async() => {
  const shi_fou_du_qu = await getData<boolean>(storageDataPrefix.remoteLyricTip)
  if (shi_fou_du_qu) return

  return tipDialog({
    title: '有点温馨的提示',
    message: '若你将本功能用于汽车，请记住这个：\n道路千万条，安全第一条！\n道路千万条，安全第一条！！\n道路千万条，安全第一条！！！',
    btnText: '我知道了 (Close)',
    bgClose: true,
  }).then(() => {
    void saveData(storageDataPrefix.remoteLyricTip, true)
  })
}
