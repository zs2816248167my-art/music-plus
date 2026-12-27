import { useState, useCallback, useMemo, useRef, forwardRef, useImperativeHandle } from 'react'
import { Animated } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import Loading from './Loading'

// interface LoadingMaskProps {

// }

export interface LoadingMaskType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<LoadingMaskType, {}>((shu_xing, yin_yong) => {
  const zhu_ti = useTheme()
  const fan_yi = useI18n()
  const dong_hua_bian_liang_fade = useRef(new Animated.Value(0)).current
  const [bian_liang_mask_ke_jian, ji_he_bian_liang_mask_ke_jian] = useState(false)

  useImperativeHandle(yin_yong, () => ({
    setVisible(ke_jian: boolean) {
      if (bian_liang_mask_ke_jian == ke_jian) return
      ke_jian ? chu_li_xian_shi() : chu_li_yin_cang()
    },
  }))

  const chu_li_xian_shi = useCallback(() => {
    // console.log('handleShow')
    ji_he_bian_liang_mask_ke_jian(true)

    Animated.parallel([
      Animated.timing(dong_hua_bian_liang_fade, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start()
  }, [dong_hua_bian_liang_fade])

  const chu_li_yin_cang = useCallback(() => {
    // Will change fadeAnim value to 0 in 5 seconds
    // console.log('handleHide')
    Animated.parallel([
      Animated.timing(dong_hua_bian_liang_fade, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start((yi_wan_cheng) => {
      // console.log(finished)
      if (!yi_wan_cheng) return
      ji_he_bian_liang_mask_ke_jian(false)
    })
  }, [dong_hua_bian_liang_fade])


  const bian_liang_mask_zu_jian = useMemo(() => (
    <Animated.View style={{ ...yang_shi.container, backgroundColor: zhu_ti['c-main-background'], opacity: dong_hua_bian_liang_fade }}>
      <Loading size={25} label={fan_yi('list_loading')} />
    </Animated.View>
  ), [dong_hua_bian_liang_fade, fan_yi, zhu_ti])

  return bian_liang_mask_ke_jian ? bian_liang_mask_zu_jian : null
})

const yang_shi = createStyle({
  container: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
    height: '100%',
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
})
