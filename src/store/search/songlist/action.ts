import { sortInsert, similar } from '@/utils/common'

import type { InitState, ListInfoItem, Source } from './state'
import state from './state'

export interface SearchResult {
  list: ListInfoItem[]
  limit: number
  total: number
  source: LX.OnlineSource
}


/**
 * 按搜索关键词重新排序列表
 * @param lie_biao_2 歌曲列表
 * @param guan_jian_ci 搜索关键词
 * @returns 排序后的列表
 */
const chu_li_pai_xu_lie_biao = (lie_biao_2: ListInfoItem[], guan_jian_ci: string) => {
  let shu_zu: any[] = []
  for (const tiao_mu_2 of lie_biao_2) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    sortInsert(shu_zu, {
      num: similar(guan_jian_ci, tiao_mu_2.name),
      data: tiao_mu_2,
    })
  }
  return shu_zu.map(tiao_mu => tiao_mu.data).reverse()
}


let zui_da_zong_shu_zu: Partial<Record<LX.OnlineSource, number>> = {

}
const ji_he_lie_biao_zu = (jie_guo_zu: SearchResult[], ye_ma_3: number, wen_ben_3: string): ListInfoItem[] => {
  let zong_shu_zu = []
  let xian_zhi = 0
  let lie_biao = []
  for (const lai_yuan_2 of jie_guo_zu) {
    lie_biao.push(...lai_yuan_2.list)
    zong_shu_zu.push(lai_yuan_2.total)
    zui_da_zong_shu_zu[lai_yuan_2.source] = lai_yuan_2.total
    state.maxPages[lai_yuan_2.source] = Math.ceil(lai_yuan_2.total / lai_yuan_2.limit)
    xian_zhi = Math.max(lai_yuan_2.limit, xian_zhi)
  }

  let lie_biao_xin_xi_3 = state.listInfos.all
  const zong_shu = Math.max(0, ...zong_shu_zu)
  if (ye_ma_3 == 1 || (zong_shu && lie_biao.length)) lie_biao_xin_xi_3.total = zong_shu
  else lie_biao_xin_xi_3.total = xian_zhi * ye_ma_3
  lie_biao_xin_xi_3.page = ye_ma_3
  lie_biao = chu_li_pai_xu_lie_biao(lie_biao, wen_ben_3)
  lie_biao_xin_xi_3.list = ye_ma_3 > 1 ? [...lie_biao_xin_xi_3.list, ...lie_biao] : lie_biao
  state.source = 'all'
  return lie_biao_xin_xi_3.list
}

const ji_he_lie_biao = (shu_ju_zu: SearchResult, ye_ma_2: number, wen_ben_2: string): ListInfoItem[] => {
  // console.log(datas.source, datas.list)
  let lie_biao_xin_xi_2 = state.listInfos[shu_ju_zu.source]!
  lie_biao_xin_xi_2.list = ye_ma_2 == 1 ? shu_ju_zu.list : [...lie_biao_xin_xi_2.list, ...shu_ju_zu.list]
  if (ye_ma_2 == 1 || (shu_ju_zu.total && shu_ju_zu.list.length)) lie_biao_xin_xi_2.total = shu_ju_zu.total
  else lie_biao_xin_xi_2.total = shu_ju_zu.limit * ye_ma_2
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
    lie_biao_xin_xi.page = 1
    lie_biao_xin_xi.limit = 20
    lie_biao_xin_xi.total = 0
    lie_biao_xin_xi.list = []
    lie_biao_xin_xi.key = null
    lie_biao_xin_xi.tagId = ''
    lie_biao_xin_xi.sortId = ''
  },
}
