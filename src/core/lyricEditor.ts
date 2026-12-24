import { clearEditedLyric, getPlayerLyric, saveEditedLyric } from '@/utils/data'
import playerState from '@/store/player/state'
import playerActions from '@/store/player/action'
import { setLyric, syncPosition } from '@/core/lyric'
import { getPosition } from '@/plugins/player'

export const MAX_LYRIC_LENGTH = 200000
export const validateEditedLyric = (ge_ci_xin_xi: LX.Music.LyricInfo) => {
  for (const ge_ci_wen_ben of [ge_ci_xin_xi.lyric, ge_ci_xin_xi.tlyric ?? '', ge_ci_xin_xi.rlyric ?? '']) {
    if (typeof ge_ci_wen_ben != 'string' || ge_ci_wen_ben.length > MAX_LYRIC_LENGTH) throw new Error('歌词过长，请限制每项在 20 万字以内')
  }
  if (!/\[\d{1,3}:[0-5]?\d(?:[.:]\d{1,3})?\]/.test(ge_ci_xin_xi.lyric)) throw new Error('歌词需要包含时间标记，例如 [00:12.34]歌词内容')
  for (const fu_jia_wen_ben of [ge_ci_xin_xi.tlyric, ge_ci_xin_xi.rlyric]) {
    if (fu_jia_wen_ben?.trim() && !/\[\d{1,3}:[0-5]?\d(?:[.:]\d{1,3})?\]/.test(fu_jia_wen_ben)) throw new Error('翻译和罗马音歌词也需要包含 LRC 时间标记，或留空')
  }
}

const ying_yong_ge_ci = async(qu_mu: LX.Music.MusicInfo, ge_ci_xin_xi: LX.Music.LyricInfo) => {
  if (playerState.playMusicInfo.musicInfo?.id != qu_mu.id) return false
  playerActions.setMusicInfo({ lrc: ge_ci_xin_xi.lyric, tlrc: ge_ci_xin_xi.tlyric ?? null, rlrc: ge_ci_xin_xi.rlyric ?? null, lxlrc: null })
  await setLyric()
  const bo_fang_wei_zhi = await getPosition()
  if (playerState.playMusicInfo.musicInfo?.id != qu_mu.id) return false
  syncPosition(bo_fang_wei_zhi, true)
  return true
}

export const saveCurrentEditedLyric = async(qu_mu: LX.Music.MusicInfo, ge_ci_xin_xi: LX.Music.LyricInfo) => {
  if (playerState.playMusicInfo.musicInfo?.id != qu_mu.id) throw new Error('歌曲已切换，请重新打开歌词编辑')
  validateEditedLyric(ge_ci_xin_xi)
  await saveEditedLyric(qu_mu, { lyric: ge_ci_xin_xi.lyric, tlyric: ge_ci_xin_xi.tlyric, rlyric: ge_ci_xin_xi.rlyric })
  return ying_yong_ge_ci(qu_mu, ge_ci_xin_xi)
}

export const resetCurrentEditedLyric = async(qu_mu: LX.Music.MusicInfo) => {
  if (playerState.playMusicInfo.musicInfo?.id != qu_mu.id) throw new Error('歌曲已切换，请重新打开歌词编辑')
  const { rawlrcInfo: yuan_shi_ge_ci_xin_xi } = await getPlayerLyric(qu_mu)
  if (playerState.playMusicInfo.musicInfo?.id != qu_mu.id) throw new Error('歌曲已切换，请重新打开歌词编辑')
  const hui_fu_ge_ci = {
    ...yuan_shi_ge_ci_xin_xi,
    lyric: yuan_shi_ge_ci_xin_xi.lyric.length ? yuan_shi_ge_ci_xin_xi.lyric : playerState.musicInfo.rawlrc ?? '',
  }
  await clearEditedLyric(qu_mu)
  await ying_yong_ge_ci(qu_mu, hui_fu_ge_ci)
  return hui_fu_ge_ci
}
