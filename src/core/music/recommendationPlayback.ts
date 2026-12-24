import { LIST_IDS } from '@/config/constant'
import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { MAX_RECOMMENDED_SONGS } from './recommendation'

export const playRecommendedSongs = async(ge_qu_lie_biao: LX.Music.MusicInfo[]) => {
  const dui_lie = ge_qu_lie_biao.filter((ge_qu): ge_qu is LX.Music.MusicInfoOnline => ge_qu.source != 'local').slice(0, MAX_RECOMMENDED_SONGS)
  if (!dui_lie.length) return false
  await setTempList('recommendations', dui_lie)
  await playList(LIST_IDS.TEMP, 0)
  return true
}

export const playPrivateFM = async(qu_mu_lie_biao: LX.Music.MusicInfo[]) => {
  const dui_lie = qu_mu_lie_biao.filter((ge_qu): ge_qu is LX.Music.MusicInfoOnline => ge_qu.source != 'local').slice(0, MAX_RECOMMENDED_SONGS)
  if (!dui_lie.length) return false
  await setTempList('private-fm', dui_lie)
  await playList(LIST_IDS.TEMP, 0)
  return true
}
