import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const xian_shi_fan_hui_an_niu_2 = useSettingValue('common.showBackBtn')
  const ji_he_xian_shi_fan_hui_an_niu = (xian_shi_fan_hui_an_niu: boolean) => {
    updateSetting({ 'common.showBackBtn': xian_shi_fan_hui_an_niu })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={xian_shi_fan_hui_an_niu_2} label={fan_yi('setting_basic_show_back_btn')} onChange={ji_he_xian_shi_fan_hui_an_niu} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})
