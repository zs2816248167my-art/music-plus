
import { memo } from 'react'

import Slider, { type SliderProps } from '@react-native-community/slider'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'

export type {
  SliderProps,
}

export default memo(({ value: shu_zhi, minimumValue: bian_liang_minimum_shu_zhi, maximumValue: bian_liang_maximum_shu_zhi, onSlidingStart: xiang_ying_hua_dong_zhong_qi_shi, onSlidingComplete: xiang_ying_hua_dong_zhong_wan_cheng, onValueChange: xiang_ying_shu_zhi_bian_geng, step: bu_zhou }: SliderProps) => {
  const zhu_ti = useTheme()

  return (
    <Slider
      value={shu_zhi}
      style={yang_shi.slider}
      minimumValue={bian_liang_minimum_shu_zhi}
      maximumValue={bian_liang_maximum_shu_zhi}
      minimumTrackTintColor={zhu_ti['c-button-background-active']}
      maximumTrackTintColor={zhu_ti['c-button-background']}
      thumbTintColor={zhu_ti['c-primary-light-100']}
      onSlidingStart={xiang_ying_hua_dong_zhong_qi_shi}
      onSlidingComplete={xiang_ying_hua_dong_zhong_wan_cheng}
      onValueChange={xiang_ying_shu_zhi_bian_geng}
      step={bu_zhou}
    />
  )
})


const yang_shi = createStyle({
  slider: {
    flexShrink: 0,
    flexGrow: 1,
    // width: '100%',
    maxWidth: 300,
    height: 40,
    marginTop: -6,
  },
})
