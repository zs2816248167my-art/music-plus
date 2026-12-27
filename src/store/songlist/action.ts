import type { TagInfo, ListDetailInfo, ListInfo, Source } from './state'
import state from './state'

export default {
  setTags(biao_qian_xin_xi: TagInfo, lai_yuan_3: LX.OnlineSource) {
    state.tags[lai_yuan_3] = biao_qian_xin_xi
  },
  setListInfo(lai_yuan_2: Source, biao_qian_biao_shi_2: string, pai_xu_biao_shi_2: string) {
    state.listInfo.source = lai_yuan_2
    state.listInfo.tagId = biao_qian_biao_shi_2
    state.listInfo.sortId = pai_xu_biao_shi_2
  },
  setList(jie_guo_2: ListInfo, biao_qian_biao_shi: string, pai_xu_biao_shi: string, ye_ma_2: number) {
    state.listInfo.list = ye_ma_2 == 1 ? [...jie_guo_2.list] : [...state.listInfo.list, ...jie_guo_2.list]
    if (ye_ma_2 == 1 || (jie_guo_2.total && jie_guo_2.list.length)) state.listInfo.total = jie_guo_2.total
    else state.listInfo.total = jie_guo_2.limit * ye_ma_2
    state.listInfo.limit = jie_guo_2.limit
    state.listInfo.page = ye_ma_2
    state.listInfo.source = jie_guo_2.source
    state.listInfo.tagId = biao_qian_biao_shi
    state.listInfo.sortId = pai_xu_biao_shi
    state.listInfo.maxPage = Math.ceil(state.listInfo.total / jie_guo_2.limit)

    return state.listInfo
  },
  clearList() {
    state.listInfo.list = []
    state.listInfo.total = 0
    state.listInfo.page = 1
    state.listInfo.key = ''
    state.listInfo.maxPage = 1
  },
  setListDetailInfo(lai_yuan: Source, biao_shi_2: string) {
    state.listDetailInfo.source = lai_yuan
    state.listDetailInfo.id = biao_shi_2
  },
  setListDetail(jie_guo: ListDetailInfo, biao_shi: string, ye_ma: number) {
    state.listDetailInfo.list = ye_ma == 1 ? [...jie_guo.list] : [...state.listDetailInfo.list, ...jie_guo.list]
    state.listDetailInfo.id = biao_shi
    state.listDetailInfo.source = jie_guo.source
    if (ye_ma == 1 || (jie_guo.total && jie_guo.list.length)) state.listDetailInfo.total = jie_guo.total
    else state.listDetailInfo.total = jie_guo.limit * ye_ma
    state.listDetailInfo.limit = jie_guo.limit
    state.listDetailInfo.page = ye_ma
    state.listDetailInfo.info = { ...jie_guo.info }
    state.listDetailInfo.maxPage = Math.ceil(state.listDetailInfo.total / jie_guo.limit)

    return state.listDetailInfo
  },
  clearListDetail() {
    state.listDetailInfo.list = []
    state.listDetailInfo.id = ''
    state.listDetailInfo.source = 'kw'
    state.listDetailInfo.total = 0
    state.listDetailInfo.limit = 30
    state.listDetailInfo.page = 1
    state.listDetailInfo.key = null
    state.listDetailInfo.info = {}
    state.listDetailInfo.maxPage = 1
  },
}
