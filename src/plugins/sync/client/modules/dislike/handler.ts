// 这个文件导出的方法将暴露给服务端调用，第一个参数固定为当前 socket 对象
import { handleRemoteDislikeAction, getLocalDislikeData, setLocalDislikeData } from '../../../dislikeEvent'
import log from '../../../log'
// import { SYNC_CLOSE_CODE } from '@/config/constant'
import { removeSyncModeEvent, selectSyncMode } from '@/core/sync'
import { toMD5 } from '@/utils/tools'
import { registerEvent, unregisterEvent } from './localEvent'

const ri_zhi_xin_xi = (shi_jian_ming_cheng: string, cheng_gong = false) => {
  log.info(`[${shi_jian_ming_cheng}]${shi_jian_ming_cheng.replace('list:sync:list_sync_', '').replace(/_/g, ' ')}${cheng_gong ? ' success' : ''}`)
}
// const logError = (eventName: string, err: Error) => {
//   log.error(`[${eventName}]${eventName.replace('list:sync:list_sync_', '').replace(/_/g, ' ')} error: ${err.message}`)
// }
const handler: LX.Sync.ClientSyncHandlerDislikeActions<LX.Sync.Socket> = {
  async onDislikeSyncAction(tao_jie_zi_6, dong_zuo) {
    if (!tao_jie_zi_6.moduleReadys?.dislike) return
    await handleRemoteDislikeAction(dong_zuo)
  },

  async dislike_sync_get_md5(tao_jie_zi_5) {
    ri_zhi_xin_xi('dislike:sync:dislike_sync_get_md5')
    return toMD5((await getLocalDislikeData()).trim())
  },


  async dislike_sync_get_sync_mode(tao_jie_zi_4) {
    ri_zhi_xin_xi('dislike:sync:dislike_sync_get_sync_mode')
    const bian_liang_unsubscribe = tao_jie_zi_4.onClose(() => {
      removeSyncModeEvent()
    })
    return selectSyncMode(tao_jie_zi_4.data.keyInfo.serverName, 'dislike').finally(bian_liang_unsubscribe)
  },

  async dislike_sync_get_list_data(tao_jie_zi_3) {
    ri_zhi_xin_xi('dislike:sync:dislike_sync_get_list_data')
    return getLocalDislikeData()
  },

  async dislike_sync_set_list_data(tao_jie_zi_2, shu_ju) {
    ri_zhi_xin_xi('dislike:sync:dislike_sync_set_list_data')
    await setLocalDislikeData(shu_ju)
  },

  async dislike_sync_finished(tao_jie_zi) {
    ri_zhi_xin_xi('dislike:sync:finished')
    tao_jie_zi.moduleReadys.dislike = true
    registerEvent(tao_jie_zi)
    tao_jie_zi.onClose(() => {
      unregisterEvent()
    })
  },
}

export default handler
