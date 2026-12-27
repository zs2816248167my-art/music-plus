import { createList, setTempList } from '@/core/list'
import { playList } from '@/core/player/player'
import { getListDetail, getListDetailAll } from '@/core/songlist'
import { LIST_IDS } from '@/config/constant'
import listState from '@/store/list/state'
import syncSourceList from '@/core/syncSourceList'
import { confirmDialog, toMD5, toast } from '@/utils/tools'
import { type Source } from '@/store/songlist/state'

const huo_qu_lie_biao_shi = (biao_shi_3: string, lai_yuan_3: LX.OnlineSource) => `${lai_yuan_3}__${biao_shi_3}`

export const handlePlay = async(biao_shi_2: string, lai_yuan_2: Source, lie_biao_2?: LX.Music.MusicInfoOnline[], suo_yin = 0) => {
  const lie_biao_shi_2 = huo_qu_lie_biao_shi(biao_shi_2, lai_yuan_2)
  let shi_fou_bo_fang_zhong_lie_biao = false
  // console.log(list)
  if (!lie_biao_2?.length) lie_biao_2 = (await getListDetail(biao_shi_2, lai_yuan_2, 1)).list
  if (lie_biao_2?.length) {
    await setTempList(lie_biao_shi_2, [...lie_biao_2])
    void playList(LIST_IDS.TEMP, suo_yin)
    shi_fou_bo_fang_zhong_lie_biao = true
  }
  const wan_zheng_lie_biao = await getListDetailAll(lai_yuan_2, biao_shi_2)
  if (!wan_zheng_lie_biao.length) return
  if (shi_fou_bo_fang_zhong_lie_biao) {
    if (listState.tempListMeta.id == lie_biao_shi_2) {
      await setTempList(lie_biao_shi_2, [...wan_zheng_lie_biao])
    }
  } else {
    await setTempList(lie_biao_shi_2, [...wan_zheng_lie_biao])
    void playList(LIST_IDS.TEMP, suo_yin)
  }
}

export const handleCollect = async(biao_shi: string, lai_yuan: Source, ming_cheng: string) => {
  const lie_biao_shi = huo_qu_lie_biao_shi(biao_shi, lai_yuan)

  const mu_biao_lie_biao = listState.userList.find(chang_du => chang_du.sourceListId == lie_biao_shi || (chang_du.source == lai_yuan && chang_du.sourceListId == biao_shi))
  if (mu_biao_lie_biao) {
    const que_ren = await confirmDialog({
      message: global.i18n.t('duplicate_list_tip', { name: mu_biao_lie_biao.name }),
      cancelButtonText: global.i18n.t('list_import_part_button_cancel'),
      confirmButtonText: global.i18n.t('confirm_button_text'),
    })
    if (!que_ren) return
    void syncSourceList(mu_biao_lie_biao)
    return
  }

  const lie_biao = await getListDetailAll(lai_yuan, biao_shi)
  await createList({
    name: ming_cheng,
    id: `${lai_yuan}_${toMD5(lie_biao_shi)}`,
    list: lie_biao,
    source: lai_yuan,
    sourceListId: biao_shi,
  })
  toast(global.i18n.t('collect_success'))
}
