import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shu_zhi = useSettingValue('common.alwaysKeepStatusbarHeight')
  const geng_xin = (bian_liang_always_bao_liu_bian: boolean) => {
    updateSetting({ 'common.alwaysKeepStatusbarHeight': bian_liang_always_bao_liu_bian })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem
        check={shu_zhi}
        label={fan_yi('setting_basic_always_keep_statusbar_height')}
        helpDesc={fan_yi('setting_basic_always_keep_statusbar_height_tip')}
        onChange={geng_xin} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
    marginBottom: 15,
  },
})
