import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const bian_liang_home_ye_ma_gun_dong_2 = useSettingValue('common.homePageScroll')
  const ji_he_bian_liang_home_ye_ma_gun_dong = (bian_liang_home_ye_ma_gun_dong: boolean) => {
    updateSetting({ 'common.homePageScroll': bian_liang_home_ye_ma_gun_dong })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={bian_liang_home_ye_ma_gun_dong_2} label={fan_yi('setting_basic_home_page_scroll')} onChange={ji_he_bian_liang_home_ye_ma_gun_dong} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})
