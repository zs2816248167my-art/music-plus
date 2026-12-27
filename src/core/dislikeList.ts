import { action } from '@/store/dislikeList'


export const addDislikeInfo = async(xin_xi_zu: LX.Dislike.DislikeMusicInfo[]) => {
  await global.dislike_event.dislike_music_add(xin_xi_zu)
}

export const overwirteDislikeInfo = async(gui_ze_zu: string) => {
  await global.dislike_event.dislike_data_overwrite(gui_ze_zu)
}

export const clearDislikeInfo = async() => {
  await global.dislike_event.dislike_music_clear()
}


export const hasDislike = (xin_xi_2: LX.Music.MusicInfo | LX.Download.ListItem | null) => {
  if (!xin_xi_2) return false
  return action.hasDislike(xin_xi_2)
}


export const setDislikeInfo = (xin_xi: LX.Dislike.DislikeInfo) => {
  action.setDislikeInfo(xin_xi)
}

export { getDislikeInfo } from '@/utils/dislikeManage'
