import { dateFormat } from './common'
import he from 'he'

export { tranditionalize as langS2T } from '@/utils/simplify-chinese-main'

export * from './common'

// https://stackoverflow.com/a/53387532
export function compareVer(dang_qian_ban_ben: string, mu_biao_ban_ben: string): -1 | 0 | 1 {
  // treat non-numerical characters as lower version
  // replacing them with a negative number based on charcode of each character
  const bian_liang_fix = (wen_ben_3: string) => `.${wen_ben_3.toLowerCase().charCodeAt(0) - 2147483647}.`

  const dang_qian_ban_ben_shu_zu: Array<string | number> = ('' + dang_qian_ban_ben).replace(/[^0-9.]/g, bian_liang_fix).split('.')
  const mu_biao_ban_ben_shu_zu: Array<string | number> = ('' + mu_biao_ban_ben).replace(/[^0-9.]/g, bian_liang_fix).split('.')
  let xiang = Math.max(dang_qian_ban_ben_shu_zu.length, mu_biao_ban_ben_shu_zu.length)
  for (let suo_yin = 0; suo_yin < xiang; suo_yin++) {
    // convert to integer the most efficient way
    dang_qian_ban_ben_shu_zu[suo_yin] = ~~dang_qian_ban_ben_shu_zu[suo_yin]
    mu_biao_ban_ben_shu_zu[suo_yin] = ~~mu_biao_ban_ben_shu_zu[suo_yin]
    if (dang_qian_ban_ben_shu_zu[suo_yin] > mu_biao_ban_ben_shu_zu[suo_yin]) return 1
    else if (dang_qian_ban_ben_shu_zu[suo_yin] < mu_biao_ban_ben_shu_zu[suo_yin]) return -1
  }
  return 0
}


export const toNewMusicInfo = (jiu_yin_yue_xin_xi: any): LX.Music.MusicInfo => {
  const yuan_shu_ju: Record<string, any> = {
    songId: jiu_yin_yue_xin_xi.songmid, // 歌曲ID，local为文件路径
    albumName: jiu_yin_yue_xin_xi.albumName, // 歌曲专辑名称
    picUrl: jiu_yin_yue_xin_xi.img, // 歌曲图片链接
  }
  const xin_xi = {
    id: `${jiu_yin_yue_xin_xi.source as string}_${jiu_yin_yue_xin_xi.songmid as string}`,
    name: jiu_yin_yue_xin_xi.name,
    singer: jiu_yin_yue_xin_xi.singer,
    source: jiu_yin_yue_xin_xi.source,
    interval: jiu_yin_yue_xin_xi.interval,
    meta: yuan_shu_ju as LX.Music.MusicInfoOnline['meta'],
  }

  if (jiu_yin_yue_xin_xi.source == 'local') {
    yuan_shu_ju.filePath = jiu_yin_yue_xin_xi.filePath ?? jiu_yin_yue_xin_xi.songmid ?? ''
    yuan_shu_ju.ext = jiu_yin_yue_xin_xi.ext ?? /\.(\w+)$/.exec(yuan_shu_ju.filePath as string)?.[1] ?? ''
  } else {
    yuan_shu_ju.qualitys = jiu_yin_yue_xin_xi.types
    yuan_shu_ju._qualitys = jiu_yin_yue_xin_xi._types
    yuan_shu_ju.albumId = jiu_yin_yue_xin_xi.albumId
    if (yuan_shu_ju._qualitys.flac32bit && !yuan_shu_ju._qualitys.flac24bit) {
      yuan_shu_ju._qualitys.flac24bit = yuan_shu_ju._qualitys.flac32bit
      delete yuan_shu_ju._qualitys.flac32bit

      yuan_shu_ju.qualitys = (yuan_shu_ju.qualitys as any[]).map(yin_zhi_2 => {
        if (yin_zhi_2.type == 'flac32bit') yin_zhi_2.type = 'flac24bit'
        return yin_zhi_2
      })
    }

    switch (jiu_yin_yue_xin_xi.source) {
      case 'kg':
        yuan_shu_ju.hash = jiu_yin_yue_xin_xi.hash
        xin_xi.id = jiu_yin_yue_xin_xi.songmid + '_' + jiu_yin_yue_xin_xi.hash
        break
      case 'tx':
        yuan_shu_ju.strMediaMid = jiu_yin_yue_xin_xi.strMediaMid
        yuan_shu_ju.albumMid = jiu_yin_yue_xin_xi.albumMid
        yuan_shu_ju.id = jiu_yin_yue_xin_xi.songId
        break
      case 'mg':
        yuan_shu_ju.copyrightId = jiu_yin_yue_xin_xi.copyrightId
        yuan_shu_ju.lrcUrl = jiu_yin_yue_xin_xi.lrcUrl
        yuan_shu_ju.mrcUrl = jiu_yin_yue_xin_xi.mrcUrl
        yuan_shu_ju.trcUrl = jiu_yin_yue_xin_xi.trcUrl
        break
    }
  }

  return xin_xi
}

export const toOldMusicInfo = (bian_liang_minfo: LX.Music.MusicInfo): any => {
  const dui_xiang_xin_xi: Record<string, any> = {
    name: bian_liang_minfo.name,
    singer: bian_liang_minfo.singer,
    source: bian_liang_minfo.source,
    songmid: bian_liang_minfo.meta.songId,
    interval: bian_liang_minfo.interval,
    albumName: bian_liang_minfo.meta.albumName,
    img: bian_liang_minfo.meta.picUrl ?? '',
    typeUrl: {},
  }
  if (bian_liang_minfo.source == 'local') {
    dui_xiang_xin_xi.filePath = bian_liang_minfo.meta.filePath
    dui_xiang_xin_xi.ext = bian_liang_minfo.meta.ext
    dui_xiang_xin_xi.albumId = ''
    dui_xiang_xin_xi.types = []
    dui_xiang_xin_xi._types = {}
  } else {
    dui_xiang_xin_xi.albumId = bian_liang_minfo.meta.albumId
    dui_xiang_xin_xi.types = bian_liang_minfo.meta.qualitys
    dui_xiang_xin_xi._types = bian_liang_minfo.meta._qualitys

    switch (bian_liang_minfo.source) {
      case 'kg':
        dui_xiang_xin_xi.hash = bian_liang_minfo.meta.hash
        break
      case 'tx':
        dui_xiang_xin_xi.strMediaMid = bian_liang_minfo.meta.strMediaMid
        dui_xiang_xin_xi.albumMid = bian_liang_minfo.meta.albumMid
        dui_xiang_xin_xi.songId = bian_liang_minfo.meta.id
        break
      case 'mg':
        dui_xiang_xin_xi.copyrightId = bian_liang_minfo.meta.copyrightId
        dui_xiang_xin_xi.lrcUrl = bian_liang_minfo.meta.lrcUrl
        dui_xiang_xin_xi.mrcUrl = bian_liang_minfo.meta.mrcUrl
        dui_xiang_xin_xi.trcUrl = bian_liang_minfo.meta.trcUrl
        break
    }
  }

  return dui_xiang_xin_xi
}

/**
 * 修复2.0.0-dev.8之前的新列表数据音质
 * @param yin_yue_xin_xi
 */
export const fixNewMusicInfoQuality = (yin_yue_xin_xi: LX.Music.MusicInfo) => {
  if (yin_yue_xin_xi.source == 'local') return yin_yue_xin_xi

  // @ts-expect-error
  if (yin_yue_xin_xi.meta._qualitys.flac32bit && !yin_yue_xin_xi.meta._qualitys.flac24bit) {
    // @ts-expect-error
    yin_yue_xin_xi.meta._qualitys.flac24bit = yin_yue_xin_xi.meta._qualitys.flac32bit
    // @ts-expect-error
    delete yin_yue_xin_xi.meta._qualitys.flac32bit

    yin_yue_xin_xi.meta.qualitys = yin_yue_xin_xi.meta.qualitys.map(yin_zhi => {
      // @ts-expect-error
      if (yin_zhi.type == 'flac32bit') yin_zhi.type = 'flac24bit'
      return yin_zhi
    })
  }

  return yin_yue_xin_xi
}


export const filterMusicList = <T extends LX.Music.MusicInfo>(lie_biao_2: T[]): T[] => {
  const biao_shi_zu_2 = new Set<string>()
  return lie_biao_2.filter(wen_ben_2 => {
    if (!wen_ben_2.id || biao_shi_zu_2.has(wen_ben_2.id) || !wen_ben_2.name) return false
    if (wen_ben_2.singer == null) wen_ben_2.singer = ''
    biao_shi_zu_2.add(wen_ben_2.id)
    return true
  })
}


export const deduplicationList = <T extends LX.Music.MusicInfo>(lie_biao: T[]): T[] => {
  const biao_shi_zu = new Set<string>()
  return lie_biao.filter(wen_ben => {
    if (biao_shi_zu.has(wen_ben.id)) return false
    biao_shi_zu.add(wen_ben.id)
    return true
  })
}


/**
 * 时间格式化
 */
export const dateFormat2 = (shi_jian: number): string => {
  let bian_liang_differ = Math.trunc((Date.now() - shi_jian) / 1000)
  if (bian_liang_differ < 60) {
    return global.i18n.t('date_format_second', { num: bian_liang_differ })
  } else if (bian_liang_differ < 3600) {
    return global.i18n.t('date_format_minute', { num: Math.trunc(bian_liang_differ / 60) })
  } else if (bian_liang_differ < 86400) {
    return global.i18n.t('date_format_hour', { num: Math.trunc(bian_liang_differ / 3600) })
  } else {
    return dateFormat(shi_jian)
  }
}

/**
 * 格式化播放数量
 * @param {*} shu_zi 数字
 */
export const formatPlayCount = (shu_zi: number): string => {
  if (shu_zi > 100000000) return `${Math.trunc(shu_zi / 10000000) / 10}亿`
  if (shu_zi > 10000) return `${Math.trunc(shu_zi / 1000) / 10}万`
  return String(shu_zi)
}

export const decodeName = (zi_fu_chuan: string | null = '') => {
  if (!zi_fu_chuan) return ''
  return he.decode(zi_fu_chuan)
}
