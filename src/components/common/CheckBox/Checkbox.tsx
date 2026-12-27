import * as React from 'react'
import {
  Animated,
  type GestureResponderEvent,
  StyleSheet,
  View,
  Pressable,
} from 'react-native'

import { Icon } from '../Icon'
import { createStyle } from '@/utils/tools'
import { scaleSizeW } from '@/utils/pixelRatio'

export interface Props {
  /**
   * Status of checkbox.
   */
  status: 'checked' | 'unchecked' | 'indeterminate'
  /**
   * Whether checkbox is disabled.
   */
  disabled?: boolean
  /**
   * Function to execute on press.
   */
  onPress?: (e: GestureResponderEvent) => void

  size?: number

  /**
   * Custom color for checkbox.
   */
  tintColors: {
    true: string
    false: string
  }
}

const dong_hua_shi_chang = 200
const nei_bian_ju = scaleSizeW(4)

/**
 * Checkboxes allow the selection of multiple options from a set.
 * This component follows platform guidelines for Android, but can be used
 * on any platform.
 */
const Checkbox = ({
  status: zhuang_tai,
  disabled: yi_jin_yong,
  size: da_xiao = 1,
  onPress: xiang_ying_an_xia,
  tintColors: bian_liang_tint_yan_se_zu,
  ...bian_liang_rest
}: Props) => {
  const yi_gou_xuan = zhuang_tai === 'checked'
  const bian_liang_indeterminate = zhuang_tai === 'indeterminate'

  const tu_biao = bian_liang_indeterminate
    ? 'minus-box'
    : 'checkbox-marked'

  const { current: bi_li_dong_hua } = React.useRef<Animated.Value>(
    new Animated.Value(yi_gou_xuan ? 1 : 0),
  )

  const shi_fou_shou_ge_xuan_ran_zhong = React.useRef<boolean>(true)


  React.useEffect(() => {
    // Do not run animation on very first rendering
    if (shi_fou_shou_ge_xuan_ran_zhong.current) {
      shi_fou_shou_ge_xuan_ran_zhong.current = false
      return
    }

    Animated.timing(bi_li_dong_hua, {
      toValue: yi_gou_xuan ? 1 : 0,
      duration: dong_hua_shi_chang,
      useNativeDriver: true,
    }).start()
  }, [yi_gou_xuan, bi_li_dong_hua])


  return (
    <Pressable
      {...bian_liang_rest}
      onPress={xiang_ying_an_xia}
      disabled={yi_jin_yong}
      accessibilityRole="checkbox"
      accessibilityState={{ disabled: yi_jin_yong, checked: yi_gou_xuan }}
      accessibilityLiveRegion="polite"
      style={{ ...yang_shi.container, padding: nei_bian_ju, marginLeft: -nei_bian_ju }}
    >
      <Icon
        allowFontScaling={false}
        name="checkbox-blank-outline"
        size={24 * da_xiao}
        color={bian_liang_tint_yan_se_zu.false}
      />
      <View style={[StyleSheet.absoluteFill, yang_shi.fillContainer]}>
        <Animated.View style={{ transform: [{ scale: bi_li_dong_hua }] }}>
          <Icon
            allowFontScaling={false}
            name={tu_biao}
            size={24 * da_xiao}
            color={bian_liang_tint_yan_se_zu.true}
          />
        </Animated.View>
      </View>
    </Pressable>
  )
}

Checkbox.displayName = 'Checkbox'

const yang_shi = createStyle({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    // backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  fillContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})

export default Checkbox

