import { encryptMsg, decryptMsg } from './utils'
import { callObj } from './sync'
// import { action as commonAction } from '@/store/modules/common'
// import { getStore } from '@/store'
// import registerSyncListHandler from './syncList'
import log from '../log'
import { aesEncrypt } from '../utils'
import { setSyncStatus } from '@/core/sync'
import { dateFormat } from '@/utils/common'
import { createMsg2call } from 'message2call'
import { toast } from '@/utils/tools'
import { SYNC_CLOSE_CODE, SYNC_CODE } from '../constants'

let zhuang_tai: LX.Sync.Status = {
  status: false,
  message: '',
}

export const sendSyncStatus = (xin_zhuang_tai: Omit<LX.Sync.Status, 'address'>) => {
  zhuang_tai.status = xin_zhuang_tai.status
  zhuang_tai.message = xin_zhuang_tai.message
  setSyncStatus(zhuang_tai)
}

export const sendSyncMessage = (xiao_xi_2: string) => {
  zhuang_tai.message = xiao_xi_2
  setSyncStatus(zhuang_tai)
}

const bian_liang_heartbeat_gong_ju = {
  failedNum: 0,
  maxTryNum: 100000,
  stepMs: 3000,
  connectTimeout: null as NodeJS.Timeout | null,
  pingTimeout: null as NodeJS.Timeout | null,
  delayRetryTimeout: null as NodeJS.Timeout | null,
  handleOpen() {
    console.log('open')
    // this.failedNum = 0
    this.heartbeat()
  },
  heartbeat() {
    if (this.pingTimeout) clearTimeout(this.pingTimeout)

    // Use `WebSocket#terminate()`, which immediately destroys the connection,
    // instead of `WebSocket#close()`, which waits for the close timer.
    // Delay should be equal to the interval at which your server
    // sends out pings plus a conservative assumption of the latency.
    this.pingTimeout = setTimeout(() => {
      ke_hu_duan?.close()
    }, 30000 + 1000)
  },
  reConnnect() {
    this.clearTimeout()
    // client = null
    if (!ke_hu_duan) return

    if (++this.failedNum > this.maxTryNum) {
      this.failedNum = 0
      sendSyncStatus({
        status: false,
        message: 'Connect error',
      })
      throw new Error('connect error')
    }

    const deng_dai_shi_jian = Math.min(2000 + Math.floor(this.failedNum / 2) * this.stepMs, 30000)

    // sendSyncStatus({
    //   status: false,
    //   message: `Waiting ${waitTime / 1000}s reconnnect...`,
    // })

    this.delayRetryTimeout = setTimeout(() => {
      this.delayRetryTimeout = null
      if (!ke_hu_duan) return
      console.log(dateFormat(new Date()), 'reconnnect...')
      sendSyncStatus({
        status: false,
        message: `Try reconnnect... (${this.failedNum})`,
      })
      connect(ke_hu_duan.data.urlInfo, ke_hu_duan.data.keyInfo)
    }, deng_dai_shi_jian)
  },
  clearTimeout() {
    if (this.connectTimeout) {
      clearTimeout(this.connectTimeout)
      this.connectTimeout = null
    }
    if (this.delayRetryTimeout) {
      clearTimeout(this.delayRetryTimeout)
      this.delayRetryTimeout = null
    }
    if (this.pingTimeout) {
      clearTimeout(this.pingTimeout)
      this.pingTimeout = null
    }
  },
  connect(tao_jie_zi: LX.Sync.Socket) {
    console.log('heartbeatTools connect')
    this.connectTimeout = setTimeout(() => {
      this.connectTimeout = null
      if (ke_hu_duan) {
        try {
          ke_hu_duan.close(SYNC_CLOSE_CODE.failed)
        } catch {}
      }
      if (++this.failedNum > this.maxTryNum) {
        this.failedNum = 0
        sendSyncStatus({
          status: false,
          message: 'Connect error',
        })
        throw new Error('connect error')
      }
      sendSyncStatus({
        status: false,
        message: 'Connect timeout, try reconnect...',
      })
      this.reConnnect()
    }, 2 * 60 * 1000)
    tao_jie_zi.addEventListener('open', () => {
      if (this.connectTimeout) {
        clearTimeout(this.connectTimeout)
        this.connectTimeout = null
      }
      this.handleOpen()
    })
    tao_jie_zi.addEventListener('message', ({ data: shu_ju_5 }) => {
      if (shu_ju_5 == 'ping') this.heartbeat()
    })
    tao_jie_zi.addEventListener('close', (shi_jian) => {
      // console.log(event.code)
      switch (shi_jian.code) {
        case SYNC_CLOSE_CODE.normal:
        case SYNC_CLOSE_CODE.failed:
          return
      }
      this.reConnnect()
    })
  },
}


let ke_hu_duan: LX.Sync.Socket | null
// let listSyncPromise: Promise<void>
export const connect = (di_zhi_xin_xi: LX.Sync.UrlInfo, jian_ming_xin_xi: LX.Sync.KeyInfo) => {
  ke_hu_duan = new WebSocket(`${di_zhi_xin_xi.wsProtocol}//${di_zhi_xin_xi.hostPath}/socket?i=${encodeURIComponent(jian_ming_xin_xi.clientId)}&t=${encodeURIComponent(aesEncrypt(SYNC_CODE.msgConnect, jian_ming_xin_xi.key))}`) as LX.Sync.Socket
  ke_hu_duan.data = {
    keyInfo: jian_ming_xin_xi,
    urlInfo: di_zhi_xin_xi,
  }
  bian_liang_heartbeat_gong_ju.connect(ke_hu_duan)

  let guan_bi_shi_jian_zu: Array<(err: Error) => (void | Promise<void>)> = []
  let bian_liang_disconnected = true

  const bian_liang_message2read = createMsg2call<LX.Sync.ServerSyncActions>({
    funcsObj: {
      ...callObj,
      finished() {
        toast('Sync connected')
        ke_hu_duan!.isReady = true
        sendSyncStatus({
          status: true,
          message: '',
        })
        bian_liang_heartbeat_gong_ju.failedNum = 0
      },
    },
    timeout: 120 * 1000,
    sendMessage(shu_ju_4) {
      if (bian_liang_disconnected) throw new Error('disconnected')
      void encryptMsg(jian_ming_xin_xi, JSON.stringify(shu_ju_4)).then((shu_ju_3) => {
        ke_hu_duan?.send(shu_ju_3)
      }).catch((cuo_wu_6) => {
        log.error('encrypt msg error: ', cuo_wu_6)
        ke_hu_duan?.close(SYNC_CLOSE_CODE.failed)
      })
    },
    onCallBeforeParams(yuan_shi_can_shu_zu) {
      return [ke_hu_duan, ...yuan_shi_can_shu_zu]
    },
    onError(cuo_wu_5, lu_jing, fen_zu_ming_cheng) {
      const ming_cheng = fen_zu_ming_cheng ?? ''
      log.r_error(`sync call ${ming_cheng} ${lu_jing.join('.')} error:`, cuo_wu_5)
      // if (groupName == null) return
      // client?.close(SYNC_CLOSE_CODE.failed)
      // sendSyncStatus({
      //   status: false,
      //   message: error.message,
      // })
    },
  })

  ke_hu_duan.remote = bian_liang_message2read.remote
  ke_hu_duan.remoteQueueList = bian_liang_message2read.createQueueRemote('list')
  ke_hu_duan.remoteQueueDislike = bian_liang_message2read.createQueueRemote('dislike')

  ke_hu_duan.addEventListener('message', ({ data: shu_ju_2 }) => {
    if (shu_ju_2 == 'ping') return
    if (typeof shu_ju_2 === 'string') {
      void decryptMsg(jian_ming_xin_xi, shu_ju_2).then((shu_ju) => {
        let tong_bu_shu_ju: LX.Sync.ServerSyncActions
        try {
          tong_bu_shu_ju = JSON.parse(shu_ju)
        } catch (cuo_wu_4) {
          log.error('parse msg error: ', cuo_wu_4)
          ke_hu_duan?.close(SYNC_CLOSE_CODE.failed)
          return
        }
        bian_liang_message2read.message(tong_bu_shu_ju)
      }).catch((cuo_wu_3) => {
        log.error('decrypt msg error: ', cuo_wu_3)
        ke_hu_duan?.close(SYNC_CLOSE_CODE.failed)
      })
    }
  })
  ke_hu_duan.onClose = function(chu_li_qi_2: typeof guan_bi_shi_jian_zu[number]) {
    guan_bi_shi_jian_zu.push(chu_li_qi_2)
    return () => {
      guan_bi_shi_jian_zu.splice(guan_bi_shi_jian_zu.indexOf(chu_li_qi_2), 1)
    }
  }

  const chu_shi_hua_xiao_xi = 'Wait syncing...'
  ke_hu_duan.addEventListener('open', () => {
    log.info('connect')
    // const store = getStore()
    // global.lx.syncKeyInfo = keyInfo
    ke_hu_duan!.isReady = false
    ke_hu_duan!.moduleReadys = {
      list: false,
      dislike: false,
    }
    bian_liang_disconnected = false
    sendSyncStatus({
      status: false,
      message: chu_shi_hua_xiao_xi,
    })
  })
  ke_hu_duan.addEventListener('close', ({ code: dai_ma }) => {
    const cuo_wu_2 = new Error('closed')
    try {
      for (const chu_li_qi of guan_bi_shi_jian_zu) void chu_li_qi(cuo_wu_2)
    } catch (cuo_wu: any) {
      log.error(cuo_wu?.message)
    }
    guan_bi_shi_jian_zu = []
    bian_liang_disconnected = true
    bian_liang_message2read.destroy()
    switch (dai_ma) {
      case SYNC_CLOSE_CODE.normal:
      // case SYNC_CLOSE_CODE.failed:
        sendSyncStatus({
          status: false,
          message: '',
        })
        break
      case SYNC_CLOSE_CODE.failed:
        if (!zhuang_tai.message || zhuang_tai.message == chu_shi_hua_xiao_xi) {
          sendSyncStatus({
            status: false,
            message: 'failed',
          })
        }
        break
    }
  })
  ke_hu_duan.addEventListener('error', ({ message: xiao_xi }) => {
    sendSyncStatus({
      status: false,
      message: xiao_xi,
    })
  })
}

export const disconnect = async() => {
  if (!ke_hu_duan) return
  log.info('disconnecting...')
  ke_hu_duan.close(SYNC_CLOSE_CODE.normal)
  ke_hu_duan = null
  bian_liang_heartbeat_gong_ju.clearTimeout()
  bian_liang_heartbeat_gong_ju.failedNum = 0
}

export const getStatus = (): LX.Sync.Status => zhuang_tai
