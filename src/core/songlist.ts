import songlistState, { type TagInfo, type ListDetailInfo, type ListInfo } from '@/store/songlist/state'
import songlistActions from '@/store/songlist/action'
import { deduplicationList, toNewMusicInfo } from '@/utils'
import musicSdk from '@/utils/musicSdk'


interface DetailPageCache { data: ListDetailInfo, sourcePage: number }
type LimitDetailCache = Map<string, DetailPageCache | ListDetailInfo['list']>
type CacheValue = LimitDetailCache | ListInfo

const huan_cun = new Map<string, CacheValue>()
const deng_dai_zhong_lie_biao_zu = new Map<string, Promise<ListInfo>>()
const lie_biao_jia_zai_xian_zhi = 30


/**
 * 获取排序列表
 * @param lai_yuan_8
 * @returns
 */
export const getSortList = (lai_yuan_8: LX.OnlineSource) => {
  return songlistState.sortList[lai_yuan_8]!
}

/**
 * 获取标签列表
 * @param lai_yuan_7
 * @returns
 */
export const getTags = async<T extends LX.OnlineSource>(lai_yuan_7: T) => {
  if (songlistState.tags[lai_yuan_7]) return songlistState.tags[lai_yuan_7] as TagInfo<T>
  const xin_xi = await (musicSdk[lai_yuan_7]?.songList.getTags() as Promise<TagInfo<T>>)
  songlistActions.setTags(xin_xi, lai_yuan_7)
  return xin_xi
}

/**
 * 设置列表加载加载前的基本信息（用于加载失败后的重新加载）
 * @param lai_yuan_6
 * @param biao_qian_biao_shi_2
 * @param pai_xu_biao_shi_3
 */
export const setListInfo: typeof songlistActions.setListInfo = (lai_yuan_6, biao_qian_biao_shi_2, pai_xu_biao_shi_3) => {
  clearList()
  songlistActions.setListInfo(lai_yuan_6, biao_qian_biao_shi_2, pai_xu_biao_shi_3)
}
/**
 * 设置列表信息
 * @param jie_guo_7
 * @param biao_qian_biao_shi
 * @param pai_xu_biao_shi_2
 * @param ye_ma_6
 * @returns
 */
export const setList: typeof songlistActions.setList = (jie_guo_7, biao_qian_biao_shi, pai_xu_biao_shi_2, ye_ma_6) => {
  return songlistActions.setList(jie_guo_7, biao_qian_biao_shi, pai_xu_biao_shi_2, ye_ma_6)
}

export const clearList = () => {
  songlistActions.clearList()
}

/**
 * 获取歌单列表
 * @param lai_yuan_5 歌单源
 * @param biao_qian_ye_biao_shi 类型id
 * @param pai_xu_biao_shi 排序
 * @param ye_ma_5 页数
 * @param shi_fou_shua_xin_3 是否跳过缓存
 * @returns
 */
export const getList = async(lai_yuan_5: LX.OnlineSource, biao_qian_ye_biao_shi: string, pai_xu_biao_shi: string, ye_ma_5: number, shi_fou_shua_xin_3 = false): Promise<ListInfo> => {
  let ye_ma_jian_ming_3 = `slist__${lai_yuan_5}__${pai_xu_biao_shi}__${biao_qian_ye_biao_shi}__${ye_ma_5}`

  let lie_biao_huan_cun_4 = huan_cun.get(ye_ma_jian_ming_3) as ListInfo
  if (lie_biao_huan_cun_4) {
    if (shi_fou_shua_xin_3) huan_cun.delete(ye_ma_jian_ming_3)
    else return lie_biao_huan_cun_4
  }

  const deng_dai_zhong = deng_dai_zhong_lie_biao_zu.get(ye_ma_jian_ming_3)
  if (deng_dai_zhong) return deng_dai_zhong
  const qing_qiu = (musicSdk[lai_yuan_5]?.songList.getList(pai_xu_biao_shi, biao_qian_ye_biao_shi, ye_ma_5) as Promise<ListInfo>).then((jie_guo_6: ListInfo) => {
    huan_cun.set(ye_ma_jian_ming_3, jie_guo_6)
    return jie_guo_6
    // if (pageKey != listInfo.key) return
    // setList(result, tabId, sortId, page)
  }).finally(() => { deng_dai_zhong_lie_biao_zu.delete(ye_ma_jian_ming_3) })
  deng_dai_zhong_lie_biao_zu.set(ye_ma_jian_ming_3, qing_qiu)
  return qing_qiu
}


/**
 * 获取歌单详情内单页分页歌曲（用于在本地控制每页大小）
 * @param lai_yuan_4 源
 * @param biao_shi_5 歌单id
 * @param ye_ma_4 页数
 * @returns
 */
const huo_qu_lie_biao_xiang_qing_xian_zhi = async(lai_yuan_4: LX.OnlineSource, biao_shi_5: string, ye_ma_4: number): Promise<ListDetailInfo> => {
  const lie_biao_jian_ming_3 = `sdetail__${lai_yuan_4}__${biao_shi_5}`
  const shang_yi_ye_ma_jian_ming = `sdetail__${lai_yuan_4}__${biao_shi_5}__${ye_ma_4 - 1}`
  const lin_shi_lie_biao_jian_ming = `sdetail__${lai_yuan_4}__${biao_shi_5}__temp`

  let lie_biao_huan_cun_3 = huan_cun.get(lie_biao_jian_ming_3) as LimitDetailCache
  if (!lie_biao_huan_cun_3) huan_cun.set(lie_biao_jian_ming_3, lie_biao_huan_cun_3 = new Map())
  let lai_yuan_ye_ma = 0
  {
    const shang_yi_ye_ma_shu_ju = lie_biao_huan_cun_3.get(shang_yi_ye_ma_jian_ming) as DetailPageCache
    if (shang_yi_ye_ma_shu_ju) lai_yuan_ye_ma = shang_yi_ye_ma_shu_ju.sourcePage
  }

  return musicSdk[lai_yuan_4]?.songList.getListDetail(biao_shi_5, lai_yuan_ye_ma + 1).then((jie_guo_5: ListDetailInfo) => {
    if (lie_biao_huan_cun_3 !== huan_cun.get(lie_biao_jian_ming_3)) return
    jie_guo_5.list = deduplicationList(jie_guo_5.list.map(qu_mu => toNewMusicInfo(qu_mu)) as LX.Music.MusicInfoOnline[])
    let can_shu = ye_ma_4
    const lin_shi_lie_biao = lie_biao_huan_cun_3.get(lin_shi_lie_biao_jian_ming) as ListDetailInfo['list']
    if (lin_shi_lie_biao) {
      lie_biao_huan_cun_3.delete(lin_shi_lie_biao_jian_ming)
      lie_biao_huan_cun_3.set(`sdetail__${lai_yuan_4}__${biao_shi_5}__${can_shu}`, {
        data: {
          ...jie_guo_5,
          list: [...lin_shi_lie_biao, ...jie_guo_5.list.splice(0, lie_biao_jia_zai_xian_zhi - lin_shi_lie_biao.length)],
          page: can_shu,
          limit: lie_biao_jia_zai_xian_zhi,
        },
        sourcePage: lai_yuan_ye_ma,
      })
      can_shu++
    }
    lai_yuan_ye_ma++
    do {
      if (jie_guo_5.list.length < lie_biao_jia_zai_xian_zhi && lai_yuan_ye_ma < Math.ceil(jie_guo_5.total / jie_guo_5.limit)) {
        lie_biao_huan_cun_3.set(lin_shi_lie_biao_jian_ming, jie_guo_5.list.splice(0, lie_biao_jia_zai_xian_zhi))
        break
      }
      lie_biao_huan_cun_3.set(`sdetail__${lai_yuan_4}__${biao_shi_5}__${can_shu}`, {
        data: {
          ...jie_guo_5,
          list: jie_guo_5.list.splice(0, lie_biao_jia_zai_xian_zhi),
          page: can_shu,
          limit: lie_biao_jia_zai_xian_zhi,
        },
        sourcePage: lai_yuan_ye_ma,
      })
      can_shu++
    } while (jie_guo_5.list.length > 0)
    return (lie_biao_huan_cun_3.get(`sdetail__${lai_yuan_4}__${biao_shi_5}__${ye_ma_4}`) as DetailPageCache).data
  }) ?? Promise.reject(new Error('source not found'))
}

/**
 * 设置列表加载加载前的基本信息（用于加载失败后的重新加载）
 * @param lai_yuan_3
 * @param tagId
 * @param sortId
 */
export const setListDetailInfo: typeof songlistActions.setListDetailInfo = (lai_yuan_3, biao_shi_4) => {
  clearListDetail()
  songlistActions.setListDetailInfo(lai_yuan_3, biao_shi_4)
}
export const setListDetail: typeof songlistActions.setListDetail = (jie_guo_4, biao_shi_3, ye_ma_3) => {
  return songlistActions.setListDetail(jie_guo_4, biao_shi_3, ye_ma_3)
}

export const clearListDetail = () => {
  songlistActions.clearListDetail()
}

/**
 * 获取歌单内单页歌曲
 * @param biao_shi_2 歌单id
 * @param lai_yuan_2 歌单源
 * @param shi_fou_shua_xin_2 是否跳过缓存
 * @returns
 */
export const getListDetail = async(biao_shi_2: string, lai_yuan_2: LX.OnlineSource, ye_ma_2: number, shi_fou_shua_xin_2 = false): Promise<ListDetailInfo> => {
  const lie_biao_jian_ming_2 = `sdetail__${lai_yuan_2}__${biao_shi_2}`
  const ye_ma_jian_ming_2 = `sdetail__${lai_yuan_2}__${biao_shi_2}__${ye_ma_2}`

  let lie_biao_huan_cun_2 = huan_cun.get(lie_biao_jian_ming_2) as LimitDetailCache
  if (!lie_biao_huan_cun_2 || shi_fou_shua_xin_2) {
    huan_cun.set(lie_biao_jian_ming_2, lie_biao_huan_cun_2 = new Map())
  }

  let ye_ma_huan_cun_2 = lie_biao_huan_cun_2.get(ye_ma_jian_ming_2) as DetailPageCache
  if (ye_ma_huan_cun_2) return ye_ma_huan_cun_2.data

  return huo_qu_lie_biao_xiang_qing_xian_zhi(lai_yuan_2, biao_shi_2, ye_ma_2)
}

/**
 * 获取歌单内全部歌曲
 * @param biao_shi 歌单id
 * @param lai_yuan 歌单源
 * @param shi_fou_shua_xin 是否跳过缓存
 * @returns
 */
export const getListDetailAll = async(lai_yuan: LX.OnlineSource, biao_shi: string, shi_fou_shua_xin = false): Promise<LX.Music.MusicInfoOnline[]> => {
  // console.log(tabId)
  const lie_biao_jian_ming = `sdetail__${lai_yuan}__${biao_shi}`
  let lie_biao_huan_cun = huan_cun.get(lie_biao_jian_ming) as LimitDetailCache
  if (!lie_biao_huan_cun || shi_fou_shua_xin) {
    huan_cun.set(lie_biao_jian_ming, lie_biao_huan_cun = new Map())
  }

  const jia_zai_shu_ju = async(ye_ma: number): Promise<ListDetailInfo> => {
    const ye_ma_jian_ming = `sdetail__${lai_yuan}__${biao_shi}__${ye_ma}`
    let ye_ma_huan_cun = lie_biao_huan_cun.get(ye_ma_jian_ming) as DetailPageCache
    if (ye_ma_huan_cun) return ye_ma_huan_cun.data
    return huo_qu_lie_biao_xiang_qing_xian_zhi(lai_yuan, biao_shi, ye_ma)
  }
  return jia_zai_shu_ju(1).then(async jie_guo_3 => {
    if (jie_guo_3.total <= jie_guo_3.limit) return jie_guo_3.list

    let zui_da_ye_ma = Math.ceil(jie_guo_3.total / jie_guo_3.limit)
    const jia_zai_xiang_qing = async(jia_zai_ye_ma = 2): Promise<LX.Music.MusicInfoOnline[]> => {
      return jia_zai_ye_ma == zui_da_ye_ma
        ? jia_zai_shu_ju(jia_zai_ye_ma).then(jie_guo => jie_guo.list)
        // eslint-disable-next-line @typescript-eslint/promise-function-async
        : jia_zai_shu_ju(jia_zai_ye_ma).then(jie_guo_1 => jia_zai_xiang_qing(++jia_zai_ye_ma).then(jie_guo_2_2 => [...jie_guo_1.list, ...jie_guo_2_2]))
    }
    return jia_zai_xiang_qing().then(jie_guo_2 => [...jie_guo_3.list, ...jie_guo_2])
  }).then(lie_biao => deduplicationList(lie_biao))
}
