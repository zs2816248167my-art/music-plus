import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const bian_liang_startup_tui_ru_bo_2 = useSettingValue('player.startupPushPlayDetailScreen')
  const ji_he_bian_liang_startup_tui = (bian_liang_startup_tui_ru_bo: boolean) => {
    updateSetting({ 'player.startupPushPlayDetailScreen': bian_liang_startup_tui_ru_bo })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={bian_liang_startup_tui_ru_bo_2} label={fan_yi('setting_basic_startup_push_play_detail_screen')} onChange={ji_he_bian_liang_startup_tui} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
    // marginBottom: 15,
  },
})
