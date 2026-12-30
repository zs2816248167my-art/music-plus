import { NativeEventEmitter, NativeModules } from 'react-native'

const { UserApiModule } = NativeModules

const jia_zai_jiao_ben_xin_xi_biao = new Map<string, LX.UserApi.UserApiInfo>()
const mo_ren_yun_xing_shi = 'default'

export const hasMultiRuntimeSupport = () =>
  typeof UserApiModule?.loadScriptForRuntime == 'function' &&
  typeof UserApiModule?.sendActionForRuntime == 'function'

export const loadScript = (xin_xi: LX.UserApi.UserApiInfo & { script: string }, yun_xing_shi_id = mo_ren_yun_xing_shi) => {
  jia_zai_jiao_ben_xin_xi_biao.set(yun_xing_shi_id, xin_xi)
  const can_shu = {
    id: xin_xi.id,
    name: xin_xi.name,
    description: xin_xi.description,
    version: xin_xi.version ?? '',
    author: xin_xi.author ?? '',
    homepage: xin_xi.homepage ?? '',
    script: xin_xi.script,
  }
  if (yun_xing_shi_id !== mo_ren_yun_xing_shi && typeof UserApiModule?.loadScriptForRuntime == 'function') {
    UserApiModule.loadScriptForRuntime(yun_xing_shi_id, can_shu)
  } else {
    UserApiModule.loadScript(can_shu)
  }
}

export interface SendResponseParams {
  requestKey: string
  error: string | null
  response: {
    statusCode: number
    statusMessage: string
    headers: Record<string, string>
    body: any
  } | null
}
export interface SendActions {
  request: LX.UserApi.UserApiRequestParams
  response: SendResponseParams
}
export const sendAction = <T extends keyof SendActions>(
  dong_zuo: T,
  shu_ju: SendActions[T],
  yun_xing_shi_id = mo_ren_yun_xing_shi,
) => {
  const zai_he = JSON.stringify(shu_ju)
  if (yun_xing_shi_id !== mo_ren_yun_xing_shi && typeof UserApiModule?.sendActionForRuntime == 'function') {
    UserApiModule.sendActionForRuntime(yun_xing_shi_id, dong_zuo, zai_he)
  } else {
    UserApiModule.sendAction(dong_zuo, zai_he)
  }
}

export interface InitParams {
  status: boolean
  errorMessage: string
  info: LX.UserApi.UserApiInfo
}

export interface ResponseParams {
  status: boolean
  errorMessage?: string
  requestKey: string
  result: any
}
export interface UpdateInfoParams {
  name: string
  log: string
  updateUrl: string
}
export interface RequestParams {
  requestKey: string
  url: string
  options: {
    method: string
    data: any
    timeout: number
    headers: any
    binary: boolean
  }
}
export type CancelRequestParams = string

export interface Actions {
  init: InitParams
  request: RequestParams
  cancelRequest: CancelRequestParams
  response: ResponseParams
  showUpdateAlert: UpdateInfoParams
  log: string
}
export type ActionsEvent = { [K in keyof Actions]: { action: K, data: Actions[K], runtimeId?: string } }[keyof Actions]

export const onScriptAction = (chu_li_qi: (event: ActionsEvent) => void): () => void => {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const shi_jian_bian_liang_emitter = new NativeEventEmitter(UserApiModule)
  const shi_jian_ting_qi = shi_jian_bian_liang_emitter.addListener('api-action', yuan_shi_jian => {
    const yun_xing_shi_id: string = typeof yuan_shi_jian.runtimeId == 'string' && yuan_shi_jian.runtimeId ? yuan_shi_jian.runtimeId : mo_ren_yun_xing_shi
    const xin_xi = jia_zai_jiao_ben_xin_xi_biao.get(yun_xing_shi_id) ?? jia_zai_jiao_ben_xin_xi_biao.get(mo_ren_yun_xing_shi)
    // NativeEventEmitter shares an event across listeners. Never replace its
    // JSON string with an object that the next listener will parse again.
    const yuan_shi_shu_ju: unknown = yuan_shi_jian.data
    const shi_jian = {
      ...yuan_shi_jian,
      runtimeId: yun_xing_shi_id,
      data: typeof yuan_shi_shu_ju == 'string' && yuan_shi_shu_ju ? JSON.parse(yuan_shi_shu_ju) : yuan_shi_shu_ju,
    }
    if (shi_jian.action == 'init') {
      shi_jian.data = { ...shi_jian.data, info: { ...xin_xi, ...shi_jian.data?.info } }
    } else if (shi_jian.action == 'showUpdateAlert') {
      if (!xin_xi?.allowShowUpdateAlert || yun_xing_shi_id !== mo_ren_yun_xing_shi) return
    }
    chu_li_qi(shi_jian as ActionsEvent)
  })

  return () => {
    shi_jian_ting_qi.remove()
  }
}

export const destroy = (yun_xing_shi_id = mo_ren_yun_xing_shi) => {
  jia_zai_jiao_ben_xin_xi_biao.delete(yun_xing_shi_id)
  if (yun_xing_shi_id !== mo_ren_yun_xing_shi && typeof UserApiModule?.destroyRuntime == 'function') {
    UserApiModule.destroyRuntime(yun_xing_shi_id)
  } else {
    UserApiModule.destroy()
  }
}
