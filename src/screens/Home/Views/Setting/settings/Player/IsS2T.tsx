import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_bian_liang_s2t_2 = useSettingValue('player.isS2t')
  const ji_he_wen_ben_2_fan_yi = (shi_fou_bian_liang_s2t: boolean) => {
    updateSetting({ 'player.isS2t': shi_fou_bian_liang_s2t })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_bian_liang_s2t_2} onChange={ji_he_wen_ben_2_fan_yi} label={fan_yi('setting_play_s2t')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})

