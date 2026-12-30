import initPlayer from './player'
import initPlayInfo from './playInfo'
import initPlayStatus from './playStatus'
import initPlayerEvent from './playerEvent'
import initWatchList from './watchList'
import initPlayProgress from './playProgress'
import initPreloadNextMusic from './preloadNextMusic'
import initLyric from './lyric'
import initLockScreen from '@/core/lockScreen'
import { playbackSources } from '@/core/player/sourceReliability'
import { prewarmTrackCacheIndex } from '@/utils/data'

export default async(she_zhi: LX.AppSetting) => {
  // 后台非阻塞预热播放源可靠性历史与音频缓存键索引，避免首次点歌阻塞读盘
  void playbackSources.ready()
  prewarmTrackCacheIndex()
  await initPlayer(she_zhi)
  await initLyric(she_zhi)
  await initPlayInfo(she_zhi)
  initPlayStatus()
  initPlayerEvent()
  initWatchList()
  initPlayProgress()
  initPreloadNextMusic()
  initLockScreen()
}
