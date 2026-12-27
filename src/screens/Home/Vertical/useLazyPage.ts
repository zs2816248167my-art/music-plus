import { useEffect, useState } from 'react'
import commonState, { type InitState } from '@/store/common/state'

const yin_cang_jian_ming_zu: Readonly<Array<keyof LX.AppSetting>> = [
  'list.isShowAlbumName',
  'list.isShowInterval',
  'theme.fontShadow',
]

export const useLazyPage = (biao_shi: InitState['navActiveId']) => {
  const [ke_jian, ji_he_ke_jian] = useState(commonState.navActiveId == biao_shi)
  useEffect(() => {
    let dang_qian_biao_shi = commonState.navActiveId
    let zhen: number | null = null
    const qu_xiao_bian_liang_reveal = () => {
      if (zhen != null) cancelAnimationFrame(zhen)
      zhen = null
    }
    const chu_li_dao_hang = (xia_yi_biao_shi: InitState['navActiveId']) => {
      dang_qian_biao_shi = xia_yi_biao_shi
      if (xia_yi_biao_shi != biao_shi) return
      qu_xiao_bian_liang_reveal()
      zhen = requestAnimationFrame(() => { zhen = null; ji_he_ke_jian(true) })
    }
    const chu_li_yin_cang = () => {
      if (dang_qian_biao_shi != 'nav_setting' || biao_shi == 'nav_setting') return
      qu_xiao_bian_liang_reveal()
      ji_he_ke_jian(false)
    }
    const chu_li_pei_zhi = (jian_ming_zu: Array<keyof LX.AppSetting>) => {
      if (jian_ming_zu.some(jian_ming => yin_cang_jian_ming_zu.includes(jian_ming))) chu_li_yin_cang()
    }
    global.state_event.on('navActiveIdUpdated', chu_li_dao_hang)
    global.state_event.on('themeUpdated', chu_li_yin_cang)
    global.state_event.on('languageChanged', chu_li_yin_cang)
    global.state_event.on('configUpdated', chu_li_pei_zhi)
    return () => {
      qu_xiao_bian_liang_reveal()
      global.state_event.off('navActiveIdUpdated', chu_li_dao_hang)
      global.state_event.off('themeUpdated', chu_li_yin_cang)
      global.state_event.off('languageChanged', chu_li_yin_cang)
      global.state_event.off('configUpdated', chu_li_pei_zhi)
    }
  }, [biao_shi])
  return ke_jian
}
