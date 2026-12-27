import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_xian_shi_li_shi_sou_suo_2 = useSettingValue('search.isShowHistorySearch')
  const chu_li_geng_xin = (shi_fou_xian_shi_li_shi_sou_suo: boolean) => {
    updateSetting({ 'search.isShowHistorySearch': shi_fou_xian_shi_li_shi_sou_suo })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_xian_shi_li_shi_sou_suo_2} onChange={chu_li_geng_xin} label={fan_yi('setting_search_show_history_search')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
    marginBottom: 15,
  },
})

