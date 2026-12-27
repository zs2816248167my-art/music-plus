import { memo } from 'react'

import Slider, { type SliderProps as _SliderProps } from '@react-native-community/slider'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'

export type SliderProps = Pick<_SliderProps,
'value'
| 'minimumValue'
| 'maximumValue'
| 'onSlidingStart'
| 'onSlidingComplete'
| 'onValueChange'
| 'step'
>

export default memo(({ value: shu_zhi_2, minimumValue: bian_liang_minimum_shu_zhi, maximumValue: bian_liang_maximum_shu_zhi, onSlidingStart: xiang_ying_hua_dong_zhong_qi_shi, onSlidingComplete: xiang_ying_hua_dong_zhong_wan_cheng, onValueChange: xiang_ying_shu_zhi_bian_geng, step: bu_zhou }: SliderProps) => {
  const zhu_ti = useTheme()

  const chu_li_shu_zhi_bian_geng = (shu_zhi: number) => {
    // 修复当value小于等于minimumValue时，首次调用会传入0的问题
    if (xiang_ying_shu_zhi_bian_geng && bian_liang_minimum_shu_zhi != null) xiang_ying_shu_zhi_bian_geng(Math.max(shu_zhi, bian_liang_minimum_shu_zhi))
  }

  return (
    <Slider
      value={shu_zhi_2}
      style={yang_shi.slider}
      minimumValue={bian_liang_minimum_shu_zhi}
      maximumValue={bian_liang_maximum_shu_zhi}
      minimumTrackTintColor={zhu_ti['c-primary-alpha-500']}
      maximumTrackTintColor={zhu_ti['c-primary-alpha-500']}
      thumbTintColor={zhu_ti['c-primary']}
      onSlidingStart={xiang_ying_hua_dong_zhong_qi_shi}
      onSlidingComplete={xiang_ying_hua_dong_zhong_wan_cheng}
      onValueChange={chu_li_shu_zhi_bian_geng}
      step={bu_zhou}
    />
  )
})


const yang_shi = createStyle({
  slider: {
    flexShrink: 0,
    flexGrow: 1,
    // width: '100%',
    // maxWidth: 300,
    height: 40,
    // backgroundColor: '#eee',
  },
})
