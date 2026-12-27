import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_xian_shi_zhuan_ji_ming_cheng_2 = useSettingValue('list.isShowAlbumName')
  const ji_he_xian_shi_zhuan_ji_ming_cheng = (shi_fou_xian_shi_zhuan_ji_ming_cheng: boolean) => {
    requestAnimationFrame(() => {
      updateSetting({ 'list.isShowAlbumName': shi_fou_xian_shi_zhuan_ji_ming_cheng })
    })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_xian_shi_zhuan_ji_ming_cheng_2} onChange={ji_he_xian_shi_zhuan_ji_ming_cheng} label={fan_yi('setting_list_show_album_name')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
    // marginBottom: 15,
  },
})

