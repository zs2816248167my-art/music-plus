import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle, remoteLyricTip } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'
import { updateNowPlayingTitles } from '@/plugins/player/utils'
import playerState from '@/store/player/state'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_xian_shi_bian_liang_2 = useSettingValue('player.isShowBluetoothFullLyric')
  const ji_he_xian_shi_bian_liang = async(shi_fou_xian_shi_bian_liang: boolean) => {
    if (shi_fou_xian_shi_bian_liang) await remoteLyricTip()
    updateSetting({ 'player.isShowBluetoothFullLyric': shi_fou_xian_shi_bian_liang })
    if (shi_fou_xian_shi_bian_liang && playerState.musicInfo.lrc) {
      void updateNowPlayingTitles({
        lyric: playerState.musicInfo.lrc,
      })
    }
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_xian_shi_bian_liang_2} onChange={ji_he_xian_shi_bian_liang} label={fan_yi('setting_play_show_bluetooth_full_lyric')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})

