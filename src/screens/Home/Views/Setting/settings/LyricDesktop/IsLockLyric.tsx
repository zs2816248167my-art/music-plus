import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'


import CheckBoxItem from '../../components/CheckBoxItem'
import { toggleDesktopLyricLock } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_suo_2 = useSettingValue('desktopLyric.isLock')
  const ji_he_suo = (shi_fou_suo: boolean) => {
    void toggleDesktopLyricLock(shi_fou_suo).then(() => {
      updateSetting({ 'desktopLyric.isLock': shi_fou_suo })
    })
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_suo_2} onChange={ji_he_suo} label={fan_yi('setting_lyric_desktop_lock')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})
