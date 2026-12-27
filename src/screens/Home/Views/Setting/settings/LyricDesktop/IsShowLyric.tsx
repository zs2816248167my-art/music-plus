import { memo, useRef } from 'react'
import { View } from 'react-native'

import CheckBoxItem from '../../components/CheckBoxItem'

import { createStyle } from '@/utils/tools'

import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import DesktopLyricEnable, { type DesktopLyricEnableType } from '@/components/DesktopLyricEnable'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_qi_yong_2 = useSettingValue('desktopLyric.enable')
  // const setIsShowDesktopLyric = useDispatch('common', 'setIsShowDesktopLyric')
  const zhuo_mian_ge_ci_qi_yong_yin_yong = useRef<DesktopLyricEnableType>(null)

  const chu_li_bian_geng_qi_yong_zhuo_mian_ge_ci = async(shi_fou_qi_yong: boolean) => {
    zhuo_mian_ge_ci_qi_yong_yin_yong.current?.setEnabled(shi_fou_qi_yong)
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_qi_yong_2} onChange={(qi_yong) => { void chu_li_bian_geng_qi_yong_zhuo_mian_ge_ci(qi_yong) }} label={fan_yi('setting_lyric_desktop_enable')} />
      <DesktopLyricEnable ref={zhuo_mian_ge_ci_qi_yong_yin_yong} />
    </View>
  )
})

const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})
