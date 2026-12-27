import { updateListMusics } from '@/core/list'
import { setMaxplayTime, setNowPlayTime } from '@/core/player/progress'
import { setCurrentTime, getDuration, getPosition } from '@/plugins/player'
import { formatPlayTime2 } from '@/utils/common'
import { savePlayInfo } from '@/utils/data'
import { throttleBackgroundTimer } from '@/utils/tools'
import BackgroundTimer from 'react-native-background-timer'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { onScreenStateChange } from '@/utils/nativeModules/utils'
import { AppState } from 'react-native'
import { createPlaybackSeeker } from '@/core/player/seek'
import { syncPosition as syncLyricPosition } from '@/core/lyric'
import { play, observePlaybackSource, needsPlaybackSourceObservation } from '@/core/player/player'

const yan_chi_bao_cun_bo_fang_xin_xi = throttleBackgroundTimer(() => {
  void savePlayInfo({
    time: playerState.progress.nowPlayTime,
    maxTime: playerState.progress.maxPlayTime,
    listId: playerState.playMusicInfo.listId!,
    index: playerState.playInfo.playIndex,
  })
}, 2000)

export default () => {
  // const updateMusicInfo = useCommit('list', 'updateMusicInfo')

  let geng_xin_chao_shi: number | null = null
  let wei_zhi_qing_qiu = 0
  let lai_yuan_bian_liang_observation_bian_liang_until = 0
  let ge_ci_bo_fang_bian_liang_intent = 0

  let shi_fou_ye_mian_xiang_ying = true
  const xu_yao_zu_bei_jing_bian_liang_observation = () => Date.now() < lai_yuan_bian_liang_observation_bian_liang_until && needsPlaybackSourceObservation()

  const bian_liang_seeker = createPlaybackSeeker({
    trackId: () => playerState.musicInfo.id,
    seek: setCurrentTime,
    position: getPosition,
    commit: wei_zhi_2 => {
      setNowPlayTime(wei_zhi_2)
      syncLyricPosition(wei_zhi_2, true)
      global.app_event.seekCompleted(wei_zhi_2)
    },
    failed: cuo_wu_2 => { console.warn('Audio seek failed', cuo_wu_2) },
  })

  const huo_qu_dang_qian_shi_jian = () => {
    if (bian_liang_seeker.busy) return
    const bian_liang_revision = bian_liang_seeker.revision
    const qing_qiu = ++wei_zhi_qing_qiu
    const biao_shi_2 = playerState.musicInfo.id
    void getPosition().then(wei_zhi => {
      // BackgroundTimer can start another read before the native promise resolves.
      // An older response must never move the UI clock backwards.
      if (qing_qiu != wei_zhi_qing_qiu || !Number.isFinite(wei_zhi) || biao_shi_2 != playerState.musicInfo.id || bian_liang_revision != bian_liang_seeker.revision || bian_liang_seeker.busy) return
      setNowPlayTime(wei_zhi)
      syncLyricPosition(wei_zhi)
      if (!playerState.isPlay) return
      observePlaybackSource(wei_zhi)
      if (!shi_fou_ye_mian_xiang_ying && !xu_yao_zu_bei_jing_bian_liang_observation()) qing_kong_geng_xin_chao_shi()

      if (settingState.setting['player.isSavePlayTime'] && !playerState.playMusicInfo.isTempPlay && shi_fou_ye_mian_xiang_ying) {
        yan_chi_bao_cun_bo_fang_xin_xi()
      }
    }).catch(cuo_wu => { console.warn('Audio position unavailable', cuo_wu) })
  }
  const huo_qu_zui_da_shi_jian = async() => {
    const biao_shi = playerState.musicInfo.id
    const shi_chang_3 = await getDuration()
    if (biao_shi != playerState.musicInfo.id) return
    setMaxplayTime(shi_chang_3)

    if (playerState.playMusicInfo.musicInfo && 'source' in playerState.playMusicInfo.musicInfo && !playerState.playMusicInfo.musicInfo.interval) {
      // console.log(formatPlayTime2(playProgress.maxPlayTime))

      if (playerState.playMusicInfo.listId) {
        void updateListMusics([{
          id: playerState.playMusicInfo.listId,
          musicInfo: {
            ...playerState.playMusicInfo.musicInfo,
            interval: formatPlayTime2(playerState.progress.maxPlayTime),
          },
        }])
      }
    }
  }

  const qing_kong_geng_xin_chao_shi = () => {
    if (!geng_xin_chao_shi) return
    BackgroundTimer.clearInterval(geng_xin_chao_shi)
    geng_xin_chao_shi = null
  }
  const qi_shi_geng_xin_chao_shi = () => {
    if (!shi_fou_ye_mian_xiang_ying && !xu_yao_zu_bei_jing_bian_liang_observation()) return
    qing_kong_geng_xin_chao_shi()
    geng_xin_chao_shi = BackgroundTimer.setInterval(() => {
      if (!shi_fou_ye_mian_xiang_ying && !xu_yao_zu_bei_jing_bian_liang_observation()) {
        qing_kong_geng_xin_chao_shi()
        return
      }
      huo_qu_dang_qian_shi_jian()
    }, 500 / settingState.setting['player.playbackRate'])
    huo_qu_dang_qian_shi_jian()
  }

  const ji_he_jin_du = (shi_jian_2: number, zui_da_shi_jian?: number) => {
    if (!playerState.musicInfo.id || !Number.isFinite(shi_jian_2)) return
    if (zui_da_shi_jian != null) setMaxplayTime(zui_da_shi_jian)
    const shi_chang_2 = playerState.progress.maxPlayTime
    bian_liang_seeker.request(shi_chang_2 > 0 ? Math.min(shi_jian_2, shi_chang_2) : shi_jian_2)
  }

  const tiao_zhuan_ge_ci = (shi_jian: number) => {
    const shi_chang = playerState.progress.maxPlayTime
    if (!playerState.musicInfo.id || !Number.isFinite(shi_jian) || shi_jian < 0 ||
      !Number.isFinite(shi_chang) || shi_chang <= 0 || shi_jian > shi_chang) return
    const bian_liang_intent = ++ge_ci_bo_fang_bian_liang_intent
    bian_liang_seeker.request(shi_jian, () => {
      if (bian_liang_intent == ge_ci_bo_fang_bian_liang_intent && !playerState.isPlay) {
        global.lx.isPlayedStop = false
        play()
      }
    })
  }


  const chu_li_bo_fang = () => {
    // Keep only a short confirmation window when the screen is off. A stalled
    // native clock must not leave a new permanent background polling loop.
    lai_yuan_bian_liang_observation_bian_liang_until = Date.now() + 20000
    void huo_qu_zui_da_shi_jian()
    // prevProgressStatus = 'normal'
    // handleSetTaskBarState(playProgress.progress, prevProgressStatus)
    qi_shi_geng_xin_chao_shi()
  }
  const chu_li_zan_ting = () => {
    ge_ci_bo_fang_bian_liang_intent++
    observePlaybackSource(playerState.progress.nowPlayTime)
    // prevProgressStatus = 'paused'
    // handleSetTaskBarState(playProgress.progress, prevProgressStatus)
    // clearBufferTimeout()
    qing_kong_geng_xin_chao_shi()
  }

  const chu_li_ting_zhi = () => {
    bian_liang_seeker.invalidate()
    qing_kong_geng_xin_chao_shi()
    setNowPlayTime(0)
    setMaxplayTime(0)
    // prevProgressStatus = 'none'
    // handleSetTaskBarState(playProgress.progress, prevProgressStatus)
  }

  const chu_li_cuo_wu = () => {
    // if (!restorePlayTime) restorePlayTime = getCurrentTime() // 记录出错的播放时间
    // console.log('handleError')
    // prevProgressStatus = 'error'
    // handleSetTaskBarState(playProgress.progress, prevProgressStatus)
    qing_kong_geng_xin_chao_shi()
  }


  const chu_li_ji_he_bo_fang_xin_xi = () => {
    bian_liang_seeker.invalidate()
    // restorePlayTime = playProgress.nowPlayTime
    // void setCurrentTime(playerState.progress.nowPlayTime)
    // setMaxplayTime(playProgress.maxPlayTime)
    chu_li_zan_ting()
    if (!playerState.playMusicInfo.isTempPlay) {
      void savePlayInfo({
        time: playerState.progress.nowPlayTime,
        maxTime: playerState.progress.maxPlayTime,
        listId: playerState.playMusicInfo.listId!,
        index: playerState.playInfo.playIndex,
      })
    }
  }

  // watch(() => playerState.progress.nowPlayTime, (newValue, oldValue) => {
  //   if (settingState.setting['player.isSavePlayTime'] && !playMusicInfo.isTempPlay) {
  //     delaySavePlayInfo({
  //       time: newValue,
  //       maxTime: playerState.progress.maxPlayTime,
  //       listId: playMusicInfo.listId as string,
  //       index: playInfo.playIndex,
  //     })
  //   }
  // })
  // watch(() => playerState.progress.maxPlayTime, maxPlayTime => {
  //   if (!playMusicInfo.isTempPlay) {
  //     delaySavePlayInfo({
  //       time: playerState.progress.nowPlayTime,
  //       maxTime: maxPlayTime,
  //       listId: playMusicInfo.listId as string,
  //       index: playInfo.playIndex,
  //     })
  //   }
  // })

  const chu_li_pei_zhi_yi_geng_xin: typeof global.state_event.configUpdated = (jian_ming_zu, she_zhi) => {
    if (jian_ming_zu.includes('player.playbackRate')) qi_shi_geng_xin_chao_shi()
  }

  const chu_li_ye_mian_zhuang_tai_yi_bian_geng: Parameters<typeof onScreenStateChange>[0] = (zhuang_tai_2) => {
    shi_fou_ye_mian_xiang_ying = zhuang_tai_2 == 'ON'
    if (shi_fou_ye_mian_xiang_ying) {
      if (playerState.isPlay) qi_shi_geng_xin_chao_shi()
    } else if (playerState.isPlay && xu_yao_zu_bei_jing_bian_liang_observation()) qi_shi_geng_xin_chao_shi()
    else qing_kong_geng_xin_chao_shi()
  }

  // 修复在某些设备上屏幕状态改变事件未触发导致的进度条未更新的问题
  AppState.addEventListener('change', (zhuang_tai) => {
    if (zhuang_tai == 'active' && !shi_fou_ye_mian_xiang_ying) chu_li_ye_mian_zhuang_tai_yi_bian_geng('ON')
  })

  global.app_event.on('play', chu_li_bo_fang)
  global.app_event.on('pause', chu_li_zan_ting)
  global.app_event.on('stop', chu_li_ting_zhi)
  global.app_event.on('error', chu_li_cuo_wu)
  global.app_event.on('setProgress', ji_he_jin_du)
  global.app_event.on('seekLyric', tiao_zhuan_ge_ci)
  // global.app_event.on(eventPlayerNames.restorePlay, handleRestorePlay)
  // global.app_event.on('playerLoadeddata', handleLoadeddata)
  // global.app_event.on('playerCanplay', handleCanplay)
  // global.app_event.on('playerWaiting', handleWating)
  // global.app_event.on('playerEmptied', handleEmpied)
  global.app_event.on('musicToggled', chu_li_ji_he_bo_fang_xin_xi)
  global.state_event.on('configUpdated', chu_li_pei_zhi_yi_geng_xin)

  onScreenStateChange(chu_li_ye_mian_zhuang_tai_yi_bian_geng)
}
