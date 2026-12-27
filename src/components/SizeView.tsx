import { memo, useCallback, useRef, useEffect } from 'react'
import { type LayoutChangeEvent, StyleSheet, View, StatusBar, Dimensions } from 'react-native'
import commonState from '@/store/common/state'
import settingState from '@/store/setting/state'
import { setStatusbarHeight } from '@/core/common'
import { windowSizeTools, getWindowSize } from '@/utils/windowSizeTools'

const huo_qu_bian_liang_statusbar_gao_du = (bian_liang_win_gao_du: number, bu_ju_gao_du: number) => {
  const gao_du_3 = (!settingState.setting['common.alwaysKeepStatusbarHeight'] &&
          parseFloat(bian_liang_win_gao_du.toFixed(2)) >= parseFloat(bu_ju_gao_du.toFixed(2)))
    ? 0
    : (StatusBar.currentHeight ?? 0)

  return gao_du_3
}

export default memo(() => {
  const dang_qian_gao_du_yin_yong = useRef(commonState.statusbarHeight)
  const da_xiao_yin_yong = useRef([0, 0])
  const bian_liang_dimensions_yi_bian_geng_yin_yong = useRef(true)
  const chu_li_bu_ju = useCallback(({ nativeEvent: { layout: bu_ju } }: LayoutChangeEvent | { nativeEvent: { layout: { width: number, height: number } } }) => {
    // console.log('handleLayout')
    if (!bian_liang_dimensions_yi_bian_geng_yin_yong.current) return
    void getWindowSize().then(da_xiao => {
      bian_liang_dimensions_yi_bian_geng_yin_yong.current = false
      // console.log(layout, size)
      da_xiao_yin_yong.current = [da_xiao.height, bu_ju.height]
      const gao_du_2 = huo_qu_bian_liang_statusbar_gao_du(da_xiao.height, bu_ju.height)

      if (dang_qian_gao_du_yin_yong.current != gao_du_2) {
        dang_qian_gao_du_yin_yong.current = gao_du_2
        setStatusbarHeight(gao_du_2)
      }
      // console.log(layout, size)
      const dang_qian_da_xiao = windowSizeTools.getSize()
      if (dang_qian_da_xiao.width != bu_ju.width || dang_qian_da_xiao.height != bu_ju.height) {
        windowSizeTools.setWindowSize(bu_ju.width, bu_ju.height)
      }
    })
  }, [])
  useEffect(() => {
    // let timeout: NodeJS.Timeout | null = null
    const bian_liang_subscription = Dimensions.addEventListener('change', () => {
      bian_liang_dimensions_yi_bian_geng_yin_yong.current = true
      // if (timeout) clearTimeout(timeout)
      // timeout = setTimeout(() => {
      //   timeout = null
      //   viewRef.current?.measureInWindow((x, y, width, height) => {
      //     handleLayout({ nativeEvent: { layout: { width, height } } })
      //   })
      // }, 100)
    })

    const chu_li_she_zhi_geng_xin = (jian_ming_zu: Array<keyof LX.AppSetting>) => {
      if (!jian_ming_zu.includes('common.alwaysKeepStatusbarHeight') || !da_xiao_yin_yong.current[1]) return
      const gao_du = huo_qu_bian_liang_statusbar_gao_du(da_xiao_yin_yong.current[0], da_xiao_yin_yong.current[1])

      if (dang_qian_gao_du_yin_yong.current != gao_du) {
        dang_qian_gao_du_yin_yong.current = gao_du
        setStatusbarHeight(gao_du)
      }
    }
    global.state_event.on('configUpdated', chu_li_she_zhi_geng_xin)

    return () => {
      bian_liang_subscription.remove()
      global.state_event.off('configUpdated', chu_li_she_zhi_geng_xin)
    }
  }, [])
  return (<View style={StyleSheet.absoluteFill} onLayout={chu_li_bu_ju} />)
}, () => true)

