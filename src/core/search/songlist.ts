import searchSonglistState, { type Source, type ListInfoItem } from '@/store/search/songlist/state'
import searchSonglistActions, { type SearchResult } from '@/store/search/songlist/action'
import musicSdk from '@/utils/musicSdk'
import { MemoryLru } from '@/utils/memoryLru'

const sou_suo_huan_cun_bian_liang_ttl = 180_000
const sou_suo_lai_yuan_chao_shi = 2_500
const sou_suo_huan_cun = new MemoryLru<SearchResult | SearchResult[]>(80, sou_suo_huan_cun_bian_liang_ttl)

export const setSource: typeof searchSonglistActions['setSource'] = (lai_yuan) => {
  searchSonglistActions.setSource(lai_yuan)
}
export const setSearchText: typeof searchSonglistActions['setSearchText'] = (wen_ben) => {
  searchSonglistActions.setSearchText(wen_ben)
}
const she_zhi_lie_biao_xin_xi: typeof searchSonglistActions['setListInfo'] = (jie_guo, ye_ma, wen_ben) => {
  return searchSonglistActions.setListInfo(jie_guo, ye_ma, wen_ben)
}

export const clearListInfo: typeof searchSonglistActions['clearListInfo'] = (lai_yuan) => {
  searchSonglistActions.clearListInfo(lai_yuan)
}

const kong_jie_guo = (lai_yuan: LX.OnlineSource, shang_xian: number): SearchResult => ({
  list: [],
  total: 0,
  limit: shang_xian,
  source: lai_yuan,
})

const jia_zai_lai_yuan = async(lai_yuan: LX.OnlineSource, wen_ben: string, ye_ma: number, shang_xian: number, tun_diao_cuo_wu = false) => {
  const qing_qiu = (musicSdk[lai_yuan]?.songList.search(wen_ben, ye_ma, shang_xian) as Promise<SearchResult>) ?? Promise.reject(new Error('source not found: ' + lai_yuan))
  return tun_diao_cuo_wu
    ? qing_qiu.catch((cuo_wu: unknown) => {
      console.log(cuo_wu)
      return kong_jie_guo(lai_yuan, shang_xian)
    })
    : qing_qiu
}

const dai_ruan_chao_shi = async <T>(qing_qiu: Promise<T>, chao_shi: number, hou_bei: T) => new Promise<T>(resolve => {
  let yi_wan_cheng = false
  const ding_shi_qi = setTimeout(() => {
    if (yi_wan_cheng) return
    yi_wan_cheng = true
    resolve(hou_bei)
  }, chao_shi)
  qing_qiu.then(zhi => {
    if (yi_wan_cheng) return
    yi_wan_cheng = true
    clearTimeout(ding_shi_qi)
    resolve(zhi)
  }).catch(() => {
    if (yi_wan_cheng) return
    yi_wan_cheng = true
    clearTimeout(ding_shi_qi)
    resolve(hou_bei)
  })
})

export const search = async(wen_ben: string, ye_ma: number, lai_yuan_biao_shi_biao_shi: Source): Promise<ListInfoItem[]> => {
  const lie_biao_xin_xi = searchSonglistState.listInfos[lai_yuan_biao_shi_biao_shi]!
  const jian = `${ye_ma}__${lai_yuan_biao_shi_biao_shi}__${wen_ben}`
  if (lie_biao_xin_xi.key == jian && lie_biao_xin_xi.list.length) return lie_biao_xin_xi.list
  if (lai_yuan_biao_shi_biao_shi == 'all') {
    lie_biao_xin_xi.key = jian
    const shang_xian = searchSonglistState.listInfos.all.limit
    const huan_cun_jian = `songlist:all:${ye_ma}:${wen_ben}:${shang_xian}`
    const jie_guo_lie_biao = await sou_suo_huan_cun.getOrLoad(huan_cun_jian, async() => {
      const yi_shou_dao = new Map<LX.OnlineSource, SearchResult>()
      const lai_yuan_lie_biao = searchSonglistState.sources.filter((lai_yuan): lai_yuan is LX.OnlineSource => lai_yuan != 'all' && !(ye_ma > 1 && ye_ma > (searchSonglistState.maxPages[lai_yuan] ?? 0)))
      const geng_xin_ke_jian_lie_biao = () => {
        if (jian != lie_biao_xin_xi.key || !yi_shou_dao.size) return
        setSearchText(wen_ben)
        setSource(lai_yuan_biao_shi_biao_shi)
        she_zhi_lie_biao_xin_xi([...yi_shou_dao.values()], ye_ma, wen_ben)
      }
      const ren_wu_lie_biao = lai_yuan_lie_biao.map(async lai_yuan => dai_ruan_chao_shi(
        jia_zai_lai_yuan(lai_yuan, wen_ben, ye_ma, shang_xian, true),
        sou_suo_lai_yuan_chao_shi,
        kong_jie_guo(lai_yuan, shang_xian),
      ).then(jie_guo => {
        if (jian == lie_biao_xin_xi.key) {
          yi_shou_dao.set(lai_yuan, jie_guo)
          geng_xin_ke_jian_lie_biao()
        }
        return jie_guo
      }))
      return Promise.all(ren_wu_lie_biao)
    })
    if (jian != lie_biao_xin_xi.key) return []
    setSearchText(wen_ben)
    setSource(lai_yuan_biao_shi_biao_shi)
    return she_zhi_lie_biao_xin_xi(jie_guo_lie_biao as SearchResult[], ye_ma, wen_ben)
  } else {
    lie_biao_xin_xi.key = jian
    const huan_cun_jian_2 = `songlist:${lai_yuan_biao_shi_biao_shi}:${ye_ma}:${wen_ben}:${lie_biao_xin_xi.limit}`
    return sou_suo_huan_cun.getOrLoad(huan_cun_jian_2, async() => jia_zai_lai_yuan(lai_yuan_biao_shi_biao_shi, wen_ben, ye_ma, lie_biao_xin_xi.limit)).then(shu_ju => {
      if (jian != lie_biao_xin_xi.key) return []
      return she_zhi_lie_biao_xin_xi(shu_ju as SearchResult, ye_ma, wen_ben)
    }).catch((cuo_wu: unknown) => {
      if (lie_biao_xin_xi.list.length && ye_ma == 1) clearListInfo(lai_yuan_biao_shi_biao_shi)
      throw cuo_wu
    })
  }
}

