import { useState, useCallback, useMemo, useRef, useEffect, forwardRef, useImperativeHandle } from 'react'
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
  const [yin_cang_zhong, ji_he_yin_cang_zhong] = useState(false)
  const mu_biao_ke_jian_yin_yong = useRef(false)
  const yi_gua_zai = useRef(true)

  useEffect(() => {
    yi_gua_zai.current = true
    return () => {
      yi_gua_zai.current = false
      dong_hua_bian_liang_fade.stopAnimation()
    }
  }, [dong_hua_bian_liang_fade])

  const chu_li_xian_shi = useCallback(() => {
    dong_hua_bian_liang_fade.stopAnimation()
    ji_he_yin_cang_zhong(false)
    ji_he_bian_liang_mask_ke_jian(true)

    Animated.timing(dong_hua_bian_liang_fade, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start()
  }, [dong_hua_bian_liang_fade])

  const chu_li_yin_cang = useCallback(() => {
    dong_hua_bian_liang_fade.stopAnimation()
    ji_he_yin_cang_zhong(true)
    Animated.timing(dong_hua_bian_liang_fade, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(({ finished: yi_wan_cheng }) => {
      if (!yi_gua_zai.current || mu_biao_ke_jian_yin_yong.current) return
      if (yi_wan_cheng || !mu_biao_ke_jian_yin_yong.current) {
        ji_he_yin_cang_zhong(false)
        ji_he_bian_liang_mask_ke_jian(false)
      }
    })
  }, [dong_hua_bian_liang_fade])

  useImperativeHandle(yin_yong, () => ({
    setVisible(ke_jian: boolean) {
      if (mu_biao_ke_jian_yin_yong.current == ke_jian) return
      mu_biao_ke_jian_yin_yong.current = ke_jian
      ke_jian ? chu_li_xian_shi() : chu_li_yin_cang()
    },
  }), [chu_li_xian_shi, chu_li_yin_cang])


  const bian_liang_mask_zu_jian = useMemo(() => (
    <Animated.View
      pointerEvents={yin_cang_zhong ? 'none' : 'auto'}
      style={{ ...yang_shi.container, backgroundColor: zhu_ti['c-main-background'], opacity: dong_hua_bian_liang_fade }}
    >
      <Loading size={25} label={fan_yi('list_loading')} />
    </Animated.View>
  ), [dong_hua_bian_liang_fade, fan_yi, yin_cang_zhong, zhu_ti])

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
