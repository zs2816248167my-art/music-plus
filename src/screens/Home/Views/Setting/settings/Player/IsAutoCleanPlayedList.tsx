import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_zi_dong_qing_li_yi_bo_fang_lie_biao_2 = useSettingValue('player.isAutoCleanPlayedList')
  const ji_he_zi_dong_qing_li_yi_bo_fang_lie_biao = (shi_fou_zi_dong_qing_li_yi_bo_fang_lie_biao: boolean) => {
    updateSetting({ 'player.isAutoCleanPlayedList': shi_fou_zi_dong_qing_li_yi_bo_fang_lie_biao })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem
        check={shi_fou_zi_dong_qing_li_yi_bo_fang_lie_biao_2}
        onChange={ji_he_zi_dong_qing_li_yi_bo_fang_lie_biao}
        helpDesc={fan_yi('setting_play_auto_clean_played_list_tip')}
        label={fan_yi('setting_play_auto_clean_played_list')}
      />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})

