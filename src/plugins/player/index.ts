import TrackPlayer from 'react-native-track-player'
import { updateOptions, setVolume, setPlaybackRate, migratePlayerCache, clearPlayerCacheFiles, clearCache, getCacheSize } from './utils'
import { normalizePlayerCacheSize } from './cache'

// const listenEvent = () => {
//   TrackPlayer.addEventListener('playback-error', err => {
//     console.log('playback-error', err)
//   })
//   TrackPlayer.addEventListener('playback-state', info => {
//     console.log('playback-state', info)
//   })
//   TrackPlayer.addEventListener('playback-track-changed', info => {
//     console.log('playback-track-changed', info)
//   })
//   TrackPlayer.addEventListener('playback-queue-ended', info => {
//     console.log('playback-queue-ended', info)
//   })
// }

let chu_shi_hua_cheng_nuo: Promise<void> | null = null

/* eslint-disable @typescript-eslint/promise-function-async */
const bian_liang_initial = ({ volume: yin_liang, playRate: bo_fang_bei_su, cacheSize: huan_cun_da_xiao, isHandleAudioFocus: shi_fou_chu_li_yin_pin_ju_jiao, isEnableAudioOffload: shi_fou_qi_yong_yin_pin_bian_liang_offload }: {
  volume: number
  playRate: number
  cacheSize: number
  isHandleAudioFocus: boolean
  isEnableAudioOffload: boolean
}) => {
  if (global.lx.playerStatus.isInitialized) return Promise.resolve()
  if (chu_shi_hua_cheng_nuo) return chu_shi_hua_cheng_nuo
  const cheng_nuo = (async() => {
    global.lx.playerStatus.isIniting = true
    try {
      const bian_liang_normalized_huan_cun_da_xiao = normalizePlayerCacheSize(huan_cun_da_xiao)
      const zui_da_huan_cun_da_xiao = bian_liang_normalized_huan_cun_da_xiao * 1024
      console.log('Cache Size', zui_da_huan_cun_da_xiao)
      if (bian_liang_normalized_huan_cun_da_xiao > 0) await migratePlayerCache()
      else await clearPlayerCacheFiles()
      await TrackPlayer.setupPlayer({
        maxCacheSize: zui_da_huan_cun_da_xiao,
        minBuffer: 3,
        maxBuffer: 1000,
        playBuffer: 0.25,
        waitForBuffer: false,
        handleAudioFocus: shi_fou_chu_li_yin_pin_ju_jiao,
        audioOffload: shi_fou_qi_yong_yin_pin_bian_liang_offload,
        autoUpdateMetadata: false,
      })
      if (zui_da_huan_cun_da_xiao > 0) {
        try {
          const dang_qian_huan_cun_da_xiao = await getCacheSize()
          if (dang_qian_huan_cun_da_xiao > zui_da_huan_cun_da_xiao * 1024) await clearCache()
        } catch (cuo_wu_2) {
          console.warn('Player cache cleanup failed', cuo_wu_2)
        }
      }
      global.lx.playerStatus.isInitialized = true
      await updateOptions()
      await setVolume(yin_liang)
      await setPlaybackRate(bo_fang_bei_su)
      // listenEvent()
    } finally {
      global.lx.playerStatus.isIniting = false
    }
  })().catch(cuo_wu => {
    chu_shi_hua_cheng_nuo = null
    throw cuo_wu
  })
  chu_shi_hua_cheng_nuo = cheng_nuo
  void cheng_nuo.then(() => {
    if (chu_shi_hua_cheng_nuo === cheng_nuo) chu_shi_hua_cheng_nuo = null
  }, () => {})
  return chu_shi_hua_cheng_nuo
}
/* eslint-enable @typescript-eslint/promise-function-async */

const bian_liang_preinit_bo_fang_qi = bian_liang_initial


const shi_fou_bian_liang_initialized = () => global.lx.playerStatus.isInitialized


export {
  bian_liang_initial as initial,
  bian_liang_preinit_bo_fang_qi as preinitPlayer,
  shi_fou_bian_liang_initialized as isInitialized,
  setVolume,
  setPlaybackRate,
}

export {
  setResource,
  setPause,
  setPlay,
  setCurrentTime,
  getDuration,
  setStop,
  resetPlay,
  getPosition,
  updateMetaData,
  onStateChange,
  isEmpty,
  useBufferProgress,
  initTrackInfo,
  getCacheStatus,
  removeCache,
  prefetchToCache,
  cancelPrefetch,
  buildAudioCacheKey,
  buildAudioRequestHeaders,
} from './utils'

export { prepareSwitch } from './playList'
