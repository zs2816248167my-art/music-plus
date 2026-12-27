import { SYNC_CLOSE_CODE } from '@/plugins/sync/constants'
import { registerListActionEvent } from '../../../listEvent'

let zhu_xiao_ben_di_lie_biao_dong_zuo: (() => void) | null

export const registerEvent = (tao_jie_zi: LX.Sync.Socket) => {
  // socket = _socket
  // socket.onClose(() => {
  //   unregisterLocalListAction?.()
  //   unregisterLocalListAction = null
  // })
  unregisterEvent()
  zhu_xiao_ben_di_lie_biao_dong_zuo = registerListActionEvent((dong_zuo) => {
    if (!tao_jie_zi.moduleReadys?.list) return
    void tao_jie_zi.remoteQueueList.onListSyncAction(dong_zuo).catch(cuo_wu => {
      // TODO send status
      tao_jie_zi.moduleReadys.list = false
      tao_jie_zi.close(SYNC_CLOSE_CODE.failed)
      console.log(cuo_wu.message)
    })
  })
}

export const unregisterEvent = () => {
  zhu_xiao_ben_di_lie_biao_dong_zuo?.()
  zhu_xiao_ben_di_lie_biao_dong_zuo = null
}
