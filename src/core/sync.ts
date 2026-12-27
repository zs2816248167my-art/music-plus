import { dismissOverlay, onModalDismissed, showSyncModeModal } from '@/navigation'
import syncState from '@/store/sync/state'
import syncActions from '@/store/sync/action'

type RemoveListener = (() => void) | null
let yi_chu_shi_jian: RemoveListener

export const setSyncStatus = (zhuang_tai: LX.Sync.Status) => {
  syncActions.setStatus(zhuang_tai)
}

export const setSyncMessage = (xiao_xi: LX.Sync.Status['message']) => {
  syncActions.setMessage(xiao_xi)
}

export const setSyncModeComponentId = (biao_shi: string) => {
  syncActions.setSyncModeComponentId(biao_shi)
}

const guan_bi_tong_bu_mo_shi_dan_chuang = () => {
  if (syncState.syncModeComponentId) {
    void dismissOverlay(syncState.syncModeComponentId)
    syncActions.setSyncModeComponentId('')
  }
}
export const selectSyncMode = async<T extends keyof LX.Sync.ModeTypes>(fu_wu_duan_ming_cheng: string, lei_xing: T) => new Promise<LX.Sync.ModeTypes[T]>((resolve, reject) => {
  removeSyncModeEvent()
  syncActions.setServerInfo(fu_wu_duan_ming_cheng, lei_xing)
  showSyncModeModal()

  const yi_chu_jian_ting_qi_zu = () => {
    yi_chu_jian_ting_qi!()
    yi_chu_jian_ting_qi = null
    yi_chu_shi_jian = null
    global.app_event.off('selectSyncMode', chu_li_xuan_ze_mo_shi)
  }

  const chu_li_xuan_ze_mo_shi = ({ mode: mo_shi }: LX.Sync.ModeType) => {
    yi_chu_jian_ting_qi_zu()
    guan_bi_tong_bu_mo_shi_dan_chuang()
    resolve(mo_shi as LX.Sync.ModeTypes[T])
  }

  yi_chu_shi_jian = () => {
    yi_chu_jian_ting_qi_zu()
    reject(new Error('cancel'))
  }

  global.app_event.on('selectSyncMode', chu_li_xuan_ze_mo_shi)

  let yi_chu_jian_ting_qi: RemoveListener = onModalDismissed(syncState.syncModeComponentId, () => {
    syncActions.setSyncModeComponentId('')
    yi_chu_shi_jian?.()
  })
})

export const removeSyncModeEvent = () => {
  if (!yi_chu_shi_jian) return
  yi_chu_shi_jian()
  yi_chu_shi_jian = null
  guan_bi_tong_bu_mo_shi_dan_chuang()
}
