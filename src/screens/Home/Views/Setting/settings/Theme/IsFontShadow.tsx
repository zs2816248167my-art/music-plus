import { memo } from 'react'
import { View } from 'react-native'

import CheckBoxItem from '../../components/CheckBoxItem'
import { createStyle } from '@/utils/tools'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_zi_ti_yin_ying_2 = useSettingValue('theme.fontShadow')
  const ji_he_shi_fou_zi_ti_yin_ying = (shi_fou_zi_ti_yin_ying: boolean) => {
    updateSetting({ 'theme.fontShadow': shi_fou_zi_ti_yin_ying })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_zi_ti_yin_ying_2} label={fan_yi('setting_basic_theme_font_shadow')} onChange={ji_he_shi_fou_zi_ti_yin_ying} />
    </View>
  )
})

const yang_shi = createStyle({
  content: {
    marginTop: 5,
    marginBottom: 15,
  },
})
