import state, { type InitState, type Source } from './state'
import { sortInsert, similar, arrPush } from '@/utils/common'
import { deduplicationList, toNewMusicInfo } from '@/utils'


export interface SearchResult {
  list: LX.Music.MusicInfoOnline[]
  allPage: number
  limit: number
  total: number
  source: LX.OnlineSource
}


/**
 * 按搜索关键词重新排序列表
 * @param lie_biao_3 歌曲列表
 * @param guan_jian_ci 搜索关键词
 * @returns 排序后的列表
 */
const chu_li_pai_xu_lie_biao = (lie_biao_3: LX.Music.MusicInfoOnline[], guan_jian_ci: string) => {
  let shu_zu: any[] = []
  for (const tiao_mu_2 of lie_biao_3) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    sortInsert(shu_zu, {
      num: similar(guan_jian_ci, `${tiao_mu_2.name} ${tiao_mu_2.singer}`),
      data: tiao_mu_2,
    })
  }
  return shu_zu.map(tiao_mu => tiao_mu.data).reverse()
}


const ji_he_lie_biao_zu = (jie_guo_zu: SearchResult[], ye_ma_3: number, wen_ben_5: string): LX.Music.MusicInfoOnline[] => {
  let ye_shu = []
  let zong_shu_zu = []
  let xian_zhi = 0
  let lie_biao_2 = [] as LX.Music.MusicInfoOnline[]
  for (const lai_yuan_2 of jie_guo_zu) {
    state.maxPages[lai_yuan_2.source] = lai_yuan_2.allPage
    xian_zhi = Math.max(lai_yuan_2.limit, xian_zhi)
    if (lai_yuan_2.allPage < ye_ma_3) continue
    arrPush(lie_biao_2, lai_yuan_2.list)
    ye_shu.push(lai_yuan_2.allPage)
    zong_shu_zu.push(lai_yuan_2.total)
  }
  lie_biao_2 = chu_li_pai_xu_lie_biao(lie_biao_2.map(wen_ben_4 => toNewMusicInfo(wen_ben_4) as LX.Music.MusicInfoOnline), wen_ben_5)
  let lie_biao_xin_xi_3 = state.listInfos.all
  lie_biao_xin_xi_3.maxPage = Math.max(0, ...ye_shu)
  const zong_shu = Math.max(0, ...zong_shu_zu)
  if (ye_ma_3 == 1 || (zong_shu && lie_biao_2.length)) lie_biao_xin_xi_3.total = zong_shu
  else lie_biao_xin_xi_3.total = xian_zhi * ye_ma_3
  // listInfo.limit = limit
  lie_biao_xin_xi_3.page = ye_ma_3
  lie_biao_xin_xi_3.list = deduplicationList(ye_ma_3 > 1 ? [...lie_biao_xin_xi_3.list, ...lie_biao_2] : lie_biao_2)
  state.source = 'all'

  return lie_biao_xin_xi_3.list
}

const ji_he_lie_biao = (shu_ju_zu: SearchResult, ye_ma_2: number, wen_ben_3: string): LX.Music.MusicInfoOnline[] => {
  // console.log(datas.source, datas.list)
  let lie_biao_xin_xi_2 = state.listInfos[shu_ju_zu.source]!
  const lie_biao = shu_ju_zu.list.map(wen_ben_2 => toNewMusicInfo(wen_ben_2) as LX.Music.MusicInfoOnline)
  lie_biao_xin_xi_2.list = deduplicationList(ye_ma_2 == 1 ? lie_biao : [...lie_biao_xin_xi_2.list, ...lie_biao])
  if (ye_ma_2 == 1 || (shu_ju_zu.total && shu_ju_zu.list.length)) lie_biao_xin_xi_2.total = shu_ju_zu.total
  else lie_biao_xin_xi_2.total = shu_ju_zu.limit * ye_ma_2
  lie_biao_xin_xi_2.maxPage = shu_ju_zu.allPage
  lie_biao_xin_xi_2.page = ye_ma_2
  lie_biao_xin_xi_2.limit = shu_ju_zu.limit
  state.source = shu_ju_zu.source

  return lie_biao_xin_xi_2.list
}

export default {
  setSource(lai_yuan: InitState['source']) {
    state.source = lai_yuan
  },
  setSearchText(sou_suo_wen_ben: InitState['searchText']) {
    state.searchText = sou_suo_wen_ben
  },
  setListInfo(jie_guo: SearchResult | SearchResult[], ye_ma: number, wen_ben: string) {
    if (Array.isArray(jie_guo)) {
      return ji_he_lie_biao_zu(jie_guo, ye_ma, wen_ben)
    } else {
      return ji_he_lie_biao(jie_guo, ye_ma, wen_ben)
    }
  },
  clearListInfo(lai_yuan_biao_shi: Source) {
    let lie_biao_xin_xi = state.listInfos[lai_yuan_biao_shi]!
    lie_biao_xin_xi.list = []
    lie_biao_xin_xi.page = 0
    lie_biao_xin_xi.maxPage = 0
    lie_biao_xin_xi.total = 0
  },
}
