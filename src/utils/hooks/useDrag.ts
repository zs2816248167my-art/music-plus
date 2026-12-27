import { useCallback, useRef } from 'react'
import { type LayoutChangeEvent } from 'react-native'

export const useDrag = (xiang_ying_ji_he_jin_du: (progress: number) => void, xiang_ying_tuo_zhuai_zhuang_tai: (drag: boolean) => void, ji_he_tuo_zhuai_jin_du: (progress: number) => void) => {
  const xin_xi = useRef({
    isDraging: false,
    dragStartX: 0,
    dragStartProgress: 0,
    dragProgress: 0,
    progressWidth: 0,
  })

  const xiang_ying_tuo_zhuai_qi_shi = useCallback((pian_yi_heng_zhi_2: number, wei_zhi_heng_zhi: number) => {
    xin_xi.current.isDraging = true
    xin_xi.current.dragStartX = pian_yi_heng_zhi_2

    let shu_zhi = wei_zhi_heng_zhi / xin_xi.current.progressWidth
    if (shu_zhi < 0) shu_zhi = 0
    if (shu_zhi > 1) shu_zhi = 1

    ji_he_tuo_zhuai_jin_du(xin_xi.current.dragStartProgress = xin_xi.current.dragProgress = shu_zhi)
    // dragProgress.value = msEvent.msDownProgress = val
    xiang_ying_tuo_zhuai_zhuang_tai(true)
  }, [xiang_ying_tuo_zhuai_zhuang_tai, ji_he_tuo_zhuai_jin_du])
  const xiang_ying_tuo_zhuai_jie_shu = useCallback(() => {
    if (xin_xi.current.isDraging) xiang_ying_ji_he_jin_du(xin_xi.current.dragProgress)
    xin_xi.current.isDraging = false
    xiang_ying_tuo_zhuai_zhuang_tai(false)
  }, [xiang_ying_tuo_zhuai_zhuang_tai, xiang_ying_ji_he_jin_du])
  const xiang_ying_tuo_zhuai = useCallback((pian_yi_heng_zhi: number) => {
    if (!xin_xi.current.isDraging) return
    // dragging.value ||= true

    let jin_du = xin_xi.current.dragStartProgress + (pian_yi_heng_zhi - xin_xi.current.dragStartX) / xin_xi.current.progressWidth
    if (jin_du > 1) jin_du = 1
    else if (jin_du < 0) jin_du = 0
    ji_he_tuo_zhuai_jin_du(xin_xi.current.dragProgress = jin_du)
  }, [ji_he_tuo_zhuai_jin_du])

  const xiang_ying_bu_ju = useCallback((shi_jian: LayoutChangeEvent) => {
    xin_xi.current.progressWidth = shi_jian.nativeEvent.layout.width
  }, [])

  // const onPress = useCallback((locationX: number) => {
  //   onSetProgress(locationX / info.current.progressWidth)
  // }, [onSetProgress])

  return {
    onLayout: xiang_ying_bu_ju,
    onDragStart: xiang_ying_tuo_zhuai_qi_shi,
    onDragEnd: xiang_ying_tuo_zhuai_jie_shu,
    onDrag: xiang_ying_tuo_zhuai,
  }
}
