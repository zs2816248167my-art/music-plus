import { getMusicUrl } from '@/core/music'
import { getPosition } from '@/plugins/player'
import { playMusic } from '@/plugins/player/playList'
import playerState from '@/store/player/state'
import { updateSetting } from '@/core/common'

/** Resolve first, then swap the stream at the real position without changing pause intent. */
export const switchCurrentQuality = async(yin_zhi: LX.Quality): Promise<boolean> => {
  const dang_qian = playerState.playMusicInfo.musicInfo
  if (!dang_qian) { updateSetting({ 'player.playQuality': yin_zhi }); return true }
  const ge_qu_xin_xi = 'progress' in dang_qian ? dang_qian.metadata.musicInfo : dang_qian
  if (ge_qu_xin_xi.source == 'local') throw new Error('本地音乐使用原文件音质')
  const di_zhi = await getMusicUrl({ musicInfo: ge_qu_xin_xi, quality: yin_zhi, isRefresh: true, allowToggleSource: false })
  if (dang_qian !== playerState.playMusicInfo.musicInfo) return false
  const shi_jian = await getPosition()
  if (dang_qian !== playerState.playMusicInfo.musicInfo) return false
  await playMusic(dang_qian, di_zhi, shi_jian, playerState.isPlay)
  if (dang_qian !== playerState.playMusicInfo.musicInfo) return false
  updateSetting({ 'player.playQuality': yin_zhi })
  return true
}
