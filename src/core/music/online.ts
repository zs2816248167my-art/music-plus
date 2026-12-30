import {
  saveLyric,
  saveMusicUrl,
  getMusicUrl as getStoreMusicUrl,
} from '@/utils/data'
import { updateListMusics } from '@/core/list'
import settingState from '@/store/setting/state'

import {
  buildLyricInfo,
  getPlayQuality,
  handleGetOnlineLyricInfo,
  handleGetOnlineMusicUrl,
  handleGetOnlinePicUrl,
  getCachedLyricInfo,
} from './utils'

const ge_qu_di_zhi_qing_qiu_lie_biao = new Map<string, Promise<string>>()

/* export const setMusicUrl = ({ musicInfo, type, url }: {
  musicInfo: LX.Music.MusicInfo
  type: LX.Quality
  url: string
}) => {
  saveMusicUrl(musicInfo, type, url)
}

export const setPic = (datas: {
  listId: string
  musicInfo: LX.Music.MusicInfo
  url: string
}) => {
  datas.musicInfo.img = datas.url
  updateMusicInfo({
    listId: datas.listId,
    id: datas.musicInfo.songmid,
    data: { img: datas.url },
    musicInfo: datas.musicInfo,
  })
}
 */


export const getMusicUrl = async({ musicInfo: ge_qu_xin_xi, quality: yin_zhi, isRefresh: shi_fou_shua_xin, allowToggleSource: yun_xu_qie_huan_lai_yuan = true, onToggleSource: jian_ting_qie_huan_lai_yuan = () => {} }: {
  musicInfo: LX.Music.MusicInfoOnline
  quality?: LX.Quality
  isRefresh: boolean
  allowToggleSource?: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<string> => {
  // if (!musicInfo._types[type]) {
  //   // 兼容旧版酷我源搜索列表过滤128k音质的bug
  //   if (!(musicInfo.source == 'kw' && type == '128k')) throw new Error('该歌曲没有可播放的音频')

  //   // return Promise.reject(new Error('该歌曲没有可播放的音频'))
  // }
  const mu_biao_yin_zhi = yin_zhi ?? getPlayQuality(settingState.setting['player.playQuality'], ge_qu_xin_xi)
  const dang_qian_yin_yuan = settingState.setting['common.apiSource'] ?? ''
  const qing_qiu_jian = `${dang_qian_yin_yuan}_${ge_qu_xin_xi.id}_${mu_biao_yin_zhi}`

  const jia_zai = async() => {
    if (!shi_fou_shua_xin) {
      const yi_huan_cun_di_zhi = await getStoreMusicUrl(ge_qu_xin_xi, mu_biao_yin_zhi, dang_qian_yin_yuan)
      if (yi_huan_cun_di_zhi) return yi_huan_cun_di_zhi
    }
    return handleGetOnlineMusicUrl({ musicInfo: ge_qu_xin_xi, quality: mu_biao_yin_zhi, onToggleSource: jian_ting_qie_huan_lai_yuan, isRefresh: shi_fou_shua_xin, allowToggleSource: yun_xu_qie_huan_lai_yuan }).then(({ url: di_zhi, quality: yi_jie_xi_yin_zhi, musicInfo: mu_biao_ge_qu_xin_xi, isFromCache: shi_fou_lai_zi_huan_cun }) => {
      if (mu_biao_ge_qu_xin_xi.id != ge_qu_xin_xi.id && !shi_fou_lai_zi_huan_cun) void saveMusicUrl(mu_biao_ge_qu_xin_xi, yi_jie_xi_yin_zhi, di_zhi, dang_qian_yin_yuan)
      void saveMusicUrl(ge_qu_xin_xi, yi_jie_xi_yin_zhi, di_zhi, dang_qian_yin_yuan)
      return di_zhi
    })
  }
  if (shi_fou_shua_xin) return jia_zai()
  const dai_chu_li = ge_qu_di_zhi_qing_qiu_lie_biao.get(qing_qiu_jian)
  if (dai_chu_li) return dai_chu_li
  const qing_qiu = jia_zai().finally(() => {
    if (ge_qu_di_zhi_qing_qiu_lie_biao.get(qing_qiu_jian) === qing_qiu) ge_qu_di_zhi_qing_qiu_lie_biao.delete(qing_qiu_jian)
  })
  ge_qu_di_zhi_qing_qiu_lie_biao.set(qing_qiu_jian, qing_qiu)
  return qing_qiu
}

export const getPicUrl = async({ musicInfo: ge_qu_xin_xi, listId: lie_biao_shi_biao_shi, isRefresh: shi_fou_shua_xin, allowToggleSource: yun_xu_qie_huan_lai_yuan = true, onToggleSource: jian_ting_qie_huan_lai_yuan = () => {} }: {
  musicInfo: LX.Music.MusicInfoOnline
  listId?: string | null
  isRefresh: boolean
  allowToggleSource?: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<string> => {
  if (ge_qu_xin_xi.meta.picUrl && !shi_fou_shua_xin) return ge_qu_xin_xi.meta.picUrl
  return handleGetOnlinePicUrl({ musicInfo: ge_qu_xin_xi, onToggleSource: jian_ting_qie_huan_lai_yuan, isRefresh: shi_fou_shua_xin, allowToggleSource: yun_xu_qie_huan_lai_yuan }).then(({ url: di_zhi, musicInfo: mu_biao_ge_qu_xin_xi, isFromCache: shi_fou_lai_zi_huan_cun }) => {
    // picRequest = null
    if (lie_biao_shi_biao_shi) {
      ge_qu_xin_xi.meta.picUrl = di_zhi
      void updateListMusics([{ id: lie_biao_shi_biao_shi, musicInfo: ge_qu_xin_xi }])
    }
    // savePic({ musicInfo, url, listId })
    return di_zhi
  })
}
export const getLyricInfo = async({ musicInfo: ge_qu_xin_xi, isRefresh: shi_fou_shua_xin, allowToggleSource: yun_xu_qie_huan_lai_yuan = true, onToggleSource: jian_ting_qie_huan_lai_yuan = () => {} }: {
  musicInfo: LX.Music.MusicInfoOnline
  isRefresh: boolean
  allowToggleSource?: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<LX.Player.LyricInfo> => {
  if (!shi_fou_shua_xin) {
    const ge_ci_xin_xi = await getCachedLyricInfo(ge_qu_xin_xi)
    if (ge_ci_xin_xi) return buildLyricInfo(ge_ci_xin_xi)
  }

  // lrcRequest = music[musicInfo.source].getLyric(musicInfo)
  return handleGetOnlineLyricInfo({ musicInfo: ge_qu_xin_xi, onToggleSource: jian_ting_qie_huan_lai_yuan, isRefresh: shi_fou_shua_xin, allowToggleSource: yun_xu_qie_huan_lai_yuan }).then(async({ lyricInfo: ge_ci_xin_xi, musicInfo: mu_biao_ge_qu_xin_xi, isFromCache: shi_fou_lai_zi_huan_cun }) => {
    // lrcRequest = null
    if (shi_fou_lai_zi_huan_cun) return buildLyricInfo(ge_ci_xin_xi)
    if (mu_biao_ge_qu_xin_xi.id == ge_qu_xin_xi.id) void saveLyric(ge_qu_xin_xi, ge_ci_xin_xi)
    else void saveLyric(mu_biao_ge_qu_xin_xi, ge_ci_xin_xi)

    return buildLyricInfo(ge_ci_xin_xi)
  })
}
