// if (targetSong.key) { // 如果是已下载的歌曲
//   const filePath = path.join(appSetting['download.savePath'], targetSong.metadata.fileName)
//   // console.log(filePath)

import {
  getMusicUrl as getOnlineMusicUrl,
  getPicUrl as getOnlinePicUrl,
  getLyricInfo as getOnlineLyricInfo,
} from './online'
import {
  getMusicUrl as getDownloadMusicUrl,
  getPicUrl as getDownloadPicUrl,
  getLyricInfo as getDownloadLyricInfo,
} from './download'
import {
  getMusicUrl as getLocalMusicUrl,
  getPicUrl as getLocalPicUrl,
  getLyricInfo as getLocalLyricInfo,
} from './local'


export const getMusicUrl = async({
  musicInfo: yin_yue_xin_xi_3,
  quality: yin_zhi,
  isRefresh: shi_fou_shua_xin_3 = false,
  onToggleSource: xiang_ying_qie_huan_lai_yuan_3,
  allowToggleSource: yun_xu_qie_huan_lai_yuan,
}: {
  musicInfo: LX.Music.MusicInfo | LX.Download.ListItem
  isRefresh?: boolean
  quality?: LX.Quality
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
  allowToggleSource?: boolean
}): Promise<string> => {
  if ('progress' in yin_yue_xin_xi_3) {
    return getDownloadMusicUrl({ musicInfo: yin_yue_xin_xi_3, isRefresh: shi_fou_shua_xin_3, onToggleSource: xiang_ying_qie_huan_lai_yuan_3, allowToggleSource: yun_xu_qie_huan_lai_yuan })
  } else if (yin_yue_xin_xi_3.source == 'local') {
    return getLocalMusicUrl({ musicInfo: yin_yue_xin_xi_3, isRefresh: shi_fou_shua_xin_3, onToggleSource: xiang_ying_qie_huan_lai_yuan_3, allowToggleSource: yun_xu_qie_huan_lai_yuan })
  } else {
    return getOnlineMusicUrl({ musicInfo: yin_yue_xin_xi_3, isRefresh: shi_fou_shua_xin_3, quality: yin_zhi, onToggleSource: xiang_ying_qie_huan_lai_yuan_3, allowToggleSource: yun_xu_qie_huan_lai_yuan })
  }
}

export const getPicPath = async({
  musicInfo: yin_yue_xin_xi_2,
  isRefresh: shi_fou_shua_xin_2 = false,
  listId: lie_biao_shi,
  onToggleSource: xiang_ying_qie_huan_lai_yuan_2,
}: {
  musicInfo: LX.Music.MusicInfo | LX.Download.ListItem
  listId?: string | null
  isRefresh?: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<string> => {
  if ('progress' in yin_yue_xin_xi_2) {
    return getDownloadPicUrl({ musicInfo: yin_yue_xin_xi_2, isRefresh: shi_fou_shua_xin_2, listId: lie_biao_shi, onToggleSource: xiang_ying_qie_huan_lai_yuan_2 })
  } else if (yin_yue_xin_xi_2.source == 'local') {
    return getLocalPicUrl({ musicInfo: yin_yue_xin_xi_2, isRefresh: shi_fou_shua_xin_2, listId: lie_biao_shi, onToggleSource: xiang_ying_qie_huan_lai_yuan_2 })
  } else {
    return getOnlinePicUrl({ musicInfo: yin_yue_xin_xi_2, isRefresh: shi_fou_shua_xin_2, listId: lie_biao_shi, onToggleSource: xiang_ying_qie_huan_lai_yuan_2 })
  }
}

export const getLyricInfo = async({
  musicInfo: yin_yue_xin_xi,
  isRefresh: shi_fou_shua_xin = false,
  onToggleSource: xiang_ying_qie_huan_lai_yuan,
}: {
  musicInfo: LX.Music.MusicInfo | LX.Download.ListItem
  isRefresh?: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<LX.Player.LyricInfo> => {
  if ('progress' in yin_yue_xin_xi) {
    return getDownloadLyricInfo({ musicInfo: yin_yue_xin_xi, isRefresh: shi_fou_shua_xin, onToggleSource: xiang_ying_qie_huan_lai_yuan })
  } else if (yin_yue_xin_xi.source == 'local') {
    return getLocalLyricInfo({ musicInfo: yin_yue_xin_xi, isRefresh: shi_fou_shua_xin, onToggleSource: xiang_ying_qie_huan_lai_yuan })
  } else {
    return getOnlineLyricInfo({ musicInfo: yin_yue_xin_xi, isRefresh: shi_fou_shua_xin, onToggleSource: xiang_ying_qie_huan_lai_yuan })
  }
}
