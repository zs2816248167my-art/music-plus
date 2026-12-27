import state, { type Source, type Board, type ListDetailInfo } from './state'

export default {
  setBoard(bang_dan: Board, lai_yuan_2: LX.OnlineSource) {
    state.boards[lai_yuan_2] = bang_dan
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
    state.listDetailInfo.maxPage = Math.ceil(state.listDetailInfo.total / jie_guo.limit)

    return state.listDetailInfo
  },
  clearListDetail() {
    state.listDetailInfo.list = []
    state.listDetailInfo.id = ''
    state.listDetailInfo.source = null
    state.listDetailInfo.total = 0
    state.listDetailInfo.limit = 30
    state.listDetailInfo.page = 1
    state.listDetailInfo.maxPage = 1
    state.listDetailInfo.key = null
  },
}

