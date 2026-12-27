import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_xian_shi_chang_2 = useSettingValue('list.isShowInterval')
  const ji_he_xian_shi_chang = (shi_fou_xian_shi_chang: boolean) => {
    requestAnimationFrame(() => {
      updateSetting({ 'list.isShowInterval': shi_fou_xian_shi_chang })
    })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_xian_shi_chang_2} onChange={ji_he_xian_shi_chang} label={fan_yi('setting_list_show interval')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
    marginBottom: 15,
  },
})

