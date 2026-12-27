import { memo, useCallback, useState } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import Slider, { type SliderProps } from '../../components/Slider'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { setDesktopLyricTextSize } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'


export default memo(() => {
  const fan_yi = useI18n()
  const zi_ti_da_xiao = useSettingValue('desktopLyric.style.fontSize')
  const zhu_ti = useTheme()
  const [bian_liang_slider_da_xiao, ji_he_bian_liang_slider_da_xiao] = useState(zi_ti_da_xiao)
  const [shi_fou_hua_dong_zhong, ji_he_hua_dong_zhong] = useState(false)
  const chu_li_hua_dong_zhong_qi_shi = useCallback<NonNullable<SliderProps['onSlidingStart']>>(() => {
    ji_he_hua_dong_zhong(true)
  }, [])
  const chu_li_shu_zhi_bian_geng = useCallback<NonNullable<SliderProps['onValueChange']>>(shu_zhi_2 => {
    ji_he_bian_liang_slider_da_xiao(shu_zhi_2)
  }, [])
  const chu_li_hua_dong_zhong_wan_cheng = useCallback<NonNullable<SliderProps['onSlidingComplete']>>(shu_zhi => {
    if (zi_ti_da_xiao == shu_zhi) return
    void setDesktopLyricTextSize(shu_zhi).then(() => {
      updateSetting({ 'desktopLyric.style.fontSize': shu_zhi })
    }).finally(() => {
      ji_he_hua_dong_zhong(false)
    })
  }, [zi_ti_da_xiao])

  return (
    <SubTitle title={fan_yi('setting_lyric_desktop_text_size')}>
      <View style={yang_shi.content}>
        <Text style={{ color: zhu_ti['c-primary-font'] }}>{shi_fou_hua_dong_zhong ? bian_liang_slider_da_xiao : zi_ti_da_xiao}</Text>
        <Slider
          minimumValue={100}
          maximumValue={500}
          onSlidingComplete={chu_li_hua_dong_zhong_wan_cheng}
          onValueChange={chu_li_shu_zhi_bian_geng}
          onSlidingStart={chu_li_hua_dong_zhong_qi_shi}
          step={2}
          value={zi_ti_da_xiao}
        />
      </View>
    </SubTitle>
  )
})

const yang_shi = createStyle({
  content: {
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
})
