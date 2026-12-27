import handleAuth from './auth'
import { connect as socketConnect, disconnect as socketDisconnect, sendSyncStatus, sendSyncMessage } from './client'
// import { getSyncHost } from '@/utils/data'
import log from '../log'
import { parseUrl } from './utils'
import { SYNC_CODE } from '../constants'

let bian_liang_connect_biao_shi = 0

const chu_li_bian_liang_connect = async(zhu_ji_2: string, ren_zheng_dai_ma_2?: string) => {
  // const hostInfo = await getSyncHost()
  // console.log(hostInfo)
  // if (!hostInfo || !hostInfo.host || !hostInfo.port) throw new Error(SYNC_CODE.unknownServiceAddress)
  const biao_shi_2 = bian_liang_connect_biao_shi
  const di_zhi_xin_xi = parseUrl(zhu_ji_2)
  await bian_liang_disconnect_fu_wu_duan(false)
  if (biao_shi_2 != bian_liang_connect_biao_shi) return
  const jian_ming_xin_xi = await handleAuth(di_zhi_xin_xi, ren_zheng_dai_ma_2)
  if (biao_shi_2 != bian_liang_connect_biao_shi) return
  socketConnect(di_zhi_xin_xi, jian_ming_xin_xi)
}
const chu_li_bian_liang_disconnect = async() => {
  await socketDisconnect()
}

const bian_liang_connect_fu_wu_duan = async(zhu_ji: string, ren_zheng_dai_ma?: string) => {
  sendSyncStatus({
    status: false,
    message: SYNC_CODE.connecting,
  })
  const biao_shi = bian_liang_connect_biao_shi
  return chu_li_bian_liang_connect(zhu_ji, ren_zheng_dai_ma).catch(async cuo_wu_2 => {
    if (biao_shi != bian_liang_connect_biao_shi) return
    sendSyncStatus({
      status: false,
      message: cuo_wu_2.message,
    })
    switch (cuo_wu_2.message) {
      case SYNC_CODE.connectServiceFailed:
      case SYNC_CODE.missingAuthCode:
        break
      default:
        log.r_warn(cuo_wu_2.message)
        break
    }

    return Promise.reject(cuo_wu_2)
  })
}

const bian_liang_disconnect_fu_wu_duan = async(shi_fou_chong_zhi_zhuang_tai = true) => chu_li_bian_liang_disconnect().then(() => {
  log.info('disconnect...')
  if (shi_fou_chong_zhi_zhuang_tai) {
    bian_liang_connect_biao_shi++
    sendSyncStatus({
      status: false,
      message: '',
    })
  }
}).catch((cuo_wu: any) => {
  log.error(`disconnect error: ${cuo_wu.message as string}`)
  sendSyncMessage(cuo_wu.message as string)
})

export {
  bian_liang_connect_fu_wu_duan as connectServer,
  bian_liang_disconnect_fu_wu_duan as disconnectServer,
}

export {
  getStatus,
} from './client'
