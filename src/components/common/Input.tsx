import { useRef, useImperativeHandle, forwardRef, useCallback } from 'react'
import { TextInput, View, TouchableOpacity, StyleSheet, type TextInputProps } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { setSpText } from '@/utils/pixelRatio'
import { usePageTypography } from '@/store/Provider/PageTypography'
import { resolvePageTextColor } from '@/utils/pageAppearance'

const yang_shi = createStyle({
  content: {
    flexDirection: 'row',
    // backgroundColor: 'rgba(0,0,0,0.1)',
    flexGrow: 1,
    flexShrink: 1,
    // height: 38,
    alignItems: 'center',
    // paddingRight: 5,
  },
  input: {
    // backgroundColor: 'rgba(0,0,0,0.1)',
    // backgroundColor: 'white',
    borderRadius: 2,
    paddingTop: 0,
    paddingBottom: 0,
    height: 32,
    paddingLeft: 5,
    paddingRight: 0,
    flexGrow: 1,
    flexShrink: 1,
    // height: '100%',
    // width: '100%',
    fontSize: 14,
  },
  clearBtnContent: {
    flexGrow: 0,
    flexShrink: 0,
  },
  clearBtn: {
    height: '70%',
    paddingLeft: 5,
    paddingRight: 5,
    justifyContent: 'center',
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
})

export interface InputProps extends TextInputProps {
  onChangeText?: (value: string) => void
  onClearText?: () => void
  clearBtn?: boolean
  size?: number
}


export interface InputType {
  blur: () => void
  focus: () => void
  clear: () => void
  isFocused: () => boolean
}

export default forwardRef<InputType, InputProps>(({ onChangeText: xiang_ying_bian_geng_wen_ben, onClearText: xiang_ying_qing_kong_wen_ben, clearBtn: qing_kong_an_niu, style: feng_ge, size: da_xiao = 14, ...shu_xing }, yin_yong) => {
  const shu_ru_yin_yong = useRef<TextInput>(null)
  const zhu_ti = useTheme()
  const bian_liang_typography = usePageTypography()
  // const scaleClearBtn = useRef(new Animated.Value(0)).current

  useImperativeHandle(yin_yong, () => ({
    blur() {
      shu_ru_yin_yong.current?.blur()
    },
    focus() {
      shu_ru_yin_yong.current?.focus()
    },
    clear() {
      shu_ru_yin_yong.current?.clear()
    },
    isFocused() {
      return shu_ru_yin_yong.current?.isFocused() ?? false
    },
  }))

  // const showClearBtn = useCallback(() => {
  //   Animated.timing(scaleClearBtn, {
  //     toValue: 1,
  //     duration: 200,
  //     useNativeDriver: true,
  //   }).start()
  // }, [scaleClearBtn])
  // const hideClearBtn = useCallback(() => {
  //   Animated.timing(scaleClearBtn, {
  //     toValue: 0,
  //     duration: 200,
  //     useNativeDriver: true,
  //   }).start()
  // }, [scaleClearBtn])

  const qing_kong_wen_ben = useCallback(() => {
    shu_ru_yin_yong.current?.clear()
    // hideClearBtn()
    xiang_ying_bian_geng_wen_ben?.('')
    xiang_ying_qing_kong_wen_ben?.()
  }, [xiang_ying_bian_geng_wen_ben, xiang_ying_qing_kong_wen_ben])

  const bian_geng_wen_ben = useCallback((wen_ben: string) => {
    // if (text.length) {
    //   showClearBtn()
    // } else {
    //   hideClearBtn()
    // }
    xiang_ying_bian_geng_wen_ben?.(wen_ben)
  }, [xiang_ying_bian_geng_wen_ben])

  return (
    <View style={yang_shi.content}>
      <TextInput
        autoCapitalize="none"
        onChangeText={bian_geng_wen_ben}
        autoComplete="off"
        style={StyleSheet.compose({ ...yang_shi.input, fontFamily: bian_liang_typography.fontFamily, color: resolvePageTextColor(zhu_ti['c-font'], bian_liang_typography.color, zhu_ti), fontSize: setSpText(da_xiao) }, feng_ge)}
        placeholderTextColor={zhu_ti['c-primary-dark-100-alpha-600']}
        selectionColor={zhu_ti['c-primary-light-100-alpha-300']}
        ref={shu_ru_yin_yong} {...shu_xing} />
      {/* <View style={styles.clearBtnContent}>
      <Animated.View style={{ ...styles.clearBtnContent, transform: [{ scale: scaleClearBtn }] }}> */}
        {qing_kong_an_niu
          ? <View style={yang_shi.clearBtnContent}>
              <TouchableOpacity style={yang_shi.clearBtn} onPress={qing_kong_wen_ben}>
                <Icon name="remove" color={zhu_ti['c-primary-dark-100-alpha-500']} size={11} />
              </TouchableOpacity>
            </View>
          : null
        }
      {/* </Animated.View>
      </View> */}
    </View>
  )
})

