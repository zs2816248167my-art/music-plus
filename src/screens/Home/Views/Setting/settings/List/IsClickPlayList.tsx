import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_dian_ji_bo_fang_lie_biao_2 = useSettingValue('list.isClickPlayList')
  const ji_he_dian_ji_bo_fang_lie_biao = (shi_fou_dian_ji_bo_fang_lie_biao: boolean) => {
    updateSetting({ 'list.isClickPlayList': shi_fou_dian_ji_bo_fang_lie_biao })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_dian_ji_bo_fang_lie_biao_2} onChange={ji_he_dian_ji_bo_fang_lie_biao} label={fan_yi('setting_list_click_action')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
    // marginBottom: 15,
  },
})

