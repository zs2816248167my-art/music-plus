import { useState } from 'react'

import { View } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { useSettingValue } from '@/store/setting/hook'
import Slider, { type SliderProps } from '@/components/common/Slider'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import styles from './style'
import { setPlaybackRate, updateMetaData } from '@/plugins/player'
import { setPlaybackRate as setLyricPlaybackRate } from '@/core/lyric'
import ButtonPrimary from '@/components/common/ButtonPrimary'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'

const zui_xiao_shu_zhi = 60
const zui_da_shu_zhi = 200

export default () => {
  const zhu_ti = useTheme()
  const bo_fang_bei_su = Math.trunc(useSettingValue('player.playbackRate') * 100)
  const [bian_liang_slider_da_xiao, ji_he_bian_liang_slider_da_xiao] = useState(bo_fang_bei_su)
  const [shi_fou_hua_dong_zhong, ji_he_hua_dong_zhong] = useState(false)
  const fan_yi = useI18n()

  const chu_li_hua_dong_zhong_qi_shi: SliderProps['onSlidingStart'] = shu_zhi_3 => {
    ji_he_hua_dong_zhong(true)
  }
  const chu_li_shu_zhi_bian_geng: SliderProps['onValueChange'] = shu_zhi_2 => {
    shu_zhi_2 = Math.trunc(shu_zhi_2)
    ji_he_bian_liang_slider_da_xiao(shu_zhi_2)
    void setPlaybackRate(parseFloat((shu_zhi_2 / 100).toFixed(2)))
  }
  const chu_li_hua_dong_zhong_wan_cheng: SliderProps['onSlidingComplete'] = shu_zhi => {
    ji_he_hua_dong_zhong(false)
    shu_zhi = Math.trunc(shu_zhi)
    const bei_su = shu_zhi / 100
    void setLyricPlaybackRate(bei_su)
    void updateMetaData(playerState.musicInfo, playerState.isPlay, true) // 更新通知栏的播放速率
    if (bo_fang_bei_su == shu_zhi) return
    updateSetting({ 'player.playbackRate': bei_su })
  }
  const chu_li_chong_zhi = () => {
    if (settingState.setting['player.playbackRate'] == 1) return
    ji_he_bian_liang_slider_da_xiao(100)
    void setPlaybackRate(1).then(() => {
      void updateMetaData(playerState.musicInfo, playerState.isPlay, true) // 更新通知栏的播放速率
      void setLyricPlaybackRate(1)
    })
    updateSetting({ 'player.playbackRate': 1 })
  }

  return (
    <View style={styles.container}>
      <Text>{fan_yi('play_detail_setting_playback_rate')}</Text>
      <View style={styles.content}>
        <Text style={styles.label} color={zhu_ti['c-font-label']}>{`${((shi_fou_hua_dong_zhong ? bian_liang_slider_da_xiao : bo_fang_bei_su) / 100).toFixed(2)}x`}</Text>
        <Slider
          minimumValue={zui_xiao_shu_zhi}
          maximumValue={zui_da_shu_zhi}
          onSlidingComplete={chu_li_hua_dong_zhong_wan_cheng}
          onValueChange={chu_li_shu_zhi_bian_geng}
          onSlidingStart={chu_li_hua_dong_zhong_qi_shi}
          step={1}
          value={bo_fang_bei_su}
        />
      </View>
      <ButtonPrimary onPress={chu_li_chong_zhi}>{fan_yi('play_detail_setting_playback_rate_reset')}</ButtonPrimary>
    </View>
  )
}

