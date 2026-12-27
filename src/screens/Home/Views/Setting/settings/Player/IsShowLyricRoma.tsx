import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'
import { toggleRoma } from '@/core/lyric'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_xian_shi_ge_ci_bian_liang_roma_2 = useSettingValue('player.isShowLyricRoma')
  const ji_he_xian_shi_ge_ci_bian_liang_roma = (shi_fou_xian_shi_ge_ci_bian_liang_roma: boolean) => {
    updateSetting({ 'player.isShowLyricRoma': shi_fou_xian_shi_ge_ci_bian_liang_roma })
    void toggleRoma(shi_fou_xian_shi_ge_ci_bian_liang_roma)
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_xian_shi_ge_ci_bian_liang_roma_2} onChange={ji_he_xian_shi_ge_ci_bian_liang_roma} label={fan_yi('setting_play_show_roma')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})
