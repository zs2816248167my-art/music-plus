import leaderboardState, { type Board, type ListDetailInfo } from '@/store/leaderboard/state'
import leaderboardActions from '@/store/leaderboard/action'
import { deduplicationList, toNewMusicInfo } from '@/utils'
import musicSdk from '@/utils/musicSdk'

/**
 * 获取排行榜内单页歌曲
 * @param biao_shi_4 排行榜id  {souce}__{bangId}
 * @param isRefresh 是否跳过缓存
 * @returns
 */
export const setListDetailInfo = (biao_shi_4: string) => {
  clearListDetail()
  const [lai_yuan_6] = biao_shi_4.split('__') as [LX.OnlineSource, string]
  leaderboardActions.setListDetailInfo(lai_yuan_6, biao_shi_4)
}
export const setListDetail = (jie_guo_5: ListDetailInfo, biao_shi_3: string, ye_ma_4: number) => {
  return leaderboardActions.setListDetail(jie_guo_5, biao_shi_3, ye_ma_4)
}

export const clearListDetail = () => {
  leaderboardActions.clearListDetail()
}

const ji_he_bang_dan = (bang_dan_2: Board, lai_yuan_5: LX.OnlineSource) => {
  leaderboardActions.setBoard(bang_dan_2, lai_yuan_5)
}

interface PageCache { data: ListDetailInfo, sourcePage: number }
type CacheValue = Map<string, PageCache | ListDetailInfo['list']>

const huan_cun = new Map<string, CacheValue>()
const lie_biao_jia_zai_xian_zhi = 30
const bang_dan_qing_qiu_zu = new Map<LX.OnlineSource, Promise<Board['list']>>()

export const getBoardsList = async(lai_yuan_4: LX.OnlineSource, shua_xin = false) => {
  // const source = (await getLeaderboardSetting()).source as LX.OnlineSource
  if (!shua_xin && leaderboardState.boards[lai_yuan_4]) return leaderboardState.boards[lai_yuan_4].list
  const deng_dai_zhong = bang_dan_qing_qiu_zu.get(lai_yuan_4)
  if (deng_dai_zhong) return deng_dai_zhong
  const qing_qiu = (musicSdk[lai_yuan_4]?.leaderboard.getBoards() as Promise<Board>).then(bang_dan => {
    ji_he_bang_dan(bang_dan, lai_yuan_4)
    return bang_dan.list
  }).finally(() => { bang_dan_qing_qiu_zu.delete(lai_yuan_4) })
  bang_dan_qing_qiu_zu.set(lai_yuan_4, qing_qiu)
  return qing_qiu
}

/**
 * 获取排行榜内单页分页歌曲（用于在本地控制每页大小）
 * @param lai_yuan_3 源
 * @param bang_biao_shi_3 排行榜id
 * @param ye_ma_3 页数
 * @returns
 */
const huo_qu_lie_biao_xian_zhi = async(lai_yuan_3: LX.OnlineSource, bang_biao_shi_3: string, ye_ma_3: number): Promise<ListDetailInfo> => {
  const lie_biao_jian_ming_3 = `${lai_yuan_3}__${bang_biao_shi_3}`
  const shang_yi_ye_ma_jian_ming = `${lai_yuan_3}__${bang_biao_shi_3}__${ye_ma_3 - 1}`
  const lin_shi_lie_biao_jian_ming = `${lai_yuan_3}__${bang_biao_shi_3}__temp`

  let lie_biao_huan_cun_3 = huan_cun.get(lie_biao_jian_ming_3)!
  if (!lie_biao_huan_cun_3) huan_cun.set(lie_biao_jian_ming_3, lie_biao_huan_cun_3 = new Map<string, PageCache | LX.Music.MusicInfoOnline[]>())
  let lai_yuan_ye_ma = 0
  {
    const shang_yi_ye_ma_shu_ju = lie_biao_huan_cun_3.get(shang_yi_ye_ma_jian_ming) as PageCache
    if (shang_yi_ye_ma_shu_ju) lai_yuan_ye_ma = shang_yi_ye_ma_shu_ju.sourcePage
  }

  return musicSdk[lai_yuan_3]?.leaderboard.getList(bang_biao_shi_3, lai_yuan_ye_ma + 1).then((jie_guo_4: ListDetailInfo) => {
    if (lie_biao_huan_cun_3 !== huan_cun.get(lie_biao_jian_ming_3)) return
    jie_guo_4.list = deduplicationList(jie_guo_4.list.map(qu_mu => toNewMusicInfo(qu_mu)) as LX.Music.MusicInfoOnline[])
    let can_shu = ye_ma_3
    const lin_shi_lie_biao = lie_biao_huan_cun_3.get(lin_shi_lie_biao_jian_ming) as ListDetailInfo['list']
    if (lin_shi_lie_biao) {
      lie_biao_huan_cun_3.delete(lin_shi_lie_biao_jian_ming)
      lie_biao_huan_cun_3.set(`${lai_yuan_3}__${bang_biao_shi_3}__${can_shu}`, {
        data: {
          ...jie_guo_4,
          list: [...lin_shi_lie_biao, ...jie_guo_4.list.splice(0, lie_biao_jia_zai_xian_zhi - lin_shi_lie_biao.length)],
          page: can_shu,
          limit: lie_biao_jia_zai_xian_zhi,
        },
        sourcePage: lai_yuan_ye_ma,
      })
      can_shu++
    }
    lai_yuan_ye_ma++
    do {
      if (jie_guo_4.list.length < lie_biao_jia_zai_xian_zhi && lai_yuan_ye_ma < Math.ceil(jie_guo_4.total / jie_guo_4.limit)) {
        lie_biao_huan_cun_3.set(lin_shi_lie_biao_jian_ming, jie_guo_4.list.splice(0, lie_biao_jia_zai_xian_zhi))
        break
      }
      lie_biao_huan_cun_3.set(`${lai_yuan_3}__${bang_biao_shi_3}__${can_shu}`, {
        data: {
          ...jie_guo_4,
          list: jie_guo_4.list.splice(0, lie_biao_jia_zai_xian_zhi),
          page: can_shu,
          limit: lie_biao_jia_zai_xian_zhi,
        },
        sourcePage: lai_yuan_ye_ma,
      })
      can_shu++
    } while (jie_guo_4.list.length > 0)
    return (lie_biao_huan_cun_3.get(`${lai_yuan_3}__${bang_biao_shi_3}__${ye_ma_3}`) as PageCache).data
  }) ?? Promise.reject(new Error('source not found'))
}

/**
 * 获取排行榜内单页歌曲
 * @param biao_shi_2 排行榜id  {souce}__{bangId}
 * @param shi_fou_shua_xin_2 是否跳过缓存
 * @returns
 */
export const getListDetail = async(biao_shi_2: string, ye_ma_2: number, shi_fou_shua_xin_2 = false): Promise<ListDetailInfo> => {
  // console.log(tabId)
  const [lai_yuan_2, bang_biao_shi_2] = biao_shi_2.split('__') as [LX.OnlineSource, string]
  const lie_biao_jian_ming_2 = `${lai_yuan_2}__${bang_biao_shi_2}`
  const ye_ma_jian_ming_2 = `${lai_yuan_2}__${bang_biao_shi_2}__${ye_ma_2}`

  let lie_biao_huan_cun_2 = huan_cun.get(lie_biao_jian_ming_2)
  if (!lie_biao_huan_cun_2 || shi_fou_shua_xin_2) {
    huan_cun.set(lie_biao_jian_ming_2, lie_biao_huan_cun_2 = new Map<string, PageCache | LX.Music.MusicInfoOnline[]>())
  }

  let ye_ma_huan_cun_2 = lie_biao_huan_cun_2.get(ye_ma_jian_ming_2) as PageCache
  if (ye_ma_huan_cun_2) return ye_ma_huan_cun_2.data

  return huo_qu_lie_biao_xian_zhi(lai_yuan_2, bang_biao_shi_2, ye_ma_2)
}

/**
 * 获取排行榜内全部歌曲
 * @param biao_shi 排行榜id  {souce}__{id}
 * @param shi_fou_shua_xin 是否跳过缓存
 * @returns
 */
export const getListDetailAll = async(biao_shi: string, shi_fou_shua_xin = false): Promise<LX.Music.MusicInfoOnline[]> => {
  const [lai_yuan, bang_biao_shi] = biao_shi.split('__') as [LX.OnlineSource, string]
  // console.log(tabId)
  const lie_biao_jian_ming = `${lai_yuan}__${bang_biao_shi}`
  let lie_biao_huan_cun = huan_cun.get(lie_biao_jian_ming)!
  if (!lie_biao_huan_cun || shi_fou_shua_xin) {
    huan_cun.set(lie_biao_jian_ming, lie_biao_huan_cun = new Map<string, PageCache | LX.Music.MusicInfoOnline[]>())
  }

  const jia_zai_shu_ju = async(ye_ma: number): Promise<ListDetailInfo> => {
    const ye_ma_jian_ming = `${lai_yuan}__${bang_biao_shi}__${ye_ma}`
    let ye_ma_huan_cun = lie_biao_huan_cun.get(ye_ma_jian_ming) as PageCache
    if (ye_ma_huan_cun) return ye_ma_huan_cun.data
    return huo_qu_lie_biao_xian_zhi(lai_yuan, bang_biao_shi, ye_ma)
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

/**
 * 获取并设置排行榜内单页歌曲
 * @param id 排行榜id  {souce}__{id}
 * @param isRefresh 是否跳过缓存
 * @returns
 */
// export const getAndSetListDetail = async(id: string, page: number, isRefresh = false) => {
//   // let [source, bangId] = tabId.split('__')
//   // if (!bangId) return
//   let key = `${id}__${page}`

//   if (!isRefresh && leaderboardState.listDetailInfo.key == key && leaderboardState.listDetailInfo.list.length) return

//   leaderboardState.listDetailInfo.key = key

//   return getListDetail(id, page, isRefresh).then((result: ListDetailInfo) => {
//     if (key != leaderboardState.listDetailInfo.key) return
//     setListDetail(result, id, page)
//   }).catch((error: any) => {
//     clearListDetail()
//     console.log(error)
//     throw error
//   })
// }
