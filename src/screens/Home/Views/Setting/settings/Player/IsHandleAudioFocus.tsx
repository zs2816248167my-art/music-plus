import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle, toast } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_chu_li_yin_pin_ju_jiao_2 = useSettingValue('player.isHandleAudioFocus')
  const ji_he_chu_li_yin_pin_ju_jiao = (shi_fou_chu_li_yin_pin_ju_jiao: boolean) => {
    updateSetting({ 'player.isHandleAudioFocus': shi_fou_chu_li_yin_pin_ju_jiao })
    toast(fan_yi('setting_play_handle_audio_focus_tip'))
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_chu_li_yin_pin_ju_jiao_2} onChange={ji_he_chu_li_yin_pin_ju_jiao} label={fan_yi('setting_play_handle_audio_focus')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})

