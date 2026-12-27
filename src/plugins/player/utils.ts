import TrackPlayer, { Capability, Event, RepeatMode, State } from 'react-native-track-player'
import BackgroundTimer from 'react-native-background-timer'
import { playMusic as handlePlayMusic } from './playList'
import { existsFile, moveFile, privateStorageDirectoryPath, temporaryDirectoryPath, unlink } from '@/utils/fs'
import { toast } from '@/utils/tools'
// import { PlayerMusicInfo } from '@/store/modules/player/playInfo'


export { useBufferProgress } from './hook'

const kong_biao_shi_zheng_ze = /\/\/default$/
const lin_shi_biao_shi_zheng_ze = /\/\/default$|\/\/default\/\/restorePlay$/
export const isEmpty = (qu_mu_biao_shi_2 = global.lx.playerTrackId) => {
  // console.log(trackId)
  return !qu_mu_biao_shi_2 || kong_biao_shi_zheng_ze.test(qu_mu_biao_shi_2)
}
export const isTempId = (qu_mu_biao_shi = global.lx.playerTrackId) => !qu_mu_biao_shi || lin_shi_biao_shi_zheng_ze.test(qu_mu_biao_shi)

// export const replacePlayTrack = async(newTrack, oldTrack) => {
//   console.log('replaceTrack')
//   await TrackPlayer.add(newTrack)
//   await TrackPlayer.skip(newTrack.id)
//   await TrackPlayer.remove(oldTrack.id)
// }

// let timeout
// let isFirstPlay = true
// const updateInfo = async track => {
//   if (isFirstPlay) {
//     // timeout = setTimeout(() => {
//     await delayUpdateMusicInfo(track)
//     isFirstPlay = false
//     // }, 500)
//   }
// }


// 解决快速切歌导致的通知栏歌曲信息与当前播放歌曲对不上的问题
// const debouncePlayMusicTools = {
//   prevPlayMusicPromise: Promise.resolve(),
//   trackInfo: {},
//   isDelayUpdate: false,
//   isDebounced: false,
//   delay: 1000,
//   delayTimer: null,
//   debounce(fn, delay = 100) {
//     let timer = null
//     let _tracks = null
//     let _time = null
//     return (tracks, time) => {
//       if (!this.isDebounced && _tracks != null) this.isDebounced = true
//       _tracks = tracks
//       _time = time
//       if (timer) {
//         BackgroundTimer.clearTimeout(timer)
//         timer = null
//       }
//       if (this.isDelayUpdate) {
//         if (this.updateDelayTimer) {
//           BackgroundTimer.clearTimeout(this.updateDelayTimer)
//           this.updateDelayTimer = null
//         }
//         timer = BackgroundTimer.setTimeout(() => {
//           timer = null
//           let tracks = _tracks
//           let time = _time
//           _tracks = null
//           _time = null
//           this.isDelayUpdate = false
//           fn(tracks, time)
//         }, delay)
//       } else {
//         this.isDelayUpdate = true
//         fn(tracks, time)
//         this.updateDelayTimer = BackgroundTimer.setTimeout(() => {
//           this.updateDelayTimer = null
//           this.isDelayUpdate = false
//         }, this.delay)
//       }
//     }
//   },
//   delayUpdateMusicInfo() {
//     if (this.delayTimer) BackgroundTimer.clearTimeout(this.delayTimer)
//     this.delayTimer = BackgroundTimer.setTimeout(() => {
//       this.delayTimer = null
//       if (this.trackInfo.tracks && this.trackInfo.tracks.length) delayUpdateMusicInfo(this.trackInfo.tracks[0])
//     }, this.delay)
//   },
//   init() {
//     return this.debounce((tracks, time) => {
//       tracks = [...tracks]
//       this.trackInfo.tracks = tracks
//       this.trackInfo.time = time
//       return this.prevPlayMusicPromise.then(() => {
//         // console.log('run')
//         if (this.trackInfo.tracks === tracks) {
//           this.prevPlayMusicPromise = handlePlayMusic(tracks, time).then(() => {
//             if (this.isDebounced) {
//               this.delayUpdateMusicInfo()
//               this.isDebounced = false
//             }
//           })
//         }
//       })
//     }, 200)
//   },
// }

const bo_fang_yin_yue = (yin_yue_xin_xi_2: LX.Player.PlayMusic, di_zhi_3: string, shi_jian_2: number) => {
  void handlePlayMusic(yin_yue_xin_xi_2, di_zhi_3, shi_jian_2).catch((cuo_wu_3: unknown) => {
    console.warn('Audio load failed', cuo_wu_3)
    global.app_event.playerError()
  })
}

export const setResource = (yin_yue_xin_xi: LX.Player.PlayMusic, di_zhi_2: string, shi_chang?: number) => {
  bo_fang_yin_yue(yin_yue_xin_xi, di_zhi_2, shi_chang ?? 0)
}

export const setPlay = async() => TrackPlayer.play()
export const getPosition = async() => TrackPlayer.getPosition()
export const getDuration = async() => TrackPlayer.getDuration()
export const setStop = async() => {
  await TrackPlayer.stop()
  if (!isEmpty()) await TrackPlayer.skipToNext()
}
export const setLoop = async(bian_liang_loop: boolean) => TrackPlayer.setRepeatMode(bian_liang_loop ? RepeatMode.Off : RepeatMode.Track)

export const setPause = async() => TrackPlayer.pause()
// export const skipToNext = () => TrackPlayer.skipToNext()
export const setCurrentTime = async(shi_jian: number) => TrackPlayer.seekTo(shi_jian)
export const setVolume = async(shu_zi_2: number) => TrackPlayer.setVolume(shu_zi_2)
export const setPlaybackRate = async(shu_zi: number) => TrackPlayer.setRate(shu_zi)
export interface NowPlayingTitles {
  title?: string
  artist?: string
  album?: string
  lyric?: string
}
export const updateNowPlayingTitles = async(biao_ti_zu: NowPlayingTitles) => {
  // console.log('set playing titles', titles)
  return TrackPlayer.updateNowPlayingTitles(biao_ti_zu)
}

export const resetPlay = async() => Promise.all([setPause(), setCurrentTime(0)])

export const isCached = async(di_zhi: string) => TrackPlayer.isCached(di_zhi)
export const getCacheSize = async() => TrackPlayer.getCacheSize()
export const clearCache = async() => TrackPlayer.clearCache()
export const clearPlayerCacheFiles = async() => {
  await Promise.all([privateStorageDirectoryPath + '/TrackPlayer', temporaryDirectoryPath + '/TrackPlayer'].map(async lu_jing => {
    if (await existsFile(lu_jing)) {
      await unlink(lu_jing).catch(cuo_wu_2 => {
        console.warn('Player cache files cleanup failed', cuo_wu_2)
      })
    }
  }))
}
export const migratePlayerCache = async() => {
  const xin_huan_cun_lu_jing = privateStorageDirectoryPath + '/TrackPlayer'
  const jiu_huan_cun_lu_jing = temporaryDirectoryPath + '/TrackPlayer'
  const [you_xin_huan_cun, you_jiu_huan_cun] = await Promise.all([existsFile(xin_huan_cun_lu_jing), existsFile(jiu_huan_cun_lu_jing)])
  if (you_xin_huan_cun) {
    if (you_jiu_huan_cun) {
      await unlink(jiu_huan_cun_lu_jing).catch(cuo_wu => {
        console.warn('Old player cache cleanup failed', cuo_wu)
      })
    }
    return
  }
  if (!you_jiu_huan_cun) return
  let chao_shi: number | null = BackgroundTimer.setTimeout(() => {
    chao_shi = null
    toast(global.i18n.t('player_cache_migrating'), 'long')
  }, 2_000)
  await moveFile(jiu_huan_cun_lu_jing, xin_huan_cun_lu_jing).finally(() => {
    if (chao_shi) BackgroundTimer.clearTimeout(chao_shi)
  })
}

export const destroy = async() => {
  if (global.lx.playerStatus.isIniting || !global.lx.playerStatus.isInitialized) return
  await TrackPlayer.destroy()
  global.lx.playerStatus.isInitialized = false
}

type PlayStatus = 'None' | 'Ready' | 'Playing' | 'Paused' | 'Stopped' | 'Buffering' | 'Connecting'

export const onStateChange = async(jian_ting_qi: (state: PlayStatus) => void) => {
  const zi = TrackPlayer.addEventListener(Event.PlaybackState, zhuang_tai => {
    let nei_bu_zhuang_tai: PlayStatus
    switch (zhuang_tai) {
      case State.Ready:
        nei_bu_zhuang_tai = 'Ready'
        break
      case State.Playing:
        nei_bu_zhuang_tai = 'Playing'
        break
      case State.Paused:
        nei_bu_zhuang_tai = 'Paused'
        break
      case State.Stopped:
        nei_bu_zhuang_tai = 'Stopped'
        break
      case State.Buffering:
        nei_bu_zhuang_tai = 'Buffering'
        break
      case State.Connecting:
        nei_bu_zhuang_tai = 'Connecting'
        break
      case State.None:
      default:
        nei_bu_zhuang_tai = 'None'
        break
    }
    jian_ting_qi(nei_bu_zhuang_tai)
  })

  return () => {
    zi.remove()
  }
}

/**
 * Subscription player state chuange event
 * @param xuan_xiang state change event
 * @returns remove event function
 */
// export const playState = callback => TrackPlayer.addEventListener('playback-state', callback)

export const updateOptions = async(xuan_xiang = {
  // Whether the player should stop running when the app is closed on Android
  stopWithApp: true,

  // An array of media controls capabilities
  // Can contain CAPABILITY_PLAY, CAPABILITY_PAUSE, CAPABILITY_STOP, CAPABILITY_SEEK_TO,
  // CAPABILITY_SKIP_TO_NEXT, CAPABILITY_SKIP_TO_PREVIOUS, CAPABILITY_SET_RATING
  capabilities: [
    Capability.Play,
    Capability.Pause,
    Capability.Stop,
    Capability.SeekTo,
    Capability.SkipToNext,
    Capability.SkipToPrevious,
  ],

  notificationCapabilities: [
    Capability.Play,
    Capability.Pause,
    Capability.Stop,
    Capability.SkipToNext,
    Capability.SkipToPrevious,
  ],

  // // An array of capabilities that will show up when the notification is in the compact form on Android
  compactCapabilities: [
    Capability.Play,
    Capability.Pause,
    Capability.Stop,
    Capability.SkipToNext,
  ],

  // Icons for the notification on Android (if you don't like the default ones)
  // playIcon: require('./play-icon.png'),
  // pauseIcon: require('./pause-icon.png'),
  // stopIcon: require('./stop-icon.png'),
  // previousIcon: require('./previous-icon.png'),
  // nextIcon: require('./next-icon.png'),
  // icon: notificationIcon, // The notification icon
}) => {
  return TrackPlayer.updateOptions(xuan_xiang)
}

// export const setMaxCache = async size => {
//   // const currentTrack = await TrackPlayer.getCurrentTrack()
//   // if (!currentTrack) return
//   // console.log(currentTrack)
//   // const currentTime = await TrackPlayer.getPosition()
//   // const state = await TrackPlayer.getState()
//   // await stop()
//   // await TrackPlayer.destroy()
//   // await TrackPlayer.setupPlayer({ maxCacheSize: size * 1024, maxBuffer: 1000, waitForBuffer: true })
//   // await updateOptions()
//   // await TrackPlayer.seekTo(currentTime)
//   // switch (state) {
//   //   case TrackPlayer.STATE_PLAYING:
//   //   case TrackPlayer.STATE_BUFFERING:
//   //     await TrackPlayer.play()
//   //     break
//   //   default:
//   //     break
//   // }
// }

// export {
//   useProgress,
// }

export { updateMetaData, initTrackInfo } from './playList'
