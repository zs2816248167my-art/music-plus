import state, { type InitState } from './state'
// let isInitedSearchHistory = false
// const saveSearchHistoryListThrottle = throttle((list: LX.List.SearchHistoryList) => {
//   saveSearchHistoryList(list)
// }, 500)


// export const getHistoryList = async() => {
//   if (isInitedSearchHistory) return
//   historyList.push(...(await getSearchHistoryList() ?? []))
//   isInitedSearchHistory = true
// }
// export const addHistoryWord = async(word: string) => {
//   if (!appSetting['search.isShowHistorySearch']) return
//   if (!isInitedSearchHistory) await getHistoryList()
//   let index = historyList.indexOf(word)
//   if (index > -1) historyList.splice(index, 1)
//   if (historyList.length >= 15) historyList.splice(14, historyList.length - 14)
//   historyList.unshift(word)
//   saveSearchHistoryListThrottle(toRaw(historyList))
// }
// export const removeHistoryWord = (index: number) => {
//   historyList.splice(index, 1)
//   saveSearchHistoryListThrottle(toRaw(historyList))
// }
// export const clearHistoryList = (id: string) => {
//   historyList.splice(0, historyList.length)
//   saveSearchHistoryList([])
// }


export default {
  setSearchType(lei_xing: InitState['searchType']) {
    state.searchType = lei_xing
  },
  setSearchText(wen_ben: string) {
    state.searchText = wen_ben
  },
  setTipListInfo(guan_jian_ci: InitState['tipListInfo']['text'], lai_yuan: InitState['tipListInfo']['source']) {
    state.tipListInfo.text = guan_jian_ci
    state.tipListInfo.source = lai_yuan
  },
  setTipList(lie_biao_2: InitState['tipListInfo']['list']) {
    state.tipListInfo.list = lie_biao_2
  },
  setHistoryWord(lie_biao: string[]) {
    state.historyList = lie_biao
  },
  addHistoryWord(ci: string) {
    let suo_yin_2 = state.historyList.indexOf(ci)
    if (suo_yin_2 == 0) return
    if (suo_yin_2 > -1) state.historyList.splice(suo_yin_2, 1)
    if (state.historyList.length >= 15) state.historyList.splice(14, state.historyList.length - 14)
    state.historyList.unshift(ci)
    return [...state.historyList]
  },
  removeHistoryWord(suo_yin: number) {
    state.historyList.splice(suo_yin, 1)
    return [...state.historyList]
  },
  clearHistoryList() {
    state.historyList = []
    return state.historyList
  },
}
