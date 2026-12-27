import { action, state } from '@/store/userApi'
import { addUserApi, getUserApiScript, removeUserApi as removeUserApiFromStore, setUserApiAllowShowUpdateAlert as setUserApiAllowShowUpdateAlertFromStore } from '@/utils/data'
import { destroy, loadScript } from '@/utils/nativeModules/userApi'
import { log as writeLog } from '@/utils/log'


export const setUserApi = async(jie_kou_biao_shi: string) => {
  global.lx.qualityList = {}
  setUserApiStatus(false, 'initing')

  const mu_biao = state.list.find(jie_kou => jie_kou.id === jie_kou_biao_shi)
  if (!mu_biao) throw new Error('api not found')
  const jiao_ben_2 = await getUserApiScript(mu_biao.id)
  loadScript({ ...mu_biao, script: jiao_ben_2 })
}

export const destroyUserApi = () => {
  destroy()
}


export const setUserApiStatus: typeof action['setStatus'] = (zhuang_tai, xiao_xi) => {
  action.setStatus(zhuang_tai, xiao_xi)
}

export const setUserApiList: typeof action['setUserApiList'] = (lie_biao_2) => {
  action.setUserApiList(lie_biao_2)
}

export const importUserApi = async(jiao_ben: string) => {
  const xin_xi = await addUserApi(jiao_ben)
  action.addUserApi(xin_xi)
}

export const removeUserApi = async(biao_shi_zu: string[]) => {
  const lie_biao = await removeUserApiFromStore(biao_shi_zu)
  action.setUserApiList(lie_biao)
}

export const setUserApiAllowShowUpdateAlert = async(biao_shi: string, qi_yong: boolean) => {
  await setUserApiAllowShowUpdateAlertFromStore(biao_shi, qi_yong)
  action.setUserApiAllowShowUpdateAlert(biao_shi, qi_yong)
}

export const log = {
  r_info(...can_shu_7: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    writeLog.info(...can_shu_7)
  },
  r_warn(...can_shu_6: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    writeLog.warn(...can_shu_6)
  },
  r_error(...can_shu_5: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    writeLog.error(...can_shu_5)
  },
  log(...can_shu_4: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    if (global.lx.isEnableUserApiLog) writeLog.info(...can_shu_4)
  },
  info(...can_shu_3: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    if (global.lx.isEnableUserApiLog) writeLog.info(...can_shu_3)
  },
  warn(...can_shu_2: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    if (global.lx.isEnableUserApiLog) writeLog.warn(...can_shu_2)
  },
  error(...can_shu: any[]) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    if (global.lx.isEnableUserApiLog) writeLog.error(...can_shu)
  },
}
