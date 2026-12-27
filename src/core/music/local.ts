
import { saveLyric, saveMusicUrl } from '@/utils/data'
import { updateListMusics } from '@/core/list'
import {
  buildLyricInfo,
  getCachedLyricInfo,
  getOnlineOtherSourceLyricByLocal,
  getOnlineOtherSourceLyricInfo,
  getOnlineOtherSourceMusicUrl,
  getOnlineOtherSourceMusicUrlByLocal,
  getOnlineOtherSourcePicByLocal,
  getOnlineOtherSourcePicUrl,
  getOtherSource,
} from './utils'
import { getLocalFilePath } from '@/utils/music'
import { readLyric, readPic } from '@/utils/localMediaMetadata'
import { stat } from '@/utils/fs'

const huo_qu_qi_ta_lai_yuan_bian_liang_by_ben_di = async<T>(yin_yue_xin_xi_4: LX.Music.MusicInfoLocal, chu_li_qi: (infos: LX.Music.MusicInfoOnline[]) => Promise<T>) => {
  let jie_guo_2: LX.Music.MusicInfoOnline[] = []
  jie_guo_2 = await getOtherSource(yin_yue_xin_xi_4)
  if (jie_guo_2.length) try { return await chu_li_qi(jie_guo_2) } catch {}
  if (yin_yue_xin_xi_4.name.includes('-')) {
    const [ming_cheng_2, ge_shou_2] = yin_yue_xin_xi_4.name.split('-').map(shu_zhi_2 => shu_zhi_2.trim())
    jie_guo_2 = await getOtherSource({
      ...yin_yue_xin_xi_4,
      name: ming_cheng_2,
      singer: ge_shou_2,
    }, true)
    if (jie_guo_2.length) try { return await chu_li_qi(jie_guo_2) } catch {}
    jie_guo_2 = await getOtherSource({
      ...yin_yue_xin_xi_4,
      name: ge_shou_2,
      singer: ming_cheng_2,
    }, true)
    if (jie_guo_2.length) try { return await chu_li_qi(jie_guo_2) } catch {}
  }
  let wen_jian_ming_cheng = (await stat(yin_yue_xin_xi_4.meta.filePath).catch(() => ({ name: null }))).name ?? yin_yue_xin_xi_4.meta.filePath.split(/\/|\\/).at(-1)
  if (wen_jian_ming_cheng) {
    wen_jian_ming_cheng = wen_jian_ming_cheng.substring(0, wen_jian_ming_cheng.lastIndexOf('.'))
    if (wen_jian_ming_cheng != yin_yue_xin_xi_4.name) {
      if (wen_jian_ming_cheng.includes('-')) {
        const [ming_cheng, ge_shou] = wen_jian_ming_cheng.split('-').map(shu_zhi => shu_zhi.trim())
        jie_guo_2 = await getOtherSource({
          ...yin_yue_xin_xi_4,
          name: ming_cheng,
          singer: ge_shou,
        }, true)
        if (jie_guo_2.length) try { return await chu_li_qi(jie_guo_2) } catch {}
        jie_guo_2 = await getOtherSource({
          ...yin_yue_xin_xi_4,
          name: ge_shou,
          singer: ming_cheng,
        }, true)
      } else {
        jie_guo_2 = await getOtherSource({
          ...yin_yue_xin_xi_4,
          name: wen_jian_ming_cheng,
          singer: '',
        }, true)
      }
      if (jie_guo_2.length) try { return await chu_li_qi(jie_guo_2) } catch {}
    }
  }

  throw new Error('source not found')
}

export const getMusicUrl = async({ musicInfo: yin_yue_xin_xi_3, isRefresh: shi_fou_shua_xin_3, allowToggleSource: yun_xu_qie_huan_lai_yuan = true, onToggleSource: xiang_ying_qie_huan_lai_yuan_3 = () => {} }: {
  musicInfo: LX.Music.MusicInfoLocal
  isRefresh: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
  allowToggleSource?: boolean
}): Promise<string> => {
  if (!shi_fou_shua_xin_3) {
    const lu_jing = await getLocalFilePath(yin_yue_xin_xi_3)
    // console.log(path)
    if (lu_jing) return lu_jing
  }

  try {
    return await getOnlineOtherSourceMusicUrlByLocal(yin_yue_xin_xi_3, shi_fou_shua_xin_3).then(({ url: di_zhi_4, quality: yin_zhi, isFromCache: shi_fou_lai_zi_huan_cun_5 }) => {
      if (!shi_fou_lai_zi_huan_cun_5) void saveMusicUrl(yin_yue_xin_xi_3, yin_zhi, di_zhi_4)
      return di_zhi_4
    })
  } catch {}

  if (!yun_xu_qie_huan_lai_yuan) throw new Error('failed')

  xiang_ying_qie_huan_lai_yuan_3()
  return huo_qu_qi_ta_lai_yuan_bian_liang_by_ben_di(yin_yue_xin_xi_3, async(qi_ta_lai_yuan_3) => {
    return getOnlineOtherSourceMusicUrl({ musicInfos: [...qi_ta_lai_yuan_3], onToggleSource: xiang_ying_qie_huan_lai_yuan_3, isRefresh: shi_fou_shua_xin_3 }).then(({ url: di_zhi_3, quality: mu_biao_yin_zhi, musicInfo: mu_biao_yin_yue_xin_xi_3, isFromCache: shi_fou_lai_zi_huan_cun_4 }) => {
      // saveLyric(musicInfo, data.lyricInfo)
      if (!shi_fou_lai_zi_huan_cun_4) void saveMusicUrl(mu_biao_yin_yue_xin_xi_3, mu_biao_yin_zhi, di_zhi_3)

      // TODO: save url ?
      return di_zhi_3
    })
  })
}

export const getPicUrl = async({ musicInfo: yin_yue_xin_xi_2, listId: lie_biao_shi, isRefresh: shi_fou_shua_xin_2, skipFilePic: tiao_guo_wen_jian_tu_pian, onToggleSource: xiang_ying_qie_huan_lai_yuan_2 = () => {} }: {
  musicInfo: LX.Music.MusicInfoLocal
  listId?: string | null
  isRefresh: boolean
  skipFilePic?: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<string> => {
  if (!shi_fou_shua_xin_2 && !tiao_guo_wen_jian_tu_pian) {
    let tu_pian = await readPic(yin_yue_xin_xi_2.meta.filePath).catch(() => null)
    if (tu_pian) {
      if (tu_pian.startsWith('/')) tu_pian = `file://${tu_pian}`
      return tu_pian
    }

    if (yin_yue_xin_xi_2.meta.picUrl) return yin_yue_xin_xi_2.meta.picUrl
  }

  try {
    return await getOnlineOtherSourcePicByLocal(yin_yue_xin_xi_2).then(({ url: di_zhi_2 }) => {
      return di_zhi_2
    })
  } catch {}

  xiang_ying_qie_huan_lai_yuan_2()
  return huo_qu_qi_ta_lai_yuan_bian_liang_by_ben_di(yin_yue_xin_xi_2, async(qi_ta_lai_yuan_2) => {
    return getOnlineOtherSourcePicUrl({ musicInfos: [...qi_ta_lai_yuan_2], onToggleSource: xiang_ying_qie_huan_lai_yuan_2, isRefresh: shi_fou_shua_xin_2 }).then(({ url: di_zhi, musicInfo: mu_biao_yin_yue_xin_xi_2, isFromCache: shi_fou_lai_zi_huan_cun_3 }) => {
      if (lie_biao_shi) {
        yin_yue_xin_xi_2.meta.picUrl = di_zhi
        void updateListMusics([{ id: lie_biao_shi, musicInfo: yin_yue_xin_xi_2 }])
      }

      return di_zhi
    })
  })
}

export const parseLyric = (ge_ci_6: string): LX.Music.LyricInfo => {
  const xiao_yan_bian_liang_awlrc = (ge_ci_5: string) => {
    return /(?:^|\s*)\[\d+:\d+(?:\.\d+)]<\d+,\d+>.+$/m.test(ge_ci_5)
  }
  const bian_liang_verifylrc = (ge_ci_4: string) => {
    return /(?:^|\s*)\[\d+:\d+(?:\.\d+)].+$/m.test(ge_ci_4)
  }
  const ge_ci_biao_qian_zu = {
    awlrc: {
      name: 'lxlyric',
      verify: xiao_yan_bian_liang_awlrc,
    },
    lrc: {
      name: 'lyric',
      verify: bian_liang_verifylrc,
    },
    tlrc: {
      name: 'tlyric',
      verify: bian_liang_verifylrc,
    },
    rlrc: {
      name: 'rlyric',
      verify: bian_liang_verifylrc,
    },
  } as const
  const biao_qian_zheng_ze = /(?:^|\n\s*)\[awlrc:([^\]]+)]/i
  const ge_ci_zheng_ze = /^(lrc|awlrc|tlrc|rlrc):([^,]+)$/i
  const jie_xi = (nei_rong: string) => {
    const ge_ci_xin_xi_4: Partial<LX.Music.LyricInfo> = {}
    const ge_ci_zu = nei_rong.trim().split(',')
    for (const ge_ci_3 of ge_ci_zu) {
      const jie_guo = ge_ci_zheng_ze.exec(ge_ci_3.trim())
      if (!jie_guo) continue
      const mu_biao = ge_ci_biao_qian_zu[jie_guo[1].toLowerCase() as 'tlrc' | 'rlrc' | 'lrc' | 'awlrc']
      if (!mu_biao) continue
      const shu_ju = Buffer.from(jie_guo[2], 'base64').toString('utf-8').trim()
      if (mu_biao.verify(shu_ju)) ge_ci_xin_xi_4[mu_biao.name] = shu_ju
    }
    return ge_ci_xin_xi_4
  }
  let yi_jie_xi_xin_xi: Partial<LX.Music.LyricInfo> = {}
  let ge_ci_2 = ge_ci_6.replace(biao_qian_zheng_ze, (_: string, can_shu_1: string) => {
    yi_jie_xi_xin_xi = jie_xi(can_shu_1)
    return ''
  }).trim()
  return { lyric: ge_ci_2, ...yi_jie_xi_xin_xi }
}

const huo_qu_yin_yue_wen_jian_ge_ci = async(wen_jian_lu_jing: string) => {
  const ge_ci = await readLyric(wen_jian_lu_jing).catch(() => null)
  if (!ge_ci) return null
  return parseLyric(ge_ci)
}
export const getLyricInfo = async({ musicInfo: yin_yue_xin_xi, isRefresh: shi_fou_shua_xin, skipFileLyric: tiao_guo_wen_jian_ge_ci, onToggleSource: xiang_ying_qie_huan_lai_yuan = () => {} }: {
  musicInfo: LX.Music.MusicInfoLocal
  skipFileLyric?: boolean
  isRefresh: boolean
  onToggleSource?: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<LX.Player.LyricInfo> => {
  if (!shi_fou_shua_xin && !tiao_guo_wen_jian_ge_ci) {
    // const lyricInfo = await getCachedLyricInfo(musicInfo)
    // if (lyricInfo?.rawlrcInfo.lyric && lyricInfo.lyric != lyricInfo.rawlrcInfo.lyric) {
    //   // 存在已编辑歌词
    //   return buildLyricInfo(lyricInfo)
    // }

    // 尝试读取文件内歌词
    const bian_liang_rawlrc_xin_xi = await huo_qu_yin_yue_wen_jian_ge_ci(yin_yue_xin_xi.meta.filePath)
    if (bian_liang_rawlrc_xin_xi) return buildLyricInfo(bian_liang_rawlrc_xin_xi)

    const ge_ci_xin_xi_3 = await getCachedLyricInfo(yin_yue_xin_xi)
    if (ge_ci_xin_xi_3?.lyric) return buildLyricInfo(ge_ci_xin_xi_3)
  }

  try {
    // eslint-disable-next-line @typescript-eslint/promise-function-async
    return await getOnlineOtherSourceLyricByLocal(yin_yue_xin_xi, shi_fou_shua_xin).then(({ lyricInfo: ge_ci_xin_xi_2, isFromCache: shi_fou_lai_zi_huan_cun_2 }) => {
      if (!shi_fou_lai_zi_huan_cun_2) void saveLyric(yin_yue_xin_xi, ge_ci_xin_xi_2)
      return buildLyricInfo(ge_ci_xin_xi_2)
    })
  } catch {}

  xiang_ying_qie_huan_lai_yuan()
  return huo_qu_qi_ta_lai_yuan_bian_liang_by_ben_di(yin_yue_xin_xi, async(qi_ta_lai_yuan) => {
    return getOnlineOtherSourceLyricInfo({ musicInfos: [...qi_ta_lai_yuan], onToggleSource: xiang_ying_qie_huan_lai_yuan, isRefresh: shi_fou_shua_xin }).then(async({ lyricInfo: ge_ci_xin_xi, musicInfo: mu_biao_yin_yue_xin_xi, isFromCache: shi_fou_lai_zi_huan_cun }) => {
      void saveLyric(yin_yue_xin_xi, ge_ci_xin_xi)

      if (shi_fou_lai_zi_huan_cun) return buildLyricInfo(ge_ci_xin_xi)
      void saveLyric(mu_biao_yin_yue_xin_xi, ge_ci_xin_xi)

      return buildLyricInfo(ge_ci_xin_xi)
    })
  })
}
