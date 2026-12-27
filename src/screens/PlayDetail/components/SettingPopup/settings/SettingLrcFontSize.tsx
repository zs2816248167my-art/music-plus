import { useState } from 'react'

import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { useSettingValue } from '@/store/setting/hook'
import Slider, { type SliderProps } from '@/components/common/Slider'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import styles from './style'


const LrcFontSize = ({ direction: bian_liang_direction, native: bian_liang_native = false }: {
  direction: 'horizontal' | 'vertical'
  native?: boolean
}) => {
  const zhu_ti = useTheme()
  const she_zhi_jian_ming = bian_liang_native ? 'player.lyricFontSize' : bian_liang_direction == 'horizontal' ? 'playDetail.horizontal.style.lrcFontSize' : 'playDetail.vertical.style.lrcFontSize'
  const ge_ci_zi_ti_da_xiao = useSettingValue(she_zhi_jian_ming)
  const [bian_liang_slider_da_xiao, ji_he_bian_liang_slider_da_xiao] = useState(ge_ci_zi_ti_da_xiao)
  const [shi_fou_hua_dong_zhong, ji_he_hua_dong_zhong] = useState(false)
  const fan_yi = useI18n()

  const chu_li_hua_dong_zhong_qi_shi: SliderProps['onSlidingStart'] = shu_zhi_3 => {
    ji_he_hua_dong_zhong(true)
  }
  const chu_li_shu_zhi_bian_geng: SliderProps['onValueChange'] = shu_zhi_2 => {
    ji_he_bian_liang_slider_da_xiao(shu_zhi_2)
  }
  const chu_li_hua_dong_zhong_wan_cheng: SliderProps['onSlidingComplete'] = shu_zhi => {
    ji_he_hua_dong_zhong(false)
    if (ge_ci_zi_ti_da_xiao == shu_zhi) return
    updateSetting({ [she_zhi_jian_ming]: shu_zhi })
  }

  return (
    <View style={styles.container}>
      <Text>{fan_yi('play_detail_setting_lrc_font_size')}</Text>
      <View style={styles.content}>
        <Text style={styles.label} color={zhu_ti['c-font-label']}>{shi_fou_hua_dong_zhong ? bian_liang_slider_da_xiao : ge_ci_zi_ti_da_xiao}</Text>
        <Slider
          minimumValue={bian_liang_native ? 16 : 100}
          maximumValue={bian_liang_native ? 56 : 300}
          onSlidingComplete={chu_li_hua_dong_zhong_wan_cheng}
          onValueChange={chu_li_shu_zhi_bian_geng}
          onSlidingStart={chu_li_hua_dong_zhong_qi_shi}
          step={bian_liang_native ? 1 : 2}
          value={ge_ci_zi_ti_da_xiao}
        />
      </View>
    </View>
  )
}

export default LrcFontSize
