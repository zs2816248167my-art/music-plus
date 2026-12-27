import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const bian_liang_startup_zi_dong_bo_fang_2 = useSettingValue('player.startupAutoPlay')
  const ji_he_bian_liang_startup_zi_dong_bo_fang = (bian_liang_startup_zi_dong_bo_fang: boolean) => {
    updateSetting({ 'player.startupAutoPlay': bian_liang_startup_zi_dong_bo_fang })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={bian_liang_startup_zi_dong_bo_fang_2} label={fan_yi('setting_basic_startup_auto_play')} onChange={ji_he_bian_liang_startup_zi_dong_bo_fang} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
    // marginBottom: 15,
  },
})
