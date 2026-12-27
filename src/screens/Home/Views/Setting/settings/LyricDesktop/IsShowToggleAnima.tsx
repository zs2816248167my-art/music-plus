import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'


import CheckBoxItem from '../../components/CheckBoxItem'
import { setShowDesktopLyricToggleAnima } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const fan_yi = useI18n()
  const xian_shi_qie_huan_bian_liang_anima_2 = useSettingValue('desktopLyric.showToggleAnima')
  const geng_xin = (xian_shi_qie_huan_bian_liang_anima: boolean) => {
    void setShowDesktopLyricToggleAnima(xian_shi_qie_huan_bian_liang_anima).then(() => {
      updateSetting({ 'desktopLyric.showToggleAnima': xian_shi_qie_huan_bian_liang_anima })
    })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={xian_shi_qie_huan_bian_liang_anima_2} onChange={geng_xin} label={fan_yi('setting_lyric_desktop_toggle_anima')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})
