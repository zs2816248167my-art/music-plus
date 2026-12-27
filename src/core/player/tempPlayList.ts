import playerActions from '@/store/player/action'
import playerState from '@/store/player/state'
import { playNext } from './player'


/**
 * 添加歌曲到稍后播放列表
 * @param lie_biao 歌曲列表
 */
export const addTempPlayList = (lie_biao: LX.Player.TempPlayListItem[]) => {
  playerActions.addTempPlayList(lie_biao)
  if (!playerState.playMusicInfo.musicInfo) void playNext()
}
/**
 * 从稍后播放列表移除歌曲
 * @param suo_yin 歌曲位置
 */
export const removeTempPlayList = (suo_yin: number) => {
  playerActions.removeTempPlayList(suo_yin)
}
/**
 * 清空稍后播放列表
 */
export const clearTempPlayeList = () => {
  playerActions.clearTempPlayeList()
}
