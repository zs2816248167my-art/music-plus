import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated } from 'react-native'


export const DEFAULT_DURATION = 800

export const useAnimateNumber = (shu_zhi_2: number, shi_chang_2 = DEFAULT_DURATION, useNativeDriver = true) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dong_hua_2 = useMemo(() => new Animated.Value(0), [shu_zhi_2])
  const [yi_wan_cheng_4, ji_he_yi_wan_cheng_2] = useState(true)
  const dang_qian_shu_zi = useRef(shu_zhi_2)
  const xia_yi_shu_zi = useMemo(() => shu_zhi_2, [shu_zhi_2])

  const dong_hua_shu_zi_2 = dong_hua_2.interpolate({
    inputRange: [0, 1],
    outputRange: [dang_qian_shu_zi.current, xia_yi_shu_zi],
  })

  useEffect(() => {
    ji_he_yi_wan_cheng_2(false)
    Animated.timing(dong_hua_2, {
      toValue: 1,
      duration: shi_chang_2,
      useNativeDriver,
    }).start((yi_wan_cheng_3) => {
      if (!yi_wan_cheng_3) return
      // currentNumber.current = nextNumber
      ji_he_yi_wan_cheng_2(true)
    })
    requestAnimationFrame(() => {
      dang_qian_shu_zi.current = xia_yi_shu_zi
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [xia_yi_shu_zi])

  return [dong_hua_shu_zi_2, yi_wan_cheng_4] as const
}

export const useAnimateOnecNumber = (shu_zhi: number, mu_biao_shu_zhi: number, shi_chang = DEFAULT_DURATION, useNativeDriver = true) => {
  const dong_hua = useMemo(() => new Animated.Value(0), [])
  const [yi_wan_cheng_2, ji_he_yi_wan_cheng] = useState(true)

  const dong_hua_shu_zi = dong_hua.interpolate({
    inputRange: [0, 1],
    outputRange: [shu_zhi, mu_biao_shu_zhi],
  })

  useEffect(() => {
    ji_he_yi_wan_cheng(false)
    Animated.timing(dong_hua, {
      toValue: 1,
      duration: shi_chang,
      useNativeDriver,
    }).start((yi_wan_cheng) => {
      if (!yi_wan_cheng) return
      // currentNumber.current = nextNumber
      ji_he_yi_wan_cheng(true)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return [dong_hua_shu_zi, yi_wan_cheng_2] as const
}
