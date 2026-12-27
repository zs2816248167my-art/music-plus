import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated } from 'react-native'


const dong_hua_shi_chang = 800

export const useAnimateColor = (yan_se: string) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dong_hua = useMemo(() => new Animated.Value(0), [yan_se])
  const [yi_wan_cheng_2, ji_he_yi_wan_cheng] = useState(true)
  const dang_qian_yan_se = useRef(yan_se)
  const xia_yi_yan_se = useMemo(() => yan_se, [yan_se])

  const dong_hua_yan_se = dong_hua.interpolate({
    inputRange: [0, 1],
    outputRange: [dang_qian_yan_se.current, xia_yi_yan_se],
  })

  useEffect(() => {
    ji_he_yi_wan_cheng(false)
    Animated.timing(dong_hua, {
      toValue: 1,
      duration: dong_hua_shi_chang,
      useNativeDriver: false,
    }).start((yi_wan_cheng) => {
      if (!yi_wan_cheng) return
      // currentColor.current = nextColor
      ji_he_yi_wan_cheng(true)
    })
    requestAnimationFrame(() => {
      dang_qian_yan_se.current = xia_yi_yan_se
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [xia_yi_yan_se])

  return [dong_hua_yan_se, yi_wan_cheng_2] as const
}
