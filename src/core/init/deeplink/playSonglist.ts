import { LIST_IDS } from '@/config/constant'
import { setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { getListDetail, getListDetailAll } from '@/core/songlist'
import listState from '@/store/list/state'

const huo_qu_lie_biao_bo_fang_suo_yin = (lie_biao_2: LX.Music.MusicInfoOnline[], suo_yin?: number) => {
  if (suo_yin == null) {
    suo_yin = 1
  } else {
    if (suo_yin < 1) suo_yin = 1
    else if (suo_yin > lie_biao_2.length) suo_yin = lie_biao_2.length
  }
  return suo_yin - 1
}

const bo_fang_ge_qu_lie_biao_xiang_qing = async(lai_yuan_2: LX.OnlineSource, lian_jie_2: string, bo_fang_suo_yin_2?: number) => {
  // console.log(source, link, playIndex)
  if (lian_jie_2 == null) return
  let shi_fou_bo_fang_zhong_lie_biao = false
  const biao_shi = decodeURIComponent(lian_jie_2)
  const bo_fang_lie_biao_shi = `${lai_yuan_2}__${decodeURIComponent(lian_jie_2)}`
  let lie_biao = (await getListDetail(biao_shi, lai_yuan_2, 1)).list
  if (bo_fang_suo_yin_2 == null || lie_biao.length > bo_fang_suo_yin_2) {
    shi_fou_bo_fang_zhong_lie_biao = true
    await setTempList(bo_fang_lie_biao_shi, lie_biao)
    await playList(LIST_IDS.TEMP, huo_qu_lie_biao_bo_fang_suo_yin(lie_biao, bo_fang_suo_yin_2))
  }
  lie_biao = await getListDetailAll(lai_yuan_2, biao_shi)
  if (shi_fou_bo_fang_zhong_lie_biao) {
    if (listState.tempListMeta.id == biao_shi) await setTempList(bo_fang_lie_biao_shi, lie_biao)
  } else {
    await setTempList(bo_fang_lie_biao_shi, lie_biao)
    await playList(LIST_IDS.TEMP, huo_qu_lie_biao_bo_fang_suo_yin(lie_biao, bo_fang_suo_yin_2))
  }
}
export const playSonglist = async(lai_yuan: LX.OnlineSource, lian_jie: string, bo_fang_suo_yin?: number) => {
  try {
    await bo_fang_ge_qu_lie_biao_xiang_qing(lai_yuan, lian_jie, bo_fang_suo_yin)
  } catch (cuo_wu) {
    console.error(cuo_wu)
    throw new Error('Get play list failed.')
  }
}
