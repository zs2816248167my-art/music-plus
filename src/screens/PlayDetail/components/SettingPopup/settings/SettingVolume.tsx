import { useState } from 'react'

import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { useSettingValue } from '@/store/setting/hook'
import Slider, { type SliderProps } from '@/components/common/Slider'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import styles from './style'
import { setVolume } from '@/plugins/player'


const Volume = () => {
  const zhu_ti = useTheme()
  const yin_liang = Math.trunc(useSettingValue('player.volume') * 100)
  const [bian_liang_slider_da_xiao, ji_he_bian_liang_slider_da_xiao] = useState(yin_liang)
  const [shi_fou_hua_dong_zhong, ji_he_hua_dong_zhong] = useState(false)
  const fan_yi = useI18n()

  const chu_li_hua_dong_zhong_qi_shi: SliderProps['onSlidingStart'] = shu_zhi_3 => {
    ji_he_hua_dong_zhong(true)
  }
  const chu_li_shu_zhi_bian_geng: SliderProps['onValueChange'] = shu_zhi_2 => {
    shu_zhi_2 = Math.trunc(shu_zhi_2)
    ji_he_bian_liang_slider_da_xiao(shu_zhi_2)
    void setVolume(shu_zhi_2 / 100)
  }
  const chu_li_hua_dong_zhong_wan_cheng: SliderProps['onSlidingComplete'] = shu_zhi => {
    ji_he_hua_dong_zhong(false)
    shu_zhi = Math.trunc(shu_zhi)
    if (yin_liang == shu_zhi) return
    updateSetting({ 'player.volume': shu_zhi / 100 })
  }

  return (
    <View style={styles.container}>
      <Text>{fan_yi('play_detail_setting_volume')}</Text>
      <View style={styles.content}>
        <Text style={styles.label} color={zhu_ti['c-font-label']}>{shi_fou_hua_dong_zhong ? bian_liang_slider_da_xiao : yin_liang}</Text>
        <Slider
          minimumValue={0}
          maximumValue={100}
          onSlidingComplete={chu_li_hua_dong_zhong_wan_cheng}
          onValueChange={chu_li_shu_zhi_bian_geng}
          onSlidingStart={chu_li_hua_dong_zhong_qi_shi}
          step={1}
          value={yin_liang}
        />
      </View>
    </View>
  )
}

export default Volume
