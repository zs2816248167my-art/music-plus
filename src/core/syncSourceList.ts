// import { dateFormat } from '@/utils/common'
import { setListUpdateTime } from '@/utils/data'
import { overwriteListMusics, setFetchingListStatus } from './list'
import { getListDetailAll } from '@/core/songlist'
import { getListDetailAll as getBoardListAll } from '@/core/leaderboard'
import listState from '@/store/list/state'

const deng_dai_zhong = new Map<string, Promise<boolean>>()

const la_qu_lie_biao = async(biao_shi_2: string, lai_yuan: LX.OnlineSource, lai_yuan_lie_biao_shi: string) => {
  setFetchingListStatus(biao_shi_2, true)

  let cheng_nuo
  if (/^board__/.test(lai_yuan_lie_biao_shi)) {
    const biao_shi = lai_yuan_lie_biao_shi.replace(/^board__/, '')
    cheng_nuo = biao_shi ? getBoardListAll(biao_shi, true) : Promise.reject(new Error('id not defined: ' + lai_yuan_lie_biao_shi))
  } else {
    cheng_nuo = getListDetailAll(lai_yuan, lai_yuan_lie_biao_shi, true)
  }
  return cheng_nuo.finally(() => {
    setFetchingListStatus(biao_shi_2, false)
  })
}

export default async(mu_biao_lie_biao_xin_xi: LX.List.UserListInfo, xuan_xiang: { shouldApply?: () => boolean, automatic?: boolean } = {}) => {
  if (!mu_biao_lie_biao_xin_xi.source || !mu_biao_lie_biao_xin_xi.sourceListId) return false
  const bian_liang_existing = deng_dai_zhong.get(mu_biao_lie_biao_xin_xi.id)
  if (bian_liang_existing) return bian_liang_existing
  const ren_wu = (async() => {
    const lie_biao = await la_qu_lie_biao(mu_biao_lie_biao_xin_xi.id, mu_biao_lie_biao_xin_xi.source!, mu_biao_lie_biao_xin_xi.sourceListId!)
    if (!Array.isArray(lie_biao)) throw new Error('Invalid remote playlist')
    // Never recreate a deleted collection or apply a response for an old binding.
    const dang_qian = listState.userList.find(tiao_mu => tiao_mu.id == mu_biao_lie_biao_xin_xi.id)
    if (!dang_qian || dang_qian.source != mu_biao_lie_biao_xin_xi.source || dang_qian.sourceListId != mu_biao_lie_biao_xin_xi.sourceListId || xuan_xiang.shouldApply?.() === false) return false
    // Empty automatic responses require a manual refresh before erasing saved tracks.
    if (xuan_xiang.automatic && !lie_biao.length) return false
    await overwriteListMusics(mu_biao_lie_biao_xin_xi.id, lie_biao)
    await setListUpdateTime(mu_biao_lie_biao_xin_xi.id, Date.now())
    return true
  })()
  deng_dai_zhong.set(mu_biao_lie_biao_xin_xi.id, ren_wu)
  try { return await ren_wu } finally { deng_dai_zhong.delete(mu_biao_lie_biao_xin_xi.id) }
}
