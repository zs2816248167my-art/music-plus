import { playNext, setMusicUrl } from '@/core/player/player'
import { setStatusText } from '@/core/player/playStatus'
import { getPosition, isEmpty, setStop } from '@/plugins/player'
import { isActive } from '@/utils/tools'
import BackgroundTimer from 'react-native-background-timer'
import playerState from '@/store/player/state'
import { setNowPlayTime } from '@/core/player/progress'
import { withPlaybackTimeout } from '@/core/player/urlResolver'
import { markFirstSound } from '@/core/player/ttfs'


export default () => {
  let chong_shi_shu_zi = 0
  let bian_liang_recovery_xuan_qu: typeof playerState.playMusicInfo | null = null

  let jia_zai_zhong_chao_shi: number | null = null
  let yan_chi_xia_yi_chao_shi: number | null = null
  const qi_shi_jia_zai_zhong_chao_shi = () => {
    qing_kong_jia_zai_zhong_chao_shi()
    const xuan_qu_2 = playerState.playMusicInfo
    jia_zai_zhong_chao_shi = BackgroundTimer.setTimeout(() => {
      jia_zai_zhong_chao_shi = null
      if (playerState.playMusicInfo !== xuan_qu_2) return
      chu_li_cuo_wu()
    }, 25000)
  }
  const qing_kong_jia_zai_zhong_chao_shi = () => {
    if (!jia_zai_zhong_chao_shi) return
    // console.log('clear load timeout')
    BackgroundTimer.clearTimeout(jia_zai_zhong_chao_shi)
    jia_zai_zhong_chao_shi = null
  }

  const qing_kong_yan_chi_xia_yi_chao_shi = () => {
    // console.log(this.delayNextTimeout)
    if (!yan_chi_xia_yi_chao_shi) return
    BackgroundTimer.clearTimeout(yan_chi_xia_yi_chao_shi)
    yan_chi_xia_yi_chao_shi = null
  }
  const tian_jia_yan_chi_xia_yi_chao_shi = () => {
    qing_kong_yan_chi_xia_yi_chao_shi()
    yan_chi_xia_yi_chao_shi = BackgroundTimer.setTimeout(() => {
      if (global.lx.isPlayedStop) {
        setStatusText('')
        return
      }
      void playNext(true)
    }, 5000)
  }

  const chu_li_bian_liang_loadstart = () => {
    console.log('handleLoadstart', playerState.isPlay)
    if (global.lx.isPlayedStop || !playerState.playMusicInfo.musicInfo) return
    qi_shi_jia_zai_zhong_chao_shi()
    setStatusText(global.i18n.t('player__loading'))
  }

  // const handleLoadeddata = () => {
  //   setStatusText(global.i18n.t('player__loading'))
  // }

  // const handleCanplay = () => {
  //   setStatusText('')
  // }

  const chu_li_bo_fang_zhong = () => {
    setStatusText('')
    qing_kong_jia_zai_zhong_chao_shi()
    qing_kong_yan_chi_xia_yi_chao_shi()
    const yin_yue_xin_xi_2 = playerState.playMusicInfo.musicInfo
    if (yin_yue_xin_xi_2) markFirstSound(yin_yue_xin_xi_2)
  }

  const chu_li_bian_liang_empied = () => {
    qing_kong_yan_chi_xia_yi_chao_shi()
    qing_kong_jia_zai_zhong_chao_shi()
  }

  const chu_li_bian_liang_wating = () => {
    if (global.lx.isPlayedStop || !playerState.playMusicInfo.musicInfo) return
    setStatusText(global.i18n.t('player__buffering'))
    if (!jia_zai_zhong_chao_shi) qi_shi_jia_zai_zhong_chao_shi()
  }

  const chu_li_cuo_wu = () => {
    if (!playerState.musicInfo.id) return
    // Native error + track-load rejection can report the same failure twice.
    if (bian_liang_recovery_xuan_qu === playerState.playMusicInfo || global.lx.gettingUrlId) return
    qing_kong_jia_zai_zhong_chao_shi()
    if (global.lx.isPlayedStop) return
    const bo_fang_zhong = playerState.playMusicInfo.musicInfo
    const bian_liang_original = bo_fang_zhong && ('progress' in bo_fang_zhong ? bo_fang_zhong.metadata.musicInfo : bo_fang_zhong)
    // Online attempts are bounded by the resolver's per-source budget. Keep
    // the original two retries for local-file/tag resolution.
    if (bo_fang_zhong && bian_liang_original && (bian_liang_original.source != 'local' || bian_liang_original.meta.toggleMusicInfo != null || chong_shi_shu_zi < 2)) {
      const xuan_qu = playerState.playMusicInfo
      const yin_yue_xin_xi = xuan_qu.musicInfo!
      const qie_huan_lai_yuan = bian_liang_original.meta.toggleMusicInfo
      const shi_fou_dang_qian = () => playerState.playMusicInfo === xuan_qu &&
        bian_liang_original.meta.toggleMusicInfo === qie_huan_lai_yuan && !global.lx.isPlayedStop
      bian_liang_recovery_xuan_qu = xuan_qu
      chong_shi_shu_zi++
      void withPlaybackTimeout(getPosition(), 1000).then((wei_zhi) => {
        if (shi_fou_dang_qian() && Number.isFinite(wei_zhi) && wei_zhi >= 0) setNowPlayTime(wei_zhi)
      }).catch(() => {
        // Position lookup must not block recovery if the native player failed.
      }).finally(() => {
        if (bian_liang_recovery_xuan_qu === xuan_qu) bian_liang_recovery_xuan_qu = null
        if (!shi_fou_dang_qian()) return
        setMusicUrl(yin_yue_xin_xi, true)
      })
      return
    }
    if (!isEmpty()) void setStop()

    if (isActive()) {
      setStatusText(global.i18n.t('player__error'))
      setTimeout(tian_jia_yan_chi_xia_yi_chao_shi)
    } else {
      console.warn('error skip to next')
      void playNext(true)
    }
  }

  const chu_li_ji_he_bo_fang_xin_xi = () => {
    chong_shi_shu_zi = 0
    bian_liang_recovery_xuan_qu = null
    qing_kong_yan_chi_xia_yi_chao_shi()
    qing_kong_jia_zai_zhong_chao_shi()
  }

  // const handlePlayedStop = () => {
  //   clearDelayNextTimeout()
  //   clearLoadingTimeout()
  // }


  global.app_event.on('playerLoadstart', chu_li_bian_liang_loadstart)
  // global.app_event.on('playerLoadeddata', handleLoadeddata)
  // global.app_event.on('playerCanplay', handleCanplay)
  global.app_event.on('playerPlaying', chu_li_bo_fang_zhong)
  global.app_event.on('playerWaiting', chu_li_bian_liang_wating)
  global.app_event.on('playerEmptied', chu_li_bian_liang_empied)
  global.app_event.on('playerError', chu_li_cuo_wu)
  global.app_event.on('musicToggled', chu_li_ji_he_bo_fang_xin_xi)
  global.app_event.on('stop', chu_li_ji_he_bo_fang_xin_xi)
}
