import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_xian_shi_tong_zhi_tu_pian_2 = useSettingValue('player.isShowNotificationImage')
  const ji_he_xian_shi_tong_zhi_tu_pian = (shi_fou_xian_shi_tong_zhi_tu_pian: boolean) => {
    updateSetting({ 'player.isShowNotificationImage': shi_fou_xian_shi_tong_zhi_tu_pian })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_xian_shi_tong_zhi_tu_pian_2} onChange={ji_he_xian_shi_tong_zhi_tu_pian} label={fan_yi('setting_play_show_notification_image')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})

