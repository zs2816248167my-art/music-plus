import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'
import CheckBoxItem from '../../components/CheckBoxItem'
import { createStyle } from '@/utils/tools'

export default memo(() => {
  const fan_yi = useI18n()
  const yi_qi_yong = useSettingValue('player.isListeningStatsEnabled')
  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={yi_qi_yong} label={fan_yi('report_enable_stats')} onChange={shu_zhi => { updateSetting({ 'player.isListeningStatsEnabled': shu_zhi }) }} />
    </View>
  )
})

const yang_shi = createStyle({
  content: { marginTop: 5 },
})
