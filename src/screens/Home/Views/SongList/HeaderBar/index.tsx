import { forwardRef, useImperativeHandle, useRef } from 'react'
import { View } from 'react-native'

// import { useGetter, useDispatch } from '@/store'
import SortTab, { type SortTabProps, type SortTabType } from './SortTab'
// import Tag from './Tag'
// import OpenList from './OpenList'
import { createStyle } from '@/utils/tools'
// import { BorderWidths } from '@/theme'
import SourceSelector, {
  type SourceSelectorType,
  type SourceSelectorProps,
} from './SourceSelector'
import { type Source } from '@/store/songlist/state'
// import { useTheme } from '@/store/theme/hook'
import Tag, { type TagType, type TagProps } from './Tag'
// import { BorderWidths } from '@/theme'

export interface HeaderBarProps {
  onSortChange: SortTabProps['onSortChange']
  onTagChange: TagProps['onTagChange']
  onSourceChange: SourceSelectorProps['onSourceChange']
  expanded?: boolean
}

export interface HeaderBarType {
  setSource: (source: Source, sortId: string, tagName: string, tagId: string) => void
}


export default forwardRef<HeaderBarType, HeaderBarProps>(({ onSortChange: xiang_ying_pai_xu_bian_geng, onTagChange: xiang_ying_biao_qian_bian_geng, onSourceChange: xiang_ying_lai_yuan_bian_geng, expanded: bian_liang_expanded = false }, yin_yong) => {
  const pai_xu_biao_qian_ye_yin_yong = useRef<SortTabType>(null)
  const biao_qian_yin_yong = useRef<TagType>(null)
  const lai_yuan_bian_liang_selector_yin_yong = useRef<SourceSelectorType>(null)
  // const theme = useTheme()

  useImperativeHandle(yin_yong, () => ({
    setSource(lai_yuan, pai_xu_biao_shi, biao_qian_ming_cheng, biao_qian_biao_shi) {
      pai_xu_biao_qian_ye_yin_yong.current?.setSource(lai_yuan, pai_xu_biao_shi)
      biao_qian_yin_yong.current?.setSelectedTagInfo(lai_yuan, biao_qian_ming_cheng, biao_qian_biao_shi)
      lai_yuan_bian_liang_selector_yin_yong.current?.setSource(lai_yuan)
    },
  }), [])


  return (
    <View style={yang_shi.searchBar}>
      <SortTab ref={pai_xu_biao_qian_ye_yin_yong} onSortChange={xiang_ying_pai_xu_bian_geng} />
      <Tag ref={biao_qian_yin_yong} onTagChange={xiang_ying_biao_qian_bian_geng} expanded={bian_liang_expanded} />
      <SourceSelector ref={lai_yuan_bian_liang_selector_yin_yong} onSourceChange={xiang_ying_lai_yuan_bian_geng} />
    </View>
  )
})

const yang_shi = createStyle({
  searchBar: {
    flexDirection: 'row',
    minHeight: 48,
    zIndex: 2,
    // paddingRight: 10,
    // borderBottomWidth: BorderWidths.normal,
  },
  selector: {
    width: 86,
  },
})
