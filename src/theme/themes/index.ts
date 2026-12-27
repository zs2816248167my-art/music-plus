/* eslint-disable @typescript-eslint/no-var-requires */
import { getUserTheme, saveUserTheme } from '@/utils/data'
import themes from '@/theme/themes/themes'
import settingState from '@/store/setting/state'
import { isUrl } from '@/utils'
import { privateStorageDirectoryPath } from '@/utils/fs'
import { type ImageSourcePropType } from 'react-native'
import { VINYL_COLORS } from '@/theme/design'

export const BG_IMAGES = {
  'china_ink.jpg': require('./images/china_ink.jpg') as ImageSourcePropType,
  'jqbg.jpg': require('./images/jqbg.jpg') as ImageSourcePropType,
  'landingMoon.png': require('./images/landingMoon2.png') as ImageSourcePropType,
  'myzcbg.jpg': require('./images/myzcbg.jpg') as ImageSourcePropType,
  'xnkl.png': require('./images/xnkl.png') as ImageSourcePropType,
} as const


let yong_hu_zhu_ti_zu: LX.Theme[]
export const getAllThemes = async() => {
  // eslint-disable-next-line require-atomic-updates
  yong_hu_zhu_ti_zu ??= await getUserTheme()
  return {
    themes,
    userThemes: [],
    dataPath: privateStorageDirectoryPath + '/theme_images',
  }
}

export const saveTheme = async(zhu_ti_3: LX.Theme) => {
  const mu_biao_zhu_ti = yong_hu_zhu_ti_zu.find(fan_yi_2 => fan_yi_2.id === zhu_ti_3.id)
  if (mu_biao_zhu_ti) Object.assign(mu_biao_zhu_ti, zhu_ti_3)
  else yong_hu_zhu_ti_zu.push(zhu_ti_3)
  await saveUserTheme(yong_hu_zhu_ti_zu)
}

export const removeTheme = async(biao_shi: string) => {
  const suo_yin = yong_hu_zhu_ti_zu.findIndex(fan_yi => fan_yi.id === biao_shi)
  if (suo_yin < 0) return
  yong_hu_zhu_ti_zu.splice(suo_yin, 1)
  await saveUserTheme(yong_hu_zhu_ti_zu)
}

export type LocalTheme = typeof themes[number]
type ColorsKey = keyof LX.Theme['config']['themeColors']
type ExtInfoKey = keyof LX.Theme['config']['extInfo']
const bian_liang_var_yan_se_zheng_ze = /^var\((.+)\)$/
export const buildActiveThemeColors = (zhu_ti_2: LX.Theme): LX.ActiveTheme => {
  let bei_jing_tu_pian: ImageSourcePropType | undefined
  if (zhu_ti_2.isCustom) {
    if (zhu_ti_2.config.extInfo['bg-image']) {
      zhu_ti_2.config.extInfo['bg-image'] =
        isUrl(zhu_ti_2.config.extInfo['bg-image'])
          ? zhu_ti_2.config.extInfo['bg-image']
          : `${privateStorageDirectoryPath}/theme_images/${zhu_ti_2.config.extInfo['bg-image']}`
    }
  } else {
    const kuo_zhan_ming_xin_xi = (zhu_ti_2 as LocalTheme).config.extInfo
    if (kuo_zhan_ming_xin_xi['bg-image']) {
      if (!zhu_ti_2.isDark || !settingState.setting['theme.hideBgDark']) bei_jing_tu_pian = BG_IMAGES[kuo_zhan_ming_xin_xi['bg-image']]
    }
  }

  zhu_ti_2.config.extInfo = { ...zhu_ti_2.config.extInfo }

  for (const [jian_ming, shu_zhi] of Object.entries(zhu_ti_2.config.extInfo) as Array<[ExtInfoKey, LX.Theme['config']['extInfo'][ExtInfoKey]]>) {
    if (!shu_zhi.startsWith('var(')) continue
    zhu_ti_2.config.extInfo[jian_ming] = zhu_ti_2.config.themeColors[shu_zhi.replace(bian_liang_var_yan_se_zheng_ze, '$1') as ColorsKey]
  }

  const ji_huo_zhu_ti = {
    id: zhu_ti_2.id,
    name: zhu_ti_2.name,
    isDark: zhu_ti_2.isDark,
    ...zhu_ti_2.config.themeColors,
    ...zhu_ti_2.config.extInfo,
    'c-font': zhu_ti_2.config.themeColors['c-850'],
    'c-font-label': zhu_ti_2.config.themeColors['c-450'],
    'c-primary-font': zhu_ti_2.config.themeColors['c-primary'],
    'c-primary-font-hover': zhu_ti_2.config.themeColors['c-primary-alpha-300'],
    'c-primary-font-active': zhu_ti_2.config.themeColors['c-primary-dark-100-alpha-200'],
    'c-primary-background': zhu_ti_2.config.themeColors['c-primary-light-400-alpha-700'],
    'c-primary-background-hover': zhu_ti_2.config.themeColors['c-primary-light-300-alpha-800'],
    'c-primary-background-active': zhu_ti_2.config.themeColors['c-primary-light-100-alpha-800'],
    'c-primary-input-background': zhu_ti_2.config.themeColors['c-primary-light-400-alpha-700'],
    'c-button-font': zhu_ti_2.config.themeColors['c-primary-alpha-100'],
    'c-button-font-selected': zhu_ti_2.config.themeColors['c-primary-dark-100-alpha-100'],
    'c-button-background': zhu_ti_2.config.themeColors['c-primary-light-400-alpha-700'],
    'c-button-background-selected': zhu_ti_2.config.themeColors['c-primary-alpha-600'],
    'c-button-background-hover': zhu_ti_2.config.themeColors['c-primary-light-300-alpha-600'],
    'c-button-background-active': zhu_ti_2.config.themeColors['c-primary-light-100-alpha-600'],
    'c-list-header-border-bottom': zhu_ti_2.config.themeColors['c-primary-alpha-900'],
    'c-content-background': zhu_ti_2.config.themeColors['c-primary-light-1000'],
    'c-border-background': zhu_ti_2.config.themeColors['c-primary-light-100-alpha-700'],
    'bg-image': bei_jing_tu_pian,
  } as const
  if (zhu_ti_2.id == 'white') {
    return {
      ...ji_huo_zhu_ti,
      'c-font': '#1B1B20',
      'c-font-label': '#72727A',
      'c-primary-font': '#1B1B20',
      'c-primary-font-active': '#1B1B20',
      'c-button-font': '#1B1B20',
      'c-button-font-selected': '#1B1B20',
      'c-button-background': '#F0F0F3',
      'c-button-background-selected': '#E7E7EC',
      'c-primary-input-background': '#F0F0F3',
      'c-primary-background': '#F0F0F3',
      'c-primary-background-active': '#E7E7EC',
      'c-content-background': '#FAFAFC',
      'c-border-background': '#E3E3E8',
      'c-list-header-border-bottom': '#E3E3E8',
    }
  }
  if (zhu_ti_2.id != 'mineradio') return ji_huo_zhu_ti
  return {
    ...ji_huo_zhu_ti,
    ...VINYL_COLORS,
  }
}


// const copyTheme = (theme: LX.Theme): LX.Theme => {
//   return {
//     ...theme,
//     config: {
//       ...theme.config,
//       extInfo: { ...theme.config.extInfo },
//       themeColors: { ...theme.config.themeColors },
//     },
//   }
// }
// type IDS = LocalTheme['id']
export const getTheme = async() => {
  // fs.promises.readdir()
  const zhu_ti_biao_shi = settingState.setting['theme.id'] == 'white' ? 'white' : 'mineradio'
  // themeId = 'naruto'
  // themeId = 'pink'
  // themeId = 'black'
  return themes.find(zhu_ti => zhu_ti.id == zhu_ti_biao_shi)!
}
