import { state } from './state'
import { event } from './event'

export const setStatus = (zhuang_tai: LX.UserApi.UserApiStatus['status'], xiao_xi: LX.UserApi.UserApiStatus['message']) => {
  state.status.status = zhuang_tai
  state.status.message = xiao_xi

  event.status_changed({ status: zhuang_tai, message: xiao_xi })
}


export const setUserApiList = (lie_biao: LX.UserApi.UserApiInfo[]) => {
  state.list = lie_biao

  event.list_changed([...lie_biao])
}

export const addUserApi = (xin_xi: LX.UserApi.UserApiInfo) => {
  state.list.push(xin_xi)

  event.list_changed([...state.list])
}


export const setUserApiAllowShowUpdateAlert = (biao_shi: string, qi_yong: boolean) => {
  const mu_biao_suo_yin = state.list.findIndex(jie_kou => jie_kou.id == biao_shi)
  if (mu_biao_suo_yin < 0) return
  state.list[mu_biao_suo_yin].allowShowUpdateAlert = qi_yong
  state.list.splice(mu_biao_suo_yin, 1, { ...state.list[mu_biao_suo_yin] })

  event.list_changed([...state.list])
}
