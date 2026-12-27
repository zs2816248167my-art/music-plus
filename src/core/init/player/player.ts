import { addPlayedList, clearPlayedList } from '@/core/player/playedList'
import { pause, playNext } from '@/core/player/player'
import { setStatusText, setIsPlay } from '@/core/player/playStatus'
// import { resetPlayerMusicInfo } from '@/core/player/playInfo'
import { setStop } from '@/plugins/player'
import { delayUpdateMusicInfo } from '@/plugins/player/playList'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'


export default async(she_zhi_2: LX.AppSetting) => {
  const ji_he_bo_fang_zhuang_tai = () => {
    setIsPlay(true)
  }
  const ji_he_zan_ting_zhuang_tai = () => {
    setIsPlay(false)
    if (global.lx.isPlayedStop) void pause()
  }

  const chu_li_yi_jie_shu = () => {
    // setTimeout(() => {
    if (global.lx.isPlayedStop) {
      setStatusText(global.i18n.t('player__end'))
      return
    }
    // resetPlayerMusicInfo()
    // global.app_event.stop()
    global.app_event.setProgress(0)
    setStatusText(global.i18n.t('player__end'))
    void playNext(true)
    // })
  }

  const ji_he_ting_zhi_zhuang_tai = () => {
    setIsPlay(false)
    setStatusText('')
    void setStop()
  }

  const geng_xin_tu_pian = () => {
    if (!settingState.setting['player.isShowNotificationImage']) return
    if (playerState.playMusicInfo.musicInfo && playerState.musicInfo.pic) {
      delayUpdateMusicInfo(playerState.musicInfo)
    }
  }

  const chu_li_pei_zhi_yi_geng_xin: typeof global.state_event.configUpdated = (jian_ming_zu, she_zhi) => {
    if (jian_ming_zu.includes('player.togglePlayMethod')) {
      const xin_shu_zhi = she_zhi['player.togglePlayMethod']
      if (playerState.playedList.length) clearPlayedList()
      const bo_fang_yin_yue_xin_xi = playerState.playMusicInfo
      if (xin_shu_zhi == 'random' && bo_fang_yin_yue_xin_xi.musicInfo && !bo_fang_yin_yue_xin_xi.isTempPlay) addPlayedList({ ...(bo_fang_yin_yue_xin_xi as LX.Player.PlayMusicInfo) })
    }
  }


  global.app_event.on('play', ji_he_bo_fang_zhuang_tai)
  global.app_event.on('pause', ji_he_zan_ting_zhuang_tai)
  global.app_event.on('error', ji_he_zan_ting_zhuang_tai)
  global.app_event.on('stop', ji_he_ting_zhi_zhuang_tai)
  global.app_event.on('playerEnded', chu_li_yi_jie_shu)
  global.app_event.on('picUpdated', geng_xin_tu_pian)
  global.state_event.on('configUpdated', chu_li_pei_zhi_yi_geng_xin)
}
