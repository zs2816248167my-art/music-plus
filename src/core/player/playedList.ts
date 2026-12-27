import playerActions from '@/store/player/action'


/**
 * 将歌曲添加到已播放列表
 * @param bo_fang_yin_yue_xin_xi playMusicInfo对象
 */
export const addPlayedList = (bo_fang_yin_yue_xin_xi: LX.Player.PlayMusicInfo) => {
  playerActions.addPlayedList(bo_fang_yin_yue_xin_xi)
}
/**
 * 将歌曲从已播放列表移除
 * @param suo_yin 歌曲位置
 */
export const removePlayedList = (suo_yin: number) => {
  playerActions.removePlayedList(suo_yin)
}
/**
 * 清空已播放列表
 */
export const clearPlayedList = () => {
  playerActions.clearPlayedList()
}
