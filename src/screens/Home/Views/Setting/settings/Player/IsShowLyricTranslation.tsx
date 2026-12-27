import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'
import { toggleTranslation } from '@/core/lyric'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_xian_shi_ge_ci_fan_yi_2 = useSettingValue('player.isShowLyricTranslation')
  const ji_he_xian_shi_ge_ci_fan_yi = (shi_fou_xian_shi_ge_ci_fan_yi: boolean) => {
    updateSetting({ 'player.isShowLyricTranslation': shi_fou_xian_shi_ge_ci_fan_yi })
    void toggleTranslation(shi_fou_xian_shi_ge_ci_fan_yi)
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_xian_shi_ge_ci_fan_yi_2} onChange={ji_he_xian_shi_ge_ci_fan_yi} label={fan_yi('setting_play_show_translation')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})
