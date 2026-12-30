import { dismissOverlay, onModalDismissed, showSyncModeModal } from '@/navigation'
import syncState from '@/store/sync/state'
import syncActions from '@/store/sync/action'

type RemoveListener = (() => void) | null
let yi_chu_shi_jian: RemoveListener
let tong_bu_dan_chuang_xu_hao = 0
const zheng_zai_zhan_shi_ji_he = new Set<string>()
const dai_guan_bi_biao_shi_ji_he = new Set<string>()

export const setSyncStatus = (zhuang_tai: LX.Sync.Status) => {
  syncActions.setStatus(zhuang_tai)
}

export const setSyncMessage = (xiao_xi: LX.Sync.Status['message']) => {
  syncActions.setMessage(xiao_xi)
}

export const setSyncModeComponentId = (biao_shi: string) => {
  if (biao_shi && dai_guan_bi_biao_shi_ji_he.delete(biao_shi)) {
    void dismissOverlay(biao_shi)
    return
  }
  syncActions.setSyncModeComponentId(biao_shi)
}

const guan_bi_tong_bu_mo_shi_dan_chuang = (biao_shi?: string) => {
  const mu_biao_biao_shi = biao_shi ?? syncState.syncModeComponentId
  if (!mu_biao_biao_shi) return
  if (zheng_zai_zhan_shi_ji_he.has(mu_biao_biao_shi)) {
    dai_guan_bi_biao_shi_ji_he.add(mu_biao_biao_shi)
  }
  void dismissOverlay(mu_biao_biao_shi)
  if (syncState.syncModeComponentId == mu_biao_biao_shi) {
    syncActions.setSyncModeComponentId('')
  }
}

export const selectSyncMode = async<T extends keyof LX.Sync.ModeTypes>(fu_wu_duan_ming_cheng: string, lei_xing: T) => new Promise<LX.Sync.ModeTypes[T]>((resolve, reject) => {
  removeSyncModeEvent()
  syncActions.setServerInfo(fu_wu_duan_ming_cheng, lei_xing)
  const dan_chuang_biao_shi = `sync_mode_modal_${++tong_bu_dan_chuang_xu_hao}`
  syncActions.setSyncModeComponentId(dan_chuang_biao_shi)
  zheng_zai_zhan_shi_ji_he.add(dan_chuang_biao_shi)

  let yi_jie_shu = false
  let yi_chu_jian_ting_qi: RemoveListener = null

  const yi_chu_jian_ting_qi_zu = () => {
    yi_chu_jian_ting_qi?.()
    yi_chu_jian_ting_qi = null
    if (yi_chu_shi_jian === qu_xiao_ben_ci) yi_chu_shi_jian = null
    global.app_event.off('selectSyncMode', chu_li_xuan_ze_mo_shi)
  }

  const chu_li_xuan_ze_mo_shi = ({ mode: mo_shi }: LX.Sync.ModeType) => {
    if (yi_jie_shu) return
    yi_jie_shu = true
    yi_chu_jian_ting_qi_zu()
    guan_bi_tong_bu_mo_shi_dan_chuang(dan_chuang_biao_shi)
    resolve(mo_shi as LX.Sync.ModeTypes[T])
  }

  const qu_xiao_ben_ci = () => {
    if (yi_jie_shu) return
    yi_jie_shu = true
    yi_chu_jian_ting_qi_zu()
    guan_bi_tong_bu_mo_shi_dan_chuang(dan_chuang_biao_shi)
    reject(new Error('cancel'))
  }

  yi_chu_shi_jian = qu_xiao_ben_ci
  global.app_event.on('selectSyncMode', chu_li_xuan_ze_mo_shi)

  yi_chu_jian_ting_qi = onModalDismissed(dan_chuang_biao_shi, () => {
    if (syncState.syncModeComponentId == dan_chuang_biao_shi) syncActions.setSyncModeComponentId('')
    qu_xiao_ben_ci()
  })

  void showSyncModeModal(dan_chuang_biao_shi).then(jie_guo => {
    zheng_zai_zhan_shi_ji_he.delete(dan_chuang_biao_shi)
    if (dai_guan_bi_biao_shi_ji_he.delete(dan_chuang_biao_shi)) {
      if (jie_guo) void dismissOverlay(dan_chuang_biao_shi)
      return
    }
    if (!jie_guo) qu_xiao_ben_ci()
  }).catch(() => {
    zheng_zai_zhan_shi_ji_he.delete(dan_chuang_biao_shi)
    dai_guan_bi_biao_shi_ji_he.delete(dan_chuang_biao_shi)
    qu_xiao_ben_ci()
  })
})

export const removeSyncModeEvent = () => {
  if (!yi_chu_shi_jian) {
    guan_bi_tong_bu_mo_shi_dan_chuang()
    return
  }
  const qu_xiao_han_shu = yi_chu_shi_jian
  yi_chu_shi_jian = null
  qu_xiao_han_shu()
}
