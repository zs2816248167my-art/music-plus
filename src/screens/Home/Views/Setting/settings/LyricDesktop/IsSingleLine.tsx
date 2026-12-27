import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'


import CheckBoxItem from '../../components/CheckBoxItem'
import { setDesktopLyricSingleLine } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_dan_ge_hang_2 = useSettingValue('desktopLyric.isSingleLine')
  const geng_xin = (shi_fou_dan_ge_hang: boolean) => {
    void setDesktopLyricSingleLine(shi_fou_dan_ge_hang).then(() => {
      updateSetting({ 'desktopLyric.isSingleLine': shi_fou_dan_ge_hang })
    })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_dan_ge_hang_2} onChange={geng_xin} label={fan_yi('setting_lyric_desktop_single_line')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
    marginBottom: 15,
  },
})
