import musicSdk, { findMusic, findMusicIncremental } from '@/utils/musicSdk'
import {
  // getOtherSource as getOtherSourceFromStore,
  // saveOtherSource as saveOtherSourceFromStore,
  getMusicUrl as getStoreMusicUrl,
  getPlayerLyric as getStoreLyric,
} from '@/utils/data'
import { langS2T, toNewMusicInfo, toOldMusicInfo } from '@/utils'
import { assertApiSupport } from '@/utils/tools'
import settingState from '@/store/setting/state'
import { requestMsg } from '@/utils/message'
import BackgroundTimer from 'react-native-background-timer'
import { apis } from '@/utils/musicSdk/api-source'


const huo_qu_qi_ta_lai_yuan_cheng_nuo_zu = new Map()
export const existTimeExp = /\[\d{1,2}:.*\d{1,4}\]/
const qi_ta_lai_yuan_huan_cun = new Map<LX.Music.MusicInfo | LX.Download.ListItem, LX.Music.MusicInfoOnline[]>()

export const getOtherSource = async(yin_yue_xin_xi_12: LX.Music.MusicInfo | LX.Download.ListItem, shi_fou_shua_xin_9 = false): Promise<LX.Music.MusicInfoOnline[]> => {
  // if (!isRefresh) {
  //   const cachedInfo = await getOtherSourceFromStore(musicInfo.id)
  //   if (cachedInfo.length) return cachedInfo
  // }
  if (qi_ta_lai_yuan_huan_cun.has(yin_yue_xin_xi_12)) return qi_ta_lai_yuan_huan_cun.get(yin_yue_xin_xi_12)!
  let jian_ming: string
  let sou_suo_yin_yue_xin_xi: {
    name: string
    singer: string
    source: string
    albumName: string
    interval: string
  }
  if ('progress' in yin_yue_xin_xi_12) {
    jian_ming = `local_${yin_yue_xin_xi_12.id}`
    sou_suo_yin_yue_xin_xi = {
      name: yin_yue_xin_xi_12.metadata.musicInfo.name,
      singer: yin_yue_xin_xi_12.metadata.musicInfo.singer,
      source: yin_yue_xin_xi_12.metadata.musicInfo.source,
      albumName: yin_yue_xin_xi_12.metadata.musicInfo.meta.albumName,
      interval: yin_yue_xin_xi_12.metadata.musicInfo.interval ?? '',
    }
  } else {
    jian_ming = `${yin_yue_xin_xi_12.source}_${yin_yue_xin_xi_12.id}`
    sou_suo_yin_yue_xin_xi = {
      name: yin_yue_xin_xi_12.name,
      singer: yin_yue_xin_xi_12.singer,
      source: yin_yue_xin_xi_12.source,
      albumName: yin_yue_xin_xi_12.meta.albumName,
      interval: yin_yue_xin_xi_12.interval ?? '',
    }
  }
  if (huo_qu_qi_ta_lai_yuan_cheng_nuo_zu.has(jian_ming)) return huo_qu_qi_ta_lai_yuan_cheng_nuo_zu.get(jian_ming)

  const cheng_nuo = new Promise<LX.Music.MusicInfoOnline[]>((resolve, reject) => {
    let chao_shi: null | number = BackgroundTimer.setTimeout(() => {
      chao_shi = null
      reject(new Error('find music timeout'))
    }, 12_000)
    findMusic(sou_suo_yin_yue_xin_xi).then((qi_ta_lai_yuan_5) => {
      if (qi_ta_lai_yuan_huan_cun.size > 10) qi_ta_lai_yuan_huan_cun.clear()
      const lai_yuan = qi_ta_lai_yuan_5.map(toNewMusicInfo) as LX.Music.MusicInfoOnline[]
      qi_ta_lai_yuan_huan_cun.set(yin_yue_xin_xi_12, lai_yuan)
      resolve(lai_yuan)
    }).catch(reject).finally(() => {
      if (chao_shi) BackgroundTimer.clearTimeout(chao_shi)
    })
  }).then((qi_ta_lai_yuan_4) => {
    // if (otherSource.length) void saveOtherSourceFromStore(musicInfo.id, otherSource)
    return qi_ta_lai_yuan_4
  }).finally(() => {
    if (huo_qu_qi_ta_lai_yuan_cheng_nuo_zu.has(jian_ming)) huo_qu_qi_ta_lai_yuan_cheng_nuo_zu.delete(jian_ming)
  })
  huo_qu_qi_ta_lai_yuan_cheng_nuo_zu.set(jian_ming, cheng_nuo)
  return cheng_nuo
}

export const getOtherSourceIncremental = async(
  yin_yue_xin_xi_12: LX.Music.MusicInfo | LX.Download.ListItem,
  hui_diao_hou_xuan: (hou_xuan_zu: LX.Music.MusicInfoOnline[]) => void,
): Promise<LX.Music.MusicInfoOnline[]> => {
  const yi_huan_cun = qi_ta_lai_yuan_huan_cun.get(yin_yue_xin_xi_12)
  if (yi_huan_cun) {
    try { hui_diao_hou_xuan(yi_huan_cun) } catch {}
    return yi_huan_cun
  }
  const sou_suo_yin_yue_xin_xi = 'progress' in yin_yue_xin_xi_12
    ? {
        name: yin_yue_xin_xi_12.metadata.musicInfo.name,
        singer: yin_yue_xin_xi_12.metadata.musicInfo.singer,
        source: yin_yue_xin_xi_12.metadata.musicInfo.source,
        albumName: yin_yue_xin_xi_12.metadata.musicInfo.meta.albumName,
        interval: yin_yue_xin_xi_12.metadata.musicInfo.interval ?? '',
      }
    : {
        name: yin_yue_xin_xi_12.name,
        singer: yin_yue_xin_xi_12.singer,
        source: yin_yue_xin_xi_12.source,
        albumName: yin_yue_xin_xi_12.meta.albumName,
        interval: yin_yue_xin_xi_12.interval ?? '',
      }
  return new Promise<LX.Music.MusicInfoOnline[]>((resolve, reject) => {
    let yi_jie_shu = false
    const chao_shi = BackgroundTimer.setTimeout(() => {
      if (yi_jie_shu) return
      yi_jie_shu = true
      reject(new Error('find music timeout'))
    }, 12_000)
    findMusicIncremental(sou_suo_yin_yue_xin_xi, (pi_ci: any[]) => {
      if (yi_jie_shu || !Array.isArray(pi_ci) || !pi_ci.length) return
      try {
        hui_diao_hou_xuan(pi_ci.map(toNewMusicInfo) as LX.Music.MusicInfoOnline[])
      } catch {}
    }).then((quan_bu: any[]) => {
      if (yi_jie_shu) return
      yi_jie_shu = true
      BackgroundTimer.clearTimeout(chao_shi)
      if (qi_ta_lai_yuan_huan_cun.size > 10) qi_ta_lai_yuan_huan_cun.clear()
      const lai_yuan = quan_bu.map(toNewMusicInfo) as LX.Music.MusicInfoOnline[]
      qi_ta_lai_yuan_huan_cun.set(yin_yue_xin_xi_12, lai_yuan)
      resolve(lai_yuan)
    }).catch((cuo_wu: unknown) => {
      if (yi_jie_shu) return
      yi_jie_shu = true
      BackgroundTimer.clearTimeout(chao_shi)
      reject(cuo_wu)
    })
  })
}


export const buildLyricInfo = async(ge_ci_xin_xi_7: MakeOptional<LX.Player.LyricInfo, 'rawlrcInfo'>): Promise<LX.Player.LyricInfo> => {
  if (!settingState.setting['player.isS2t']) {
    // @ts-expect-error
    if (ge_ci_xin_xi_7.rawlrcInfo) return ge_ci_xin_xi_7
    return { ...ge_ci_xin_xi_7, rawlrcInfo: { ...ge_ci_xin_xi_7 } }
  }

  if (settingState.setting['player.isS2t']) {
    const ren_wu_zu = [
      ge_ci_xin_xi_7.lyric ? langS2T(ge_ci_xin_xi_7.lyric) : Promise.resolve(''),
      ge_ci_xin_xi_7.tlyric ? langS2T(ge_ci_xin_xi_7.tlyric) : Promise.resolve(''),
      ge_ci_xin_xi_7.rlyric ? langS2T(ge_ci_xin_xi_7.rlyric) : Promise.resolve(''),
      ge_ci_xin_xi_7.lxlyric ? langS2T(ge_ci_xin_xi_7.lxlyric) : Promise.resolve(''),
    ]
    if (ge_ci_xin_xi_7.rawlrcInfo) {
      ren_wu_zu.push(ge_ci_xin_xi_7.lyric ? langS2T(ge_ci_xin_xi_7.lyric) : Promise.resolve(''))
      ren_wu_zu.push(ge_ci_xin_xi_7.tlyric ? langS2T(ge_ci_xin_xi_7.tlyric) : Promise.resolve(''))
      ren_wu_zu.push(ge_ci_xin_xi_7.rlyric ? langS2T(ge_ci_xin_xi_7.rlyric) : Promise.resolve(''))
      ren_wu_zu.push(ge_ci_xin_xi_7.lxlyric ? langS2T(ge_ci_xin_xi_7.lxlyric) : Promise.resolve(''))
    }
    return Promise.all(ren_wu_zu).then(([ge_ci, yi_wen_ge_ci, luo_ma_ge_ci, zhu_zi_ge_ci, ge_ci_yuan_shi, tlyric_raw, rlyric_raw, lxlyric_raw]) => {
      const bian_liang_rawlrc_xin_xi = ge_ci_yuan_shi ? {
        lyric: ge_ci_yuan_shi,
        tlyric: tlyric_raw,
        rlyric: rlyric_raw,
        lxlyric: lxlyric_raw,
      } : {
        lyric: ge_ci,
        tlyric: yi_wen_ge_ci,
        rlyric: luo_ma_ge_ci,
        lxlyric: zhu_zi_ge_ci,
      }
      return {
        lyric: ge_ci,
        tlyric: yi_wen_ge_ci,
        rlyric: luo_ma_ge_ci,
        lxlyric: zhu_zi_ge_ci,
        rawlrcInfo: bian_liang_rawlrc_xin_xi,
      }
    })
  }

  // @ts-expect-error
  return ge_ci_xin_xi_7.rawlrcInfo ? ge_ci_xin_xi_7 : { ...ge_ci_xin_xi_7, rawlrcInfo: { ...ge_ci_xin_xi_7 } }
}

export const getCachedLyricInfo = async(yin_yue_xin_xi_11: LX.Music.MusicInfo): Promise<LX.Player.LyricInfo | null> => {
  let ge_ci_xin_xi_6 = await getStoreLyric(yin_yue_xin_xi_11)
  // lrcInfo = {}
  if (existTimeExp.test(ge_ci_xin_xi_6.lyric) && ge_ci_xin_xi_6.tlyric != null) {
    // if (musicInfo.lrc.startsWith('\ufeff[id:$00000000]')) {
    //   let str = musicInfo.lrc.replace('\ufeff[id:$00000000]\n', '')
    //   commit('setLrc', { musicInfo, lyric: str, tlyric: musicInfo.tlrc, lxlyric: musicInfo.tlrc })
    // } else if (musicInfo.lrc.startsWith('[id:$00000000]')) {
    //   let str = musicInfo.lrc.replace('[id:$00000000]\n', '')
    //   commit('setLrc', { musicInfo, lyric: str, tlyric: musicInfo.tlrc, lxlyric: musicInfo.tlrc })
    // }

    // if (lrcInfo.lxlyric == null) {
    //   switch (musicInfo.source) {
    //     case 'kg':
    //     case 'kw':
    //     case 'mg':
    //       break
    //     default:
    //       return lrcInfo
    //   }
    // } else
    if (ge_ci_xin_xi_6.rlyric == null) {
      if (!['wy', 'kg'].includes(yin_yue_xin_xi_11.source)) return ge_ci_xin_xi_6
    } else return ge_ci_xin_xi_6
  }
  return null
}

export const getOnlineOtherSourceMusicUrlByLocal = async(yin_yue_xin_xi_10: LX.Music.MusicInfoLocal, shi_fou_shua_xin_8: boolean): Promise<{
  url: string
  quality: LX.Quality
  isFromCache: boolean
}> => {
  if (!await global.lx.apiInitPromise[0]) throw new Error('source init failed')

  const yin_zhi_3 = '128k'

  const yi_huan_cun_di_zhi_2 = await getStoreMusicUrl(yin_yue_xin_xi_10, yin_zhi_3)
  if (yi_huan_cun_di_zhi_2 && !shi_fou_shua_xin_8) return { url: yi_huan_cun_di_zhi_2, quality: yin_zhi_3, isFromCache: true }

  let qing_qiu_cheng_nuo_9
  try {
    qing_qiu_cheng_nuo_9 = apis('local').getMusicUrl(toOldMusicInfo(yin_yue_xin_xi_10), null).promise
  } catch (cuo_wu_15: any) {
    qing_qiu_cheng_nuo_9 = Promise.reject(cuo_wu_15)
  }

  return qing_qiu_cheng_nuo_9.then(({ url: di_zhi_6 }: { url: string }) => {
    return { url: di_zhi_6, quality: yin_zhi_3, isFromCache: false }
  })
}

export const getOnlineOtherSourceLyricByLocal = async(yin_yue_xin_xi_9: LX.Music.MusicInfoLocal, shi_fou_shua_xin_7: boolean): Promise<{
  lyricInfo: LX.Music.LyricInfo
  isFromCache: boolean
}> => {
  if (!await global.lx.apiInitPromise[0]) throw new Error('source init failed')

  const ge_ci_xin_xi_5 = await getCachedLyricInfo(yin_yue_xin_xi_9)
  if (ge_ci_xin_xi_5 && !shi_fou_shua_xin_7) return { lyricInfo: ge_ci_xin_xi_5, isFromCache: true }

  let qing_qiu_cheng_nuo_8
  try {
    qing_qiu_cheng_nuo_8 = apis('local').getLyric(toOldMusicInfo(yin_yue_xin_xi_9)).promise
  } catch (cuo_wu_14: any) {
    qing_qiu_cheng_nuo_8 = Promise.reject(cuo_wu_14)
  }

  return qing_qiu_cheng_nuo_8.then((ge_ci_xin_xi_4: LX.Music.LyricInfo) => {
    return { lyricInfo: ge_ci_xin_xi_4, isFromCache: false }
  })
}

export const getOnlineOtherSourcePicByLocal = async(yin_yue_xin_xi_8: LX.Music.MusicInfoLocal): Promise<{
  url: string
}> => {
  if (!await global.lx.apiInitPromise[0]) throw new Error('source init failed')

  let qing_qiu_cheng_nuo_7
  try {
    qing_qiu_cheng_nuo_7 = apis('local').getPic(toOldMusicInfo(yin_yue_xin_xi_8)).promise
  } catch (cuo_wu_13: any) {
    qing_qiu_cheng_nuo_7 = Promise.reject(cuo_wu_13)
  }

  return qing_qiu_cheng_nuo_7.then((di_zhi_5: string) => {
    return { url: di_zhi_5 }
  })
}

export const TRY_QUALITYS_LIST = ['flac24bit', 'flac', '320k'] as const
type TryQualityType = typeof TRY_QUALITYS_LIST[number]
export const getPlayQuality = (gao_yin_zhi: LX.Quality, yin_yue_xin_xi_7: LX.Music.MusicInfoOnline): LX.Quality => {
  let lei_xing_3: LX.Quality = '128k'
  if (TRY_QUALITYS_LIST.includes(gao_yin_zhi as TryQualityType)) {
    let lie_biao = global.lx.qualityList[yin_yue_xin_xi_7.source]

    let fan_yi = TRY_QUALITYS_LIST
      .slice(TRY_QUALITYS_LIST.indexOf(gao_yin_zhi as TryQualityType))
      .find(cha_xun => yin_yue_xin_xi_7.meta._qualitys[cha_xun] && lie_biao?.includes(cha_xun))

    if (fan_yi) lei_xing_3 = fan_yi
  }
  return lei_xing_3
}

export const getOnlineOtherSourceMusicUrl = async({ musicInfos: yin_yue_xin_xi_zu_3, quality: yin_zhi_2, onToggleSource: xiang_ying_qie_huan_lai_yuan_6, isRefresh: shi_fou_shua_xin_6, retryedSource: yi_chong_shi_lai_yuan_3 = [] }: {
  musicInfos: LX.Music.MusicInfoOnline[]
  quality?: LX.Quality
  onToggleSource: (musicInfo?: LX.Music.MusicInfoOnline) => void
  isRefresh: boolean
  retryedSource?: LX.OnlineSource[]
}): Promise<{
  url: string
  musicInfo: LX.Music.MusicInfoOnline
  quality: LX.Quality
  isFromCache: boolean
}> => {
  if (!await global.lx.apiInitPromise[0]) throw new Error('source init failed')

  let yin_yue_xin_xi_6: LX.Music.MusicInfoOnline | null = null
  let tiao_mu_yin_zhi: LX.Quality | null = null
  // eslint-disable-next-line no-cond-assign
  while (yin_yue_xin_xi_6 = (yin_yue_xin_xi_zu_3.shift()!)) {
    if (yi_chong_shi_lai_yuan_3.includes(yin_yue_xin_xi_6.source)) continue
    yi_chong_shi_lai_yuan_3.push(yin_yue_xin_xi_6.source)
    if (!assertApiSupport(yin_yue_xin_xi_6.source)) continue
    tiao_mu_yin_zhi = yin_zhi_2 ?? getPlayQuality(settingState.setting['player.playQuality'], yin_yue_xin_xi_6)
    if (!yin_yue_xin_xi_6.meta._qualitys[tiao_mu_yin_zhi]) continue

    console.log('try toggle to: ', yin_yue_xin_xi_6.source, yin_yue_xin_xi_6.name, yin_yue_xin_xi_6.singer, yin_yue_xin_xi_6.interval)
    xiang_ying_qie_huan_lai_yuan_6(yin_yue_xin_xi_6)
    break
  }
  if (!yin_yue_xin_xi_6 || !tiao_mu_yin_zhi) throw new Error(global.i18n.t('toggle_source_failed'))

  const yi_huan_cun_di_zhi = await getStoreMusicUrl(yin_yue_xin_xi_6, tiao_mu_yin_zhi)
  if (yi_huan_cun_di_zhi && !shi_fou_shua_xin_6) return { url: yi_huan_cun_di_zhi, musicInfo: yin_yue_xin_xi_6, quality: tiao_mu_yin_zhi, isFromCache: true }

  let qing_qiu_cheng_nuo_6
  try {
    qing_qiu_cheng_nuo_6 = musicSdk[yin_yue_xin_xi_6.source].getMusicUrl(toOldMusicInfo(yin_yue_xin_xi_6), tiao_mu_yin_zhi).promise
  } catch (cuo_wu_12: any) {
    qing_qiu_cheng_nuo_6 = Promise.reject(cuo_wu_12)
  }
  // retryedSource.includes(musicInfo.source)
  // eslint-disable-next-line @typescript-eslint/promise-function-async
  return qing_qiu_cheng_nuo_6.then(({ url: di_zhi_4, type: lei_xing_2 }: { url: string, type: LX.Quality }) => {
    return { musicInfo: yin_yue_xin_xi_6, url: di_zhi_4, quality: lei_xing_2, isFromCache: false }
    // eslint-disable-next-line @typescript-eslint/promise-function-async
  }).catch((cuo_wu_11: any) => {
    if (cuo_wu_11.message == requestMsg.tooManyRequests) throw cuo_wu_11
    console.log(cuo_wu_11)
    return getOnlineOtherSourceMusicUrl({ musicInfos: yin_yue_xin_xi_zu_3, quality: yin_zhi_2, onToggleSource: xiang_ying_qie_huan_lai_yuan_6, isRefresh: shi_fou_shua_xin_6, retryedSource: yi_chong_shi_lai_yuan_3 })
  })
}

/**
 * 获取在线音乐URL
 */
export const handleGetOnlineMusicUrl = async({ musicInfo: yin_yue_xin_xi_5, quality: yin_zhi, onToggleSource: xiang_ying_qie_huan_lai_yuan_5, isRefresh: shi_fou_shua_xin_5, allowToggleSource: yun_xu_qie_huan_lai_yuan_3 }: {
  musicInfo: LX.Music.MusicInfoOnline
  quality?: LX.Quality
  isRefresh: boolean
  allowToggleSource: boolean
  onToggleSource: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<{
  url: string
  musicInfo: LX.Music.MusicInfoOnline
  quality: LX.Quality
  isFromCache: boolean
}> => {
  if (!await global.lx.apiInitPromise[0]) throw new Error('source init failed')
  // console.log(musicInfo.source)
  const mu_biao_yin_zhi = yin_zhi ?? getPlayQuality(settingState.setting['player.playQuality'], yin_yue_xin_xi_5)

  let qing_qiu_cheng_nuo_5
  try {
    qing_qiu_cheng_nuo_5 = musicSdk[yin_yue_xin_xi_5.source].getMusicUrl(toOldMusicInfo(yin_yue_xin_xi_5), mu_biao_yin_zhi).promise
  } catch (cuo_wu_10: any) {
    qing_qiu_cheng_nuo_5 = Promise.reject(cuo_wu_10)
  }
  return qing_qiu_cheng_nuo_5.then(({ url: di_zhi_3, type: lei_xing }: { url: string, type: LX.Quality }) => {
    return { musicInfo: yin_yue_xin_xi_5, url: di_zhi_3, quality: lei_xing, isFromCache: false }
  }).catch(async(cuo_wu_9: any) => {
    console.log(cuo_wu_9)
    if (!yun_xu_qie_huan_lai_yuan_3 || cuo_wu_9.message == requestMsg.tooManyRequests) throw cuo_wu_9
    xiang_ying_qie_huan_lai_yuan_5()
    // eslint-disable-next-line @typescript-eslint/promise-function-async
    return getOtherSource(yin_yue_xin_xi_5).then(qi_ta_lai_yuan_3 => {
      // console.log('find otherSource', otherSource.length)
      if (qi_ta_lai_yuan_3.length) {
        return getOnlineOtherSourceMusicUrl({
          musicInfos: [...qi_ta_lai_yuan_3],
          onToggleSource: xiang_ying_qie_huan_lai_yuan_5,
          quality: yin_zhi,
          isRefresh: shi_fou_shua_xin_5,
          retryedSource: [yin_yue_xin_xi_5.source],
        })
      }
      throw cuo_wu_9
    })
  })
}


export const getOnlineOtherSourcePicUrl = async({ musicInfos: yin_yue_xin_xi_zu_2, onToggleSource: xiang_ying_qie_huan_lai_yuan_4, isRefresh: shi_fou_shua_xin_4, retryedSource: yi_chong_shi_lai_yuan_2 = [] }: {
  musicInfos: LX.Music.MusicInfoOnline[]
  onToggleSource: (musicInfo?: LX.Music.MusicInfoOnline) => void
  isRefresh: boolean
  retryedSource?: LX.OnlineSource[]
}): Promise<{
  url: string
  musicInfo: LX.Music.MusicInfoOnline
  isFromCache: boolean
}> => {
  let yin_yue_xin_xi_4: LX.Music.MusicInfoOnline | null = null
  // eslint-disable-next-line no-cond-assign
  while (yin_yue_xin_xi_4 = (yin_yue_xin_xi_zu_2.shift()!)) {
    if (yi_chong_shi_lai_yuan_2.includes(yin_yue_xin_xi_4.source)) continue
    yi_chong_shi_lai_yuan_2.push(yin_yue_xin_xi_4.source)
    // if (!assertApiSupport(musicInfo.source)) continue
    console.log('try toggle to: ', yin_yue_xin_xi_4.source, yin_yue_xin_xi_4.name, yin_yue_xin_xi_4.singer, yin_yue_xin_xi_4.interval)
    xiang_ying_qie_huan_lai_yuan_4(yin_yue_xin_xi_4)
    break
  }
  if (!yin_yue_xin_xi_4) throw new Error(global.i18n.t('toggle_source_failed'))

  if (yin_yue_xin_xi_4.meta.picUrl && !shi_fou_shua_xin_4) return { musicInfo: yin_yue_xin_xi_4, url: yin_yue_xin_xi_4.meta.picUrl, isFromCache: true }

  let qing_qiu_cheng_nuo_4
  try {
    qing_qiu_cheng_nuo_4 = musicSdk[yin_yue_xin_xi_4.source].getPic(toOldMusicInfo(yin_yue_xin_xi_4))
  } catch (cuo_wu_8: any) {
    qing_qiu_cheng_nuo_4 = Promise.reject(cuo_wu_8)
  }
  // retryedSource.includes(musicInfo.source)
  return qing_qiu_cheng_nuo_4.then((di_zhi_2: string) => {
    return { musicInfo: yin_yue_xin_xi_4, url: di_zhi_2, isFromCache: false }
    // eslint-disable-next-line @typescript-eslint/promise-function-async
  }).catch((cuo_wu_7: any) => {
    console.log(cuo_wu_7)
    return getOnlineOtherSourcePicUrl({ musicInfos: yin_yue_xin_xi_zu_2, onToggleSource: xiang_ying_qie_huan_lai_yuan_4, isRefresh: shi_fou_shua_xin_4, retryedSource: yi_chong_shi_lai_yuan_2 })
  })
}

/**
 * 获取在线歌曲封面
 */
export const handleGetOnlinePicUrl = async({ musicInfo: yin_yue_xin_xi_3, isRefresh: shi_fou_shua_xin_3, onToggleSource: xiang_ying_qie_huan_lai_yuan_3, allowToggleSource: yun_xu_qie_huan_lai_yuan_2 }: {
  musicInfo: LX.Music.MusicInfoOnline
  onToggleSource: (musicInfo?: LX.Music.MusicInfoOnline) => void
  isRefresh: boolean
  allowToggleSource: boolean
}): Promise<{
  url: string
  musicInfo: LX.Music.MusicInfoOnline
  isFromCache: boolean
}> => {
  // console.log(musicInfo.source)
  let qing_qiu_cheng_nuo_3
  try {
    qing_qiu_cheng_nuo_3 = musicSdk[yin_yue_xin_xi_3.source].getPic(toOldMusicInfo(yin_yue_xin_xi_3))
  } catch (cuo_wu_6) {
    qing_qiu_cheng_nuo_3 = Promise.reject(cuo_wu_6)
  }
  return qing_qiu_cheng_nuo_3.then((di_zhi: string) => {
    return { musicInfo: yin_yue_xin_xi_3, url: di_zhi, isFromCache: false }
  }).catch(async(cuo_wu_5: any) => {
    console.log(cuo_wu_5)
    if (!yun_xu_qie_huan_lai_yuan_2) throw cuo_wu_5
    xiang_ying_qie_huan_lai_yuan_3()
    // eslint-disable-next-line @typescript-eslint/promise-function-async
    return getOtherSource(yin_yue_xin_xi_3).then(qi_ta_lai_yuan_2 => {
      // console.log('find otherSource', otherSource.length)
      if (qi_ta_lai_yuan_2.length) {
        return getOnlineOtherSourcePicUrl({
          musicInfos: [...qi_ta_lai_yuan_2],
          onToggleSource: xiang_ying_qie_huan_lai_yuan_3,
          isRefresh: shi_fou_shua_xin_3,
          retryedSource: [yin_yue_xin_xi_3.source],
        })
      }
      throw cuo_wu_5
    })
  })
}


export const getOnlineOtherSourceLyricInfo = async({ musicInfos: yin_yue_xin_xi_zu, onToggleSource: xiang_ying_qie_huan_lai_yuan_2, isRefresh: shi_fou_shua_xin_2, retryedSource: yi_chong_shi_lai_yuan = [] }: {
  musicInfos: LX.Music.MusicInfoOnline[]
  onToggleSource: (musicInfo?: LX.Music.MusicInfoOnline) => void
  isRefresh: boolean
  retryedSource?: LX.OnlineSource[]
}): Promise<{
  lyricInfo: LX.Music.LyricInfo | LX.Player.LyricInfo
  musicInfo: LX.Music.MusicInfoOnline
  isFromCache: boolean
}> => {
  let yin_yue_xin_xi_2: LX.Music.MusicInfoOnline | null = null
  // eslint-disable-next-line no-cond-assign
  while (yin_yue_xin_xi_2 = (yin_yue_xin_xi_zu.shift()!)) {
    if (yi_chong_shi_lai_yuan.includes(yin_yue_xin_xi_2.source)) continue
    yi_chong_shi_lai_yuan.push(yin_yue_xin_xi_2.source)
    // if (!assertApiSupport(musicInfo.source)) continue
    console.log('try toggle to: ', yin_yue_xin_xi_2.source, yin_yue_xin_xi_2.name, yin_yue_xin_xi_2.singer, yin_yue_xin_xi_2.interval)
    xiang_ying_qie_huan_lai_yuan_2(yin_yue_xin_xi_2)
    break
  }
  if (!yin_yue_xin_xi_2) throw new Error(global.i18n.t('toggle_source_failed'))

  if (!shi_fou_shua_xin_2) {
    const ge_ci_xin_xi_3 = await getCachedLyricInfo(yin_yue_xin_xi_2)
    if (ge_ci_xin_xi_3) return { musicInfo: yin_yue_xin_xi_2, lyricInfo: ge_ci_xin_xi_3, isFromCache: true }
  }

  let qing_qiu_cheng_nuo_2
  try {
    qing_qiu_cheng_nuo_2 = musicSdk[yin_yue_xin_xi_2.source].getLyric(toOldMusicInfo(yin_yue_xin_xi_2)).promise
  } catch (cuo_wu_4: any) {
    qing_qiu_cheng_nuo_2 = Promise.reject(cuo_wu_4)
  }
  // retryedSource.includes(musicInfo.source)
  return qing_qiu_cheng_nuo_2.then(async(ge_ci_xin_xi_2: LX.Music.LyricInfo) => {
    return existTimeExp.test(ge_ci_xin_xi_2.lyric) ? {
      lyricInfo: ge_ci_xin_xi_2,
      musicInfo: yin_yue_xin_xi_2,
      isFromCache: false,
    } : Promise.reject(new Error('failed'))
    // eslint-disable-next-line @typescript-eslint/promise-function-async
  }).catch((cuo_wu_3: any) => {
    console.log(cuo_wu_3)
    return getOnlineOtherSourceLyricInfo({ musicInfos: yin_yue_xin_xi_zu, onToggleSource: xiang_ying_qie_huan_lai_yuan_2, isRefresh: shi_fou_shua_xin_2, retryedSource: yi_chong_shi_lai_yuan })
  })
}

/**
 * 获取在线歌词信息
 */
export const handleGetOnlineLyricInfo = async({ musicInfo: yin_yue_xin_xi, onToggleSource: xiang_ying_qie_huan_lai_yuan, isRefresh: shi_fou_shua_xin, allowToggleSource: yun_xu_qie_huan_lai_yuan }: {
  musicInfo: LX.Music.MusicInfoOnline
  onToggleSource: (musicInfo?: LX.Music.MusicInfoOnline) => void
  isRefresh: boolean
  allowToggleSource: boolean
}): Promise<{
  musicInfo: LX.Music.MusicInfoOnline
  lyricInfo: LX.Music.LyricInfo | LX.Player.LyricInfo
  isFromCache: boolean
}> => {
  // console.log(musicInfo.source)
  let qing_qiu_cheng_nuo
  try {
    qing_qiu_cheng_nuo = musicSdk[yin_yue_xin_xi.source].getLyric(toOldMusicInfo(yin_yue_xin_xi)).promise
  } catch (cuo_wu_2) {
    qing_qiu_cheng_nuo = Promise.reject(cuo_wu_2)
  }
  return qing_qiu_cheng_nuo.then(async(ge_ci_xin_xi: LX.Music.LyricInfo) => {
    return existTimeExp.test(ge_ci_xin_xi.lyric) ? {
      musicInfo: yin_yue_xin_xi,
      lyricInfo: ge_ci_xin_xi,
      isFromCache: false,
    } : Promise.reject(new Error('failed'))
  }).catch(async(cuo_wu: any) => {
    console.log(cuo_wu)
    if (!yun_xu_qie_huan_lai_yuan) throw cuo_wu

    xiang_ying_qie_huan_lai_yuan()
    // eslint-disable-next-line @typescript-eslint/promise-function-async
    return getOtherSource(yin_yue_xin_xi).then(qi_ta_lai_yuan => {
      // console.log('find otherSource', otherSource.length)
      if (qi_ta_lai_yuan.length) {
        return getOnlineOtherSourceLyricInfo({
          musicInfos: [...qi_ta_lai_yuan],
          onToggleSource: xiang_ying_qie_huan_lai_yuan,
          isRefresh: shi_fou_shua_xin,
          retryedSource: [yin_yue_xin_xi.source],
        })
      }
      throw cuo_wu
    })
  })
}
