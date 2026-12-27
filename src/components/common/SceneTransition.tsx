import { useLayoutEffect, useRef } from 'react'
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native'

interface Props {
  sceneKey: string
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  direction?: 'horizontal' | 'horizontal-reverse' | 'vertical' | 'fade'
}

export default ({ sceneKey: chang_jing_jian_ming, children: zi_jie_dian, style: feng_ge, direction: bian_liang_direction = 'vertical' }: Props) => {
  const tou_ming_du = useRef(new Animated.Value(1)).current
  const pian_yi = useRef(new Animated.Value(0)).current
  const shang_yi_jian_ming = useRef(chang_jing_jian_ming)

  useLayoutEffect(() => {
    if (shang_yi_jian_ming.current == chang_jing_jian_ming) return
    shang_yi_jian_ming.current = chang_jing_jian_ming

    const bian_liang_distance = bian_liang_direction == 'fade' ? 0 : bian_liang_direction == 'horizontal-reverse' ? -12 : 12
    tou_ming_du.setValue(0.35)
    pian_yi.setValue(bian_liang_distance)
    Animated.parallel([
      Animated.timing(tou_ming_du, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(pian_yi, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start()
  }, [bian_liang_direction, pian_yi, tou_ming_du, chang_jing_jian_ming])

  const bian_liang_transform = bian_liang_direction == 'horizontal' || bian_liang_direction == 'horizontal-reverse'
    ? [{ translateX: pian_yi }]
    : bian_liang_direction == 'vertical'
      ? [{ translateY: pian_yi }]
      : []

  return (
    <Animated.View style={[{ flex: 1, opacity: tou_ming_du, transform: bian_liang_transform }, feng_ge]}>
      {zi_jie_dian}
    </Animated.View>
  )
}
