import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const yun_xu_jin_du_lan_tiao_zhuan_2 = useSettingValue('common.allowProgressBarSeek')
  const ji_he_yun_xu_jin_du_lan_tiao_zhuan = (yun_xu_jin_du_lan_tiao_zhuan: boolean) => {
    updateSetting({ 'common.allowProgressBarSeek': yun_xu_jin_du_lan_tiao_zhuan })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={yun_xu_jin_du_lan_tiao_zhuan_2} label={fan_yi('setting_basic_allow_progress_bar_seek')} onChange={ji_he_yun_xu_jin_du_lan_tiao_zhuan} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})
