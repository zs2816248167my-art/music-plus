// import { store } from '@/store'
// import { getDownloadFilePath } from '@renderer/utils/music'

import {
  getMusicUrl as getOnlineMusicUrl,
  getPicUrl as getOnlinePicUrl,
  getLyricInfo as getOnlineLyricInfo,
} from './online'
import { buildLyricInfo, getCachedLyricInfo } from './utils'

export const getMusicUrl = async({ musicInfo: yin_yue_xin_xi_3, isRefresh: shi_fou_shua_xin_3, allowToggleSource: yun_xu_qie_huan_lai_yuan = true, onToggleSource: xiang_ying_qie_huan_lai_yuan_3 = () => {} }: {
  musicInfo: LX.Download.ListItem
  isRefresh: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
  allowToggleSource?: boolean
}): Promise<string> => {
  // if (!isRefresh) {
  //   const path = await getDownloadFilePath(musicInfo, appSetting['download.savePath'])
  //   if (path) return path
  // }

  return getOnlineMusicUrl({ musicInfo: yin_yue_xin_xi_3.metadata.musicInfo, isRefresh: shi_fou_shua_xin_3, onToggleSource: xiang_ying_qie_huan_lai_yuan_3, allowToggleSource: yun_xu_qie_huan_lai_yuan })
}

export const getPicUrl = async({ musicInfo: yin_yue_xin_xi_2, isRefresh: shi_fou_shua_xin_2, listId: lie_biao_shi, onToggleSource: xiang_ying_qie_huan_lai_yuan_2 = () => {} }: {
  musicInfo: LX.Download.ListItem
  isRefresh: boolean
  listId?: string | null
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<string> => {
  if (!shi_fou_shua_xin_2) {
    // const path = await getDownloadFilePath(musicInfo, appSetting['download.savePath'])
    // if (path) {
    //   const pic = await global.lx.worker.main.getMusicFilePic(path)
    //   if (pic) return pic
    // }

    const zai_xian_yin_yue_xin_xi = yin_yue_xin_xi_2.metadata.musicInfo
    if (zai_xian_yin_yue_xin_xi.meta.picUrl) return zai_xian_yin_yue_xin_xi.meta.picUrl
  }

  return getOnlinePicUrl({ musicInfo: yin_yue_xin_xi_2.metadata.musicInfo, isRefresh: shi_fou_shua_xin_2, onToggleSource: xiang_ying_qie_huan_lai_yuan_2 }).then((di_zhi) => {
    // TODO: when listId required save url (update downloadInfo)

    return di_zhi
  })
}

export const getLyricInfo = async({ musicInfo: yin_yue_xin_xi, isRefresh: shi_fou_shua_xin, onToggleSource: xiang_ying_qie_huan_lai_yuan = () => {} }: {
  musicInfo: LX.Download.ListItem
  isRefresh: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<LX.Player.LyricInfo> => {
  if (!shi_fou_shua_xin) {
    const ge_ci_xin_xi = await getCachedLyricInfo(yin_yue_xin_xi.metadata.musicInfo)
    if (ge_ci_xin_xi) return buildLyricInfo(ge_ci_xin_xi)
  }

  return getOnlineLyricInfo({
    musicInfo: yin_yue_xin_xi.metadata.musicInfo,
    isRefresh: shi_fou_shua_xin,
    onToggleSource: xiang_ying_qie_huan_lai_yuan,
  }).catch(async() => {
    // 尝试读取文件内歌词
    // const path = await getDownloadFilePath(musicInfo, appSetting['download.savePath'])
    // if (path) {
    //   const rawlrcInfo = await window.lx.worker.main.getMusicFileLyric(path)
    //   if (rawlrcInfo) return buildLyricInfo(rawlrcInfo)
    // }

    throw new Error('failed')
  })
}
