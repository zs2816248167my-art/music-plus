import { init as initLyricPlayer, toggleTranslation, toggleRoma, play, pause, stop, setLyric, setPlaybackRate } from '@/core/lyric'
import { updateSetting } from '@/core/common'
import { onDesktopLyricPositionChange, showDesktopLyric, onLyricLinePlay, showRemoteLyric } from '@/core/desktopLyric'
import playerState from '@/store/player/state'
import { updateNowPlayingTitles } from '@/plugins/player/utils'
import { setLastLyric } from '@/core/player/playInfo'

const geng_xin_yuan_cheng_ge_ci = async(ge_ci?: string) => {
  setLastLyric(ge_ci)
  if (ge_ci == null) {
    void updateNowPlayingTitles({
      title: playerState.musicInfo.name,
      artist: playerState.musicInfo.singer ?? '',
      album: playerState.musicInfo.album ?? '',
    })
  } else {
    void updateNowPlayingTitles({
      title: ge_ci,
      artist: `${playerState.musicInfo.name}${playerState.musicInfo.singer ? ` - ${playerState.musicInfo.singer}` : ''}`,
      album: playerState.musicInfo.album ?? '',
    })
  }
}

export default async(she_zhi: LX.AppSetting) => {
  await initLyricPlayer()
  await Promise.all([
    setPlaybackRate(she_zhi['player.playbackRate']),
    toggleTranslation(she_zhi['player.isShowLyricTranslation']),
    toggleRoma(she_zhi['player.isShowLyricRoma']),
  ])

  if (she_zhi['desktopLyric.enable']) {
    showDesktopLyric().catch(() => {
      updateSetting({ 'desktopLyric.enable': false })
    })
  }
  if (she_zhi['player.isShowBluetoothLyric']) {
    showRemoteLyric(true).catch(() => {
      updateSetting({ 'player.isShowBluetoothLyric': false })
    })
  }
  onDesktopLyricPositionChange(wei_zhi => {
    updateSetting({
      'desktopLyric.position.x': wei_zhi.x,
      'desktopLyric.position.y': wei_zhi.y,
    })
  })
  onLyricLinePlay(({ text: wen_ben, extendedLyrics: bian_liang_extended_ge_ci }) => {
    if (!wen_ben && !playerState.isPlay) {
      void geng_xin_yuan_cheng_ge_ci()
    } else {
      void geng_xin_yuan_cheng_ge_ci(wen_ben)
    }
  })


  global.app_event.on('play', play)
  global.app_event.on('pause', pause)
  global.app_event.on('stop', stop)
  global.app_event.on('error', pause)
  global.app_event.on('musicToggled', stop)
  global.app_event.on('lyricUpdated', setLyric)
}
