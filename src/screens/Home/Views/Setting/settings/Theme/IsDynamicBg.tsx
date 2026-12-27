import { memo } from 'react'
import { View } from 'react-native'

import CheckBoxItem from '../../components/CheckBoxItem'
import { createStyle } from '@/utils/tools'
import { useI18n } from '@/lang'
import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_bian_liang_dynamic_bei_jing_2 = useSettingValue('theme.dynamicBg')
  const ji_he_shi_fou_bian_liang_dynamic_bei_jing = (shi_fou_bian_liang_dynamic_bei_jing: boolean) => {
    updateSetting({ 'theme.dynamicBg': shi_fou_bian_liang_dynamic_bei_jing })
  }


  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_bian_liang_dynamic_bei_jing_2} label={fan_yi('setting_basic_theme_dynamic_bg')} onChange={ji_he_shi_fou_bian_liang_dynamic_bei_jing} />
    </View>
  )
})

const yang_shi = createStyle({
  content: {
    marginTop: 5,
    // marginBottom: 15,
  },
})
