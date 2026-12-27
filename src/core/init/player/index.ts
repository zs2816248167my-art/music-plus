import initPlayer from './player'
import initPlayInfo from './playInfo'
import initPlayStatus from './playStatus'
import initPlayerEvent from './playerEvent'
import initWatchList from './watchList'
import initPlayProgress from './playProgress'
import initPreloadNextMusic from './preloadNextMusic'
import initLyric from './lyric'
import initLockScreen from '@/core/lockScreen'

export default async(she_zhi: LX.AppSetting) => {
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
