import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_bao_cun_bo_fang_shi_jian_2 = useSettingValue('player.isSavePlayTime')
  const ji_he_bao_cun_bo_fang_shi_jian = (shi_fou_bao_cun_bo_fang_shi_jian: boolean) => {
    updateSetting({ 'player.isSavePlayTime': shi_fou_bao_cun_bo_fang_shi_jian })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_bao_cun_bo_fang_shi_jian_2} label={fan_yi('setting_player_save_play_time')} onChange={ji_he_bao_cun_bo_fang_shi_jian} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})
