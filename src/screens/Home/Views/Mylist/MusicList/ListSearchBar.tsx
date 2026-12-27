import { useState, useRef, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react'
import { Animated, View, TouchableOpacity } from 'react-native'

import Text from '@/components/common/Text'
import Input, { type InputType } from '@/components/common/Input'

import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { BorderWidths } from '@/theme'

interface SearchInputProps {
  onSearch: (keywork: string) => void
}
type SearchInputType = InputType

const SearchInput = forwardRef<SearchInputType, SearchInputProps>(({ onSearch: xiang_ying_sou_suo_2 }, yin_yong_2) => {
  const [wen_ben_2, ji_he_wen_ben] = useState('')

  const chu_li_bian_geng_wen_ben = (wen_ben: string) => {
    ji_he_wen_ben(wen_ben)
    xiang_ying_sou_suo_2(wen_ben.trim())
  }

  return (
    <Input
      onChangeText={chu_li_bian_geng_wen_ben}
      placeholder="Search for something..."
      value={wen_ben_2}
      style={yang_shi.input}
      // onFocus={showTipList}
      clearBtn
      ref={yin_yong_2}
    />
  )
})


export interface ListSearchBarProps {
  onSearch: (keywork: string) => void
  onExitSearch: () => void
}
export interface ListSearchBarType {
  show: () => void
  hide: () => void
}

export default forwardRef<ListSearchBarType, ListSearchBarProps>(({ onSearch: xiang_ying_sou_suo, onExitSearch: xiang_ying_tui_chu_sou_suo }, yin_yong) => {
  const fan_yi = useI18n()
  // const isGetDetailFailedRef = useRef(false)
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [dong_hua_yi_bo_fang, ji_he_bian_liang_animat_yi_bo_fang] = useState(true)
  const dong_hua_bian_liang_fade = useRef(new Animated.Value(0)).current
  const dong_hua_bian_liang_translate_zong_zhi = useRef(new Animated.Value(0)).current
  const sou_suo_shu_ru_yin_yong = useRef<SearchInputType>(null)

  const zhu_ti = useTheme()

  useImperativeHandle(yin_yong, () => ({
    show() {
      chu_li_xian_shi()
      requestAnimationFrame(() => {
        sou_suo_shu_ru_yin_yong.current?.focus()
      })
    },
    hide() {
      chu_li_yin_cang()
    },
  }))


  const chu_li_xian_shi = useCallback(() => {
    // console.log('show List')
    ji_he_ke_jian(true)
    ji_he_bian_liang_animat_yi_bo_fang(false)
    requestAnimationFrame(() => {
      dong_hua_bian_liang_translate_zong_zhi.setValue(-20)

      Animated.parallel([
        Animated.timing(dong_hua_bian_liang_fade, {
          toValue: 0.92,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(dong_hua_bian_liang_translate_zong_zhi, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        ji_he_bian_liang_animat_yi_bo_fang(true)
      })
    })
  }, [dong_hua_bian_liang_fade, dong_hua_bian_liang_translate_zong_zhi])

  const chu_li_yin_cang = useCallback(() => {
    ji_he_bian_liang_animat_yi_bo_fang(false)
    Animated.parallel([
      Animated.timing(dong_hua_bian_liang_fade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(dong_hua_bian_liang_translate_zong_zhi, {
        toValue: -20,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(yi_wan_cheng => {
      if (!yi_wan_cheng) return
      ji_he_ke_jian(false)
      ji_he_bian_liang_animat_yi_bo_fang(true)
    })
  }, [dong_hua_bian_liang_fade, dong_hua_bian_liang_translate_zong_zhi])


  const bian_liang_anima_feng_ge = useMemo(() => ({
    ...yang_shi.container,
    // backgroundColor: theme['c-content-background'],
    borderBottomColor: zhu_ti['c-border-background'],
    opacity: dong_hua_bian_liang_fade, // Bind opacity to animated value
    transform: [
      { translateY: dong_hua_bian_liang_translate_zong_zhi },
    ],
  }), [dong_hua_bian_liang_fade, dong_hua_bian_liang_translate_zong_zhi, zhu_ti])

  const zu_jian = useMemo(() => {
    return (
      <Animated.View style={bian_liang_anima_feng_ge}>
        <View style={yang_shi.content}>
          <SearchInput ref={sou_suo_shu_ru_yin_yong} onSearch={xiang_ying_sou_suo} />
        </View>
        <TouchableOpacity onPress={xiang_ying_tui_chu_sou_suo} style={yang_shi.btn}>
          <Text color={zhu_ti['c-button-font']}>{fan_yi('list_select_cancel')}</Text>
        </TouchableOpacity>
      </Animated.View>
    )
  }, [bian_liang_anima_feng_ge, xiang_ying_sou_suo, xiang_ying_tui_chu_sou_suo, zhu_ti, fan_yi])

  return !ke_jian && dong_hua_yi_bo_fang ? null : zu_jian
})

const yang_shi = createStyle({
  container: {
    flex: 1,
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
    height: '100%',
    flexDirection: 'row',
    paddingLeft: 10,
    borderBottomWidth: BorderWidths.normal,
  },
  content: {
    flexDirection: 'row',
    flex: 1,
  },
  input: {
    height: '100%',
  },
  btn: {
    // flex: 1,
    paddingLeft: 15,
    paddingRight: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
