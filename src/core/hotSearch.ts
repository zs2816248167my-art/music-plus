import hotSearchState, { type Source } from '@/store/hotSearch/state'
import hotSearchActions, { type Lists } from '@/store/hotSearch/action'
import musicSdk from '@/utils/musicSdk'
import { MemoryLru } from '@/utils/memoryLru'

const re_sou_huan_cun_hao_miao = 180_000
const dan_yuan_re_sou_huan_cun = new MemoryLru<Lists[number]>(80, re_sou_huan_cun_hao_miao)
const quan_bu_re_sou_huan_cun = new MemoryLru<Lists>(80, re_sou_huan_cun_hao_miao)

const jia_zai_yin_yuan_re_sou = async(yin_yuan: LX.OnlineSource): Promise<Lists[number]> => {
  const yi_huan_cun_lie_biao = hotSearchState.sourceList[yin_yuan]
  if (yi_huan_cun_lie_biao?.length) return Promise.resolve({ source: yin_yuan, list: yi_huan_cun_lie_biao })
  const huan_cun_jian = `hot:${yin_yuan}`
  return dan_yuan_re_sou_huan_cun.getOrLoad(huan_cun_jian, async() => {
    const huo_qu_lie_biao_fang_fa = musicSdk[yin_yuan]?.hotSearch?.getList
    if (!huo_qu_lie_biao_fang_fa) return { source: yin_yuan, list: [] }
    try {
      const xiang_ying_jie_guo = await huo_qu_lie_biao_fang_fa.call(musicSdk[yin_yuan].hotSearch)
      return { source: yin_yuan, list: Array.isArray(xiang_ying_jie_guo?.list) ? xiang_ying_jie_guo.list : [] }
    } catch (cuo_wu) {
      console.log(cuo_wu)
      return { source: yin_yuan, list: [] }
    }
  })
}

export const getList = async(yin_yuan: Source): Promise<string[]> => {
  if (yin_yuan == 'all') {
    const huan_cun_jian = `hot:all:${hotSearchState.sources.filter(yuan_xiang => yuan_xiang != 'all').join(',')}`
    const quan_bu_jie_guo = await quan_bu_re_sou_huan_cun.getOrLoad(huan_cun_jian, async() => Promise.all(
      hotSearchState.sources
        .filter((yuan_xiang): yuan_xiang is LX.OnlineSource => yuan_xiang != 'all')
        .map(jia_zai_yin_yuan_re_sou),
    ))
    return hotSearchActions.setList(yin_yuan, quan_bu_jie_guo)
  }
  const yi_huan_cun_lie_biao = hotSearchState.sourceList[yin_yuan]
  if (yi_huan_cun_lie_biao?.length) return yi_huan_cun_lie_biao
  const dan_yuan_jie_guo = await jia_zai_yin_yuan_re_sou(yin_yuan)
  return hotSearchActions.setList(yin_yuan, dan_yuan_jie_guo.list)
}
