import { Navigation } from 'react-native-navigation'
import {
  VERSION_MODAL,
  SYNC_MODE_MODAL,
} from './screenNames'
import themeState from '@/store/theme/state'

const bian_liang_overlay_dong_hua_zu = {
  showModal: {
    enter: {
      alpha: {
        from: 0,
        to: 1,
        duration: 190,
        interpolation: { type: 'decelerate' as const },
      },
    },
    exit: {
      alpha: {
        from: 1,
        to: 0,
        duration: 150,
        interpolation: { type: 'accelerate' as const },
      },
    },
  },
}

const tan_chu_zai_tu_chao_shi = 1500
const zai_tu_tan_chu = new Map<string, number>()

export const getStatusBarStyle = (shi_fou_shen_se: boolean) => shi_fou_shen_se ? 'light' : 'dark'

export const dismissOverlay = async(bian_liang_comp_biao_shi_4: string) => {
  if (!bian_liang_comp_biao_shi_4) return ''
  return Navigation.dismissOverlay(bian_liang_comp_biao_shi_4).catch(() => '')
}

export const pop = async(bian_liang_comp_biao_shi_3: string) => {
  if (!bian_liang_comp_biao_shi_3) return ''
  const dang_qian_shi_jian = Date.now()
  const shang_ci_shi_jian = zai_tu_tan_chu.get(bian_liang_comp_biao_shi_3) ?? 0
  if (shang_ci_shi_jian && dang_qian_shi_jian - shang_ci_shi_jian < tan_chu_zai_tu_chao_shi) return ''
  zai_tu_tan_chu.set(bian_liang_comp_biao_shi_3, dang_qian_shi_jian)
  try {
    return await Navigation.pop(bian_liang_comp_biao_shi_3)
  } catch {
    return ''
  } finally {
    if (zai_tu_tan_chu.get(bian_liang_comp_biao_shi_3) === dang_qian_shi_jian) {
      zai_tu_tan_chu.delete(bian_liang_comp_biao_shi_3)
    }
  }
}
export const popToRoot = async(bian_liang_comp_biao_shi_2: string) => Navigation.popToRoot(bian_liang_comp_biao_shi_2).catch(() => '')
export const popTo = async(bian_liang_comp_biao_shi: string) => Navigation.popTo(bian_liang_comp_biao_shi).catch(() => '')

const xian_shi_ying_yong_bian_liang_overlay = async(ming_cheng: string, biao_shi?: string) => {
  const zhu_ti = themeState.theme
  return Navigation.showOverlay({
    component: {
      ...(biao_shi ? { id: biao_shi } : {}),
      name: ming_cheng,
      options: {
        animations: bian_liang_overlay_dong_hua_zu,
        layout: { componentBackgroundColor: 'transparent' },
        overlay: { interceptTouchOutside: true },
        statusBar: {
          drawBehind: true,
          visible: true,
          style: getStatusBarStyle(zhu_ti.isDark),
          backgroundColor: 'transparent',
        },
        navigationBar: { backgroundColor: zhu_ti['c-content-background'] },
      },
    },
  }).catch(() => '')
}

export const showVersionModal = () => { void xian_shi_ying_yong_bian_liang_overlay(VERSION_MODAL) }
export const showSyncModeModal = async(biao_shi?: string) => xian_shi_ying_yong_bian_liang_overlay(SYNC_MODE_MODAL, biao_shi)
