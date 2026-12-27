import { useCallback, useRef, forwardRef, useImperativeHandle, useState } from 'react'
// import { StyleSheet } from 'react-native'
import Input, { type InputType, type InputProps } from '@/components/common/Input'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import { getDesignTokens } from '@/theme/design'

export interface SearchInputProps {
  onChangeText: (text: string) => void
  onSubmit: (text: string) => void
  onBlur: () => void
  onTouchStart: () => void
}

export interface SearchInputType {
  setText: (text: string) => void
  // getText: () => string
  focus: () => void
  blur: () => void
}

export default forwardRef<SearchInputType, SearchInputProps>(({ onChangeText: xiang_ying_bian_geng_wen_ben, onSubmit: xiang_ying_ti_jiao, onBlur: xiang_ying_shi_jiao, onTouchStart: xiang_ying_chu_mo_qi_shi }, yin_yong) => {
  // const theme = useTheme()
  const [wen_ben_4, ji_he_wen_ben] = useState('')
  const shu_ru_yin_yong = useRef<InputType>(null)
  const fan_yi = useI18n()
  const yan_se_zu = getDesignTokens(useTheme())

  useImperativeHandle(yin_yong, () => ({
    // getText() {
    //   return text.trim()
    // },
    setText(wen_ben_3) {
      ji_he_wen_ben(wen_ben_3)
    },
    focus() {
      shu_ru_yin_yong.current?.focus()
    },
    blur() {
      shu_ru_yin_yong.current?.blur()
    },
  }))

  const chu_li_bian_geng_wen_ben = (wen_ben_2: string) => {
    ji_he_wen_ben(wen_ben_2)
    xiang_ying_bian_geng_wen_ben(wen_ben_2.trim())
  }

  const chu_li_qing_kong_wen_ben = useCallback(() => {
    ji_he_wen_ben('')
    xiang_ying_bian_geng_wen_ben('')
    xiang_ying_ti_jiao('')
  }, [xiang_ying_bian_geng_wen_ben, xiang_ying_ti_jiao])

  const chu_li_ti_jiao = useCallback<NonNullable<InputProps['onSubmitEditing']>>(({ nativeEvent: { text: wen_ben } }) => {
    xiang_ying_ti_jiao(wen_ben)
  }, [xiang_ying_ti_jiao])

  return (
    <Input
      ref={shu_ru_yin_yong}
      placeholder={fan_yi('ui_search_placeholder')}
      accessibilityLabel={fan_yi('ui_search_placeholder')}
      placeholderTextColor={yan_se_zu.muted}
      returnKeyType="search"
      value={wen_ben_4}
      onChangeText={chu_li_bian_geng_wen_ben}
      // style={{ ...styles.input, backgroundColor: theme['c-primary-input-background'] }}
      onBlur={xiang_ying_shi_jiao}
      onFocus={xiang_ying_chu_mo_qi_shi}
      onSubmitEditing={chu_li_ti_jiao}
      onClearText={chu_li_qing_kong_wen_ben}
      onTouchStart={xiang_ying_chu_mo_qi_shi}
      clearBtn
    />
  )
})
