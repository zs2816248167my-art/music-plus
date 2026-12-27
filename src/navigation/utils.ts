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


export const getStatusBarStyle = (shi_fou_shen_se: boolean) => shi_fou_shen_se ? 'light' : 'dark'

export const dismissOverlay = async(bian_liang_comp_biao_shi_4: string) => Navigation.dismissOverlay(bian_liang_comp_biao_shi_4)

export const pop = async(bian_liang_comp_biao_shi_3: string) => Navigation.pop(bian_liang_comp_biao_shi_3)
export const popToRoot = async(bian_liang_comp_biao_shi_2: string) => Navigation.popToRoot(bian_liang_comp_biao_shi_2)
export const popTo = async(bian_liang_comp_biao_shi: string) => Navigation.popTo(bian_liang_comp_biao_shi)

const xian_shi_ying_yong_bian_liang_overlay = (ming_cheng: string) => {
  const zhu_ti = themeState.theme
  void Navigation.showOverlay({
    component: {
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
  })
}

export const showVersionModal = () => { xian_shi_ying_yong_bian_liang_overlay(VERSION_MODAL) }
export const showSyncModeModal = () => { xian_shi_ying_yong_bian_liang_overlay(SYNC_MODE_MODAL) }
