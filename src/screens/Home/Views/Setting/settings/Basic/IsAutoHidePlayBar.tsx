import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const zi_dong_yin_cang_bo_fang_lan_2 = useSettingValue('common.autoHidePlayBar')
  const ji_he_zi_dong_yin_cang_bo_fang_lan = (zi_dong_yin_cang_bo_fang_lan: boolean) => {
    updateSetting({ 'common.autoHidePlayBar': zi_dong_yin_cang_bo_fang_lan })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={zi_dong_yin_cang_bo_fang_lan_2} label={fan_yi('setting_basic_auto_hide_play_bar')} onChange={ji_he_zi_dong_yin_cang_bo_fang_lan} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
    // marginBottom: 15,
  },
})
