import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle, toast } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_qi_yong_yin_pin_bian_liang_offload_2 = useSettingValue('player.isEnableAudioOffload')
  const ji_he_chu_li_yin_pin_ju_jiao = (shi_fou_qi_yong_yin_pin_bian_liang_offload: boolean) => {
    updateSetting({ 'player.isEnableAudioOffload': shi_fou_qi_yong_yin_pin_bian_liang_offload })
    toast(fan_yi('setting_play_handle_audio_focus_tip'))
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem
        check={shi_fou_qi_yong_yin_pin_bian_liang_offload_2}
        onChange={ji_he_chu_li_yin_pin_ju_jiao}
        helpDesc={fan_yi('setting_play_audio_offload_tip')}
        label={fan_yi('setting_play_audio_offload')}
      />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})

