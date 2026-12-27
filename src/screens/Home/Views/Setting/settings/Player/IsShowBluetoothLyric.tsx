import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle, remoteLyricTip } from '@/utils/tools'
import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'


import CheckBoxItem from '../../components/CheckBoxItem'
import { showRemoteLyric } from '@/core/desktopLyric'
import { setLastLyric } from '@/core/player/playInfo'
import { updateNowPlayingTitles } from '@/plugins/player/utils'
import playerState from '@/store/player/state'

export default memo(() => {
  const fan_yi = useI18n()
  const shi_fou_xian_shi_bian_liang_bluetooth_ge_ci_2 = useSettingValue('player.isShowBluetoothLyric')
  const ji_he_xian_shi_bian_liang_bluetooth_ge_ci = async(shi_fou_xian_shi_bian_liang_bluetooth_ge_ci: boolean) => {
    if (shi_fou_xian_shi_bian_liang_bluetooth_ge_ci) {
      await remoteLyricTip()
    }
    updateSetting({ 'player.isShowBluetoothLyric': shi_fou_xian_shi_bian_liang_bluetooth_ge_ci })
    void showRemoteLyric(shi_fou_xian_shi_bian_liang_bluetooth_ge_ci)
    if (!shi_fou_xian_shi_bian_liang_bluetooth_ge_ci) {
      setLastLyric()
      void updateNowPlayingTitles({
        title: playerState.musicInfo.name,
        artist: playerState.musicInfo.singer ?? '',
        album: playerState.musicInfo.album ?? '',
      })
    }
  }

  return (
    <View style={yang_shi.content}>
      <CheckBoxItem check={shi_fou_xian_shi_bian_liang_bluetooth_ge_ci_2} onChange={ji_he_xian_shi_bian_liang_bluetooth_ge_ci} label={fan_yi('setting_play_show_bluetooth_lyric')} />
    </View>
  )
})


const yang_shi = createStyle({
  content: {
    marginTop: 5,
  },
})

