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

let initPromise: Promise<void> | null = null

/* eslint-disable @typescript-eslint/promise-function-async */
const initial = ({ volume, playRate, cacheSize, isHandleAudioFocus, isEnableAudioOffload }: {
  volume: number
  playRate: number
  cacheSize: number
  isHandleAudioFocus: boolean
  isEnableAudioOffload: boolean
}) => {
  if (global.lx.playerStatus.isInitialized) return Promise.resolve()
  if (initPromise) return initPromise
  const promise = (async() => {
    global.lx.playerStatus.isIniting = true
    try {
      const normalizedCacheSize = normalizePlayerCacheSize(cacheSize)
      const maxCacheSize = normalizedCacheSize * 1024
      console.log('Cache Size', maxCacheSize)
      if (normalizedCacheSize > 0) await migratePlayerCache()
      else await clearPlayerCacheFiles()
      await TrackPlayer.setupPlayer({
        maxCacheSize,
        minBuffer: 3,
        maxBuffer: 1000,
        playBuffer: 0.25,
        waitForBuffer: false,
        handleAudioFocus: isHandleAudioFocus,
        audioOffload: isEnableAudioOffload,
        autoUpdateMetadata: false,
      })
      if (maxCacheSize > 0) {
        try {
          const currentCacheSize = await getCacheSize()
          if (currentCacheSize > maxCacheSize * 1024) await clearCache()
        } catch (error) {
          console.warn('Player cache cleanup failed', error)
        }
      }
      global.lx.playerStatus.isInitialized = true
      await updateOptions()
      await setVolume(volume)
      await setPlaybackRate(playRate)
      // listenEvent()
    } finally {
      global.lx.playerStatus.isIniting = false
    }
  })().catch(error => {
    initPromise = null
    throw error
  })
  initPromise = promise
  void promise.then(() => {
    if (initPromise === promise) initPromise = null
  }, () => {})
  return initPromise
}
/* eslint-enable @typescript-eslint/promise-function-async */

const preinitPlayer = initial


const isInitialized = () => global.lx.playerStatus.isInitialized


export {
  initial,
  preinitPlayer,
  isInitialized,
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
} from './utils'

export { prepareSwitch } from './playList'
