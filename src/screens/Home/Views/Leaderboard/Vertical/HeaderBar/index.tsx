import { forwardRef, useImperativeHandle, useRef } from 'react'
import { View } from 'react-native'

// import { useGetter, useDispatch } from '@/store'
// import Tag from './Tag'
// import OpenList from './OpenList'
import { createStyle } from '@/utils/tools'
// import { BorderWidths } from '@/theme'
import SourceSelector, {
  type SourceSelectorType,
} from './SourceSelector'
import { useTheme } from '@/store/theme/hook'
// import { BorderWidths } from '@/theme'
import ActiveListName, { type ActiveListNameType } from './ActiveListName'
import { BorderWidths } from '@/theme'

export interface HeaderBarProps {
  onShowBound: () => void
  onSourceChange: (source: LX.OnlineSource) => void
  expanded?: boolean
}

export interface HeaderBarType {
  setBound: (source: LX.OnlineSource, id: string, name: string) => void
}


export default forwardRef<HeaderBarType, HeaderBarProps>(({ onShowBound: xiang_ying_xian_shi_bian_liang_bound, onSourceChange: xiang_ying_lai_yuan_bian_geng, expanded: bian_liang_expanded = false }, yin_yong) => {
  const ji_huo_lie_biao_ming_cheng_yin_yong = useRef<ActiveListNameType>(null)
  const lai_yuan_bian_liang_selector_yin_yong = useRef<SourceSelectorType>(null)
  const zhu_ti = useTheme()

  useImperativeHandle(yin_yong, () => ({
    setBound(lai_yuan, biao_shi, ming_cheng) {
      lai_yuan_bian_liang_selector_yin_yong.current?.setSource(lai_yuan)
      ji_huo_lie_biao_ming_cheng_yin_yong.current?.setBound(biao_shi, ming_cheng)
    },
  }), [])


  return (
    <View style={{ ...yang_shi.currentList, borderBottomColor: zhu_ti['c-border-background'] }}>
      <SourceSelector ref={lai_yuan_bian_liang_selector_yin_yong} onSourceChange={xiang_ying_lai_yuan_bian_geng} />
      <ActiveListName ref={ji_huo_lie_biao_ming_cheng_yin_yong} onShowBound={xiang_ying_xian_shi_bian_liang_bound} expanded={bian_liang_expanded} />
    </View>
  )
})

const yang_shi = createStyle({
  currentList: {
    flexDirection: 'row',
    minHeight: 48,
    zIndex: 2,
    // paddingRight: 10,
    borderBottomWidth: BorderWidths.normal,
  },
  selector: {
    width: 86,
  },
})
