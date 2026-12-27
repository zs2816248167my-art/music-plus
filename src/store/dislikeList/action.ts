import { state } from './state'
import { SPLIT_CHAR } from '@/config/constant'
import { event } from './event'


export const hasDislike = (xin_xi: LX.Music.MusicInfo | LX.Download.ListItem) => {
  if ('progress' in xin_xi) xin_xi = xin_xi.metadata.musicInfo
  const ming_cheng = xin_xi.name?.replaceAll(SPLIT_CHAR.DISLIKE_NAME, SPLIT_CHAR.DISLIKE_NAME_ALIAS).toLocaleLowerCase().trim() ?? ''
  const ge_shou = xin_xi.singer?.replaceAll(SPLIT_CHAR.DISLIKE_NAME, SPLIT_CHAR.DISLIKE_NAME_ALIAS).toLocaleLowerCase().trim() ?? ''

  return state.dislikeInfo.musicNames.has(ming_cheng) || state.dislikeInfo.singerNames.has(ge_shou) ||
    state.dislikeInfo.names.has(`${ming_cheng}${SPLIT_CHAR.DISLIKE_NAME}${ge_shou}`)
}

export const setDislikeInfo = (bu_xi_huan_xin_xi: LX.Dislike.DislikeInfo) => {
  state.dislikeInfo.rules = bu_xi_huan_xin_xi.rules
  state.dislikeInfo.names = bu_xi_huan_xin_xi.names
  state.dislikeInfo.musicNames = bu_xi_huan_xin_xi.musicNames
  state.dislikeInfo.singerNames = bu_xi_huan_xin_xi.singerNames
  event.dislike_changed()
}
