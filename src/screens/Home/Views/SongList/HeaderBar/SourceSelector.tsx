import { forwardRef, useImperativeHandle, useState } from 'react'
import { View, type ViewStyle } from 'react-native'
import InlineOptions, { OFFICIAL_PLATFORMS } from '@/components/common/InlineOptions'
import { type Source } from '@/store/songlist/state'
export interface SourceSelectorProps { onSourceChange: (source: Source) => void, style?: ViewStyle }
export interface SourceSelectorType { setSource: (source: Source) => void }
export default forwardRef<SourceSelectorType, SourceSelectorProps>(({ onSourceChange: xiang_ying_lai_yuan_bian_geng, style: feng_ge }, yin_yong) => {
  const [lai_yuan, ji_he_lai_yuan] = useState<Source>('wy')
  useImperativeHandle(yin_yong, () => ({ setSource: ji_he_lai_yuan }), [])
  const chu_li_bian_geng = (xia_yi: Source) => {
    ji_he_lai_yuan(xia_yi)
    xiang_ying_lai_yuan_bian_geng(xia_yi)
  }
  return <View style={[{ width: 148 }, feng_ge]}><InlineOptions value={lai_yuan} options={OFFICIAL_PLATFORMS} onChange={chu_li_bian_geng} size={12} /></View>
})
