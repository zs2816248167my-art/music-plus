import { arrShuffle } from '@/utils'

const huo_qu_jian_ge = (yin_yue_xin_xi_4: LX.Music.MusicInfo) => {
  if (!yin_yue_xin_xi_4.interval) return 0
  // if (musicInfo._interval) return musicInfo._interval
  let jian_ge_shu_zu = yin_yue_xin_xi_4.interval.split(':')
  let jian_ge = 0
  let bian_liang_unit = 1
  while (jian_ge_shu_zu.length) {
    jian_ge += parseInt(jian_ge_shu_zu.pop()!) * bian_liang_unit
    bian_liang_unit *= 60
  }
  return jian_ge
}

/**
 * 排序歌曲
 * @param lie_biao_2 歌曲列表
 * @param pai_xu_lei_xing 排序类型
 * @param zi_duan_ming_cheng 排序字段
 * @param di_qu_biao_shi 排序语言
 * @returns
 */
export const sortListMusicInfo = (lie_biao_2: LX.Music.MusicInfo[], pai_xu_lei_xing: 'up' | 'down' | 'random', zi_duan_ming_cheng: 'name' | 'singer' | 'album' | 'time' | 'source', di_qu_biao_shi: string) => {
  // console.log(sortType, fieldName, localeId)
  di_qu_biao_shi = di_qu_biao_shi.replaceAll('_', '-')
  switch (pai_xu_lei_xing) {
    case 'random':
      arrShuffle(lie_biao_2)
      break
    case 'up':
      if (zi_duan_ming_cheng == 'time') {
        lie_biao_2.sort((jia_7, yi_7) => {
          if (jia_7.interval == null) {
            return yi_7.interval == null ? 0 : -1
          } else return yi_7.interval == null ? 1 : huo_qu_jian_ge(jia_7) - huo_qu_jian_ge(yi_7)
        })
      } else {
        switch (zi_duan_ming_cheng) {
          case 'name':
          case 'singer':
          case 'source':
            lie_biao_2.sort((jia_6, yi_6) => {
              if (jia_6[zi_duan_ming_cheng] == null) {
                return yi_6[zi_duan_ming_cheng] == null ? 0 : -1
              } else return yi_6[zi_duan_ming_cheng] == null ? 1 : jia_6[zi_duan_ming_cheng].localeCompare(yi_6[zi_duan_ming_cheng], di_qu_biao_shi)
            })
            break
          case 'album':
            lie_biao_2.sort((jia_5, yi_5) => {
              if (jia_5.meta.albumName == null) {
                return yi_5.meta.albumName == null ? 0 : -1
              } else return yi_5.meta.albumName == null ? 1 : jia_5.meta.albumName.localeCompare(yi_5.meta.albumName, di_qu_biao_shi)
            })
            break
        }
      }
      break
    case 'down':
      if (zi_duan_ming_cheng == 'time') {
        lie_biao_2.sort((jia_4, yi_4) => {
          if (jia_4.interval == null) {
            return yi_4.interval == null ? 0 : 1
          } else return yi_4.interval == null ? -1 : huo_qu_jian_ge(yi_4) - huo_qu_jian_ge(jia_4)
        })
      } else {
        switch (zi_duan_ming_cheng) {
          case 'name':
          case 'singer':
          case 'source':
            lie_biao_2.sort((jia_3, yi_3) => {
              if (jia_3[zi_duan_ming_cheng] == null) {
                return yi_3[zi_duan_ming_cheng] == null ? 0 : 1
              } else return yi_3[zi_duan_ming_cheng] == null ? -1 : yi_3[zi_duan_ming_cheng].localeCompare(jia_3[zi_duan_ming_cheng], di_qu_biao_shi)
            })
            break
          case 'album':
            lie_biao_2.sort((jia_2, yi_2) => {
              if (jia_2.meta.albumName == null) {
                return yi_2.meta.albumName == null ? 0 : 1
              } else return yi_2.meta.albumName == null ? -1 : yi_2.meta.albumName.localeCompare(jia_2.meta.albumName, di_qu_biao_shi)
            })
            break
        }
      }
      break
  }
  return lie_biao_2
}


const bian_liang_variant_zheng_ze = /(\(|（).+(\)|）)/g
const bian_liang_variant_zheng_ze_2 = /\s|'|\.|,|，|&|"|、|\(|\)|（|）|`|~|-|<|>|\||\/|\]|\[/g
export interface DuplicateMusicItem {
  id: string
  index: number
  group: string
  musicInfo: LX.Music.MusicInfo
}
/**
 * 过滤列表内重复的歌曲
 * @param lie_biao 歌曲列表
 * @param shi_fou_shai_xuan_bian_liang_variant 是否过滤 Live Explicit 等歌曲名
 * @returns
 */
export const filterDuplicateMusic = async(lie_biao: LX.Music.MusicInfo[], shi_fou_shai_xuan_bian_liang_variant: boolean = true) => {
  const lie_biao_ying_she = new Map<string, DuplicateMusicItem[]>()
  const bian_liang_duplicate_lie_biao = new Set<string>()
  const chu_li_shai_xuan = (ming_cheng_2: string, suo_yin_3: number, yin_yue_xin_xi_3: LX.Music.MusicInfo) => {
    if (lie_biao_ying_she.has(ming_cheng_2)) {
      const mu_biao_yin_yue_xin_xi = lie_biao_ying_she.get(ming_cheng_2)
      mu_biao_yin_yue_xin_xi!.push({
        id: yin_yue_xin_xi_3.id,
        index: suo_yin_3,
        musicInfo: yin_yue_xin_xi_3,
        group: ming_cheng_2,
      })
      bian_liang_duplicate_lie_biao.add(ming_cheng_2)
    } else {
      lie_biao_ying_she.set(ming_cheng_2, [{
        id: yin_yue_xin_xi_3.id,
        index: suo_yin_3,
        musicInfo: yin_yue_xin_xi_3,
        group: ming_cheng_2,
      }])
    }
  }
  if (shi_fou_shai_xuan_bian_liang_variant) {
    lie_biao.forEach((yin_yue_xin_xi_2, suo_yin_2) => {
      let yin_yue_xin_xi_ming_cheng_2 = yin_yue_xin_xi_2.name.toLowerCase().replace(bian_liang_variant_zheng_ze, '').replace(bian_liang_variant_zheng_ze_2, '')
      yin_yue_xin_xi_ming_cheng_2 ||= yin_yue_xin_xi_2.name.toLowerCase().replace(/\s+/g, '')
      chu_li_shai_xuan(yin_yue_xin_xi_ming_cheng_2, suo_yin_2, yin_yue_xin_xi_2)
    })
  } else {
    lie_biao.forEach((yin_yue_xin_xi, suo_yin) => {
      const yin_yue_xin_xi_ming_cheng = yin_yue_xin_xi.name.toLowerCase().trim()
      chu_li_shai_xuan(yin_yue_xin_xi_ming_cheng, suo_yin, yin_yue_xin_xi)
    })
  }
  // console.log(duplicateList)
  const bian_liang_duplicate_ming_cheng_zu = Array.from(bian_liang_duplicate_lie_biao)
  bian_liang_duplicate_ming_cheng_zu.sort((jia, yi) => jia.localeCompare(yi))
  return bian_liang_duplicate_ming_cheng_zu.map(ming_cheng => lie_biao_ying_she.get(ming_cheng)!).flat()
}
