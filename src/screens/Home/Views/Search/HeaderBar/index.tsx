import { useRef, forwardRef, useImperativeHandle } from 'react'
import { View } from 'react-native'

// import music from '@/utils/musicSdk'
import { getDesignTokens } from '@/theme/design'
// import InsetShadow from 'react-native-inset-shadow'
import SearchInput, { type SearchInputType, type SearchInputProps } from './SearchInput'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
export interface HeaderBarProps {
  onTipSearch: SearchInputProps['onChangeText']
  onSearch: SearchInputProps['onSubmit']
  onHideTipList: SearchInputProps['onBlur']
  onShowTipList: SearchInputProps['onTouchStart']
}

export interface HeaderBarType {
  setText: SearchInputType['setText']
  blur: SearchInputType['blur']
}


export default forwardRef<HeaderBarType, HeaderBarProps>(({ onTipSearch: xiang_ying_ti_shi_sou_suo, onSearch: xiang_ying_sou_suo, onHideTipList: xiang_ying_yin_cang_ti_shi_lie_biao, onShowTipList: xiang_ying_xian_shi_ti_shi_lie_biao }, yin_yong) => {
  const sou_suo_shu_ru_yin_yong = useRef<SearchInputType>(null)
  const zhu_ti = useTheme()
  const yan_se_zu = getDesignTokens(zhu_ti)

  useImperativeHandle(yin_yong, () => ({
    setText(wen_ben) {
      sou_suo_shu_ru_yin_yong.current?.setText(wen_ben)
    },
    blur() {
      sou_suo_shu_ru_yin_yong.current?.blur()
    },
  }), [])


  return (
    <View>
      <View style={{ ...yang_shi.searchBar, backgroundColor: yan_se_zu.surface }}>
      <SearchInput
        ref={sou_suo_shu_ru_yin_yong}
        onChangeText={xiang_ying_ti_shi_sou_suo}
        onSubmit={xiang_ying_sou_suo}
        onBlur={xiang_ying_yin_cang_ti_shi_lie_biao}
        onTouchStart={xiang_ying_xian_shi_ti_shi_lie_biao}
      />
      </View>
    </View>
  )
})

const yang_shi = createStyle({
  searchBar: {
    flexDirection: 'row',
    height: 44,
    zIndex: 2,
    paddingRight: 10,
    borderRadius: 8,
    marginHorizontal: 18,
    marginBottom: 8,
    alignItems: 'center',
  },
})
