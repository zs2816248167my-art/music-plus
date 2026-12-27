import searchState, { type InitState as SearchState } from '@/store/search/state'
import searchActions from '@/store/search/action'
import { getSearchHistory as getSearchHistoryFromStore, saveSearchHistory } from '@/utils/data'
import settingState from '@/store/setting/state'
import musicSdk from '@/utils/musicSdk'
import { MemoryLru } from '@/utils/memoryLru'

const ti_shi_huan_cun_bian_liang_ttl = 180_000
const lian_xiang_sou_suo_huan_cun = new MemoryLru<string[]>(80, ti_shi_huan_cun_bian_liang_ttl)


export const setSearchType: typeof searchActions['setSearchType'] = (lei_xing) => {
  searchActions.setSearchType(lei_xing)
}
export const setSearchText: typeof searchActions['setSearchText'] = (wen_ben) => {
  searchActions.setSearchText(wen_ben)
}
export const setTipListInfo: typeof searchActions['setTipListInfo'] = (wen_ben, lai_yuan) => {
  searchActions.setTipListInfo(wen_ben, lai_yuan)
}
export const setTipList: typeof searchActions['setTipList'] = (lie_biao) => {
  searchActions.setTipList(lie_biao)
}

export const searchTip = async(guan_jian_ci: string, lai_yuan: SearchState['temp_source']) => {
  const huan_cun_jian = `tip:${lai_yuan}:${guan_jian_ci}`
  return lian_xiang_sou_suo_huan_cun.getOrLoad(huan_cun_jian, async() => {
    const lian_xiang_sou_suo = musicSdk[lai_yuan]?.tipSearch
    if (!lian_xiang_sou_suo?.search) return []
    const lie_biao = await lian_xiang_sou_suo.search(guan_jian_ci)
    return Array.isArray(lie_biao) ? lie_biao : []
  })
}

let li_shi_yi_jia_zai = false
let li_shi_jia_zai: Promise<void> | null = null

export const getSearchHistory = async() => {
  if (!li_shi_yi_jia_zai) {
    li_shi_jia_zai ??= getSearchHistoryFromStore().then(lie_biao => {
      // A clear or removal during the disk read must take precedence.
      if (li_shi_yi_jia_zai) return
      searchActions.setHistoryWord(lie_biao)
      li_shi_yi_jia_zai = true
    }).finally(() => { li_shi_jia_zai = null })
    await li_shi_jia_zai
  }
  return [...searchState.historyList]
}
export const addHistoryWord = async(ci_tiao: string) => {
  ci_tiao = ci_tiao.trim()
  if (!settingState.setting['search.isShowHistorySearch'] || !ci_tiao) return
  await getSearchHistory()
  if (!settingState.setting['search.isShowHistorySearch']) return
  const lie_biao = searchActions.addHistoryWord(ci_tiao)
  if (!lie_biao) return
  void saveSearchHistory(lie_biao)
}
export const removeHistoryWord = (suo_yin: number) => {
  if (suo_yin < 0 || suo_yin >= searchState.historyList.length) return
  li_shi_yi_jia_zai = true
  const lie_biao = searchActions.removeHistoryWord(suo_yin)
  void saveSearchHistory(lie_biao)
}
export const clearHistoryList = () => {
  li_shi_yi_jia_zai = true
  const lie_biao = searchActions.clearHistoryList()
  void saveSearchHistory(lie_biao)
}

