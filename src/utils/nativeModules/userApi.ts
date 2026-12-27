import { NativeEventEmitter, NativeModules } from 'react-native'

const { UserApiModule } = NativeModules

let jia_zai_jiao_ben_xin_xi: LX.UserApi.UserApiInfo | null = null
export const loadScript = (xin_xi: LX.UserApi.UserApiInfo & { script: string }) => {
  jia_zai_jiao_ben_xin_xi = xin_xi
  UserApiModule.loadScript({
    id: xin_xi.id,
    name: xin_xi.name,
    description: xin_xi.description,
    version: xin_xi.version ?? '',
    author: xin_xi.author ?? '',
    homepage: xin_xi.homepage ?? '',
    script: xin_xi.script,
  })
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
export const sendAction = <T extends keyof SendActions>(dong_zuo: T, shu_ju: SendActions[T]) => {
  UserApiModule.sendAction(dong_zuo, JSON.stringify(shu_ju))
}

// export const clearAppCache = CacheModule.clearAppCache as () => Promise<void>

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
export type ActionsEvent = { [K in keyof Actions]: { action: K, data: Actions[K] } }[keyof Actions]

export const onScriptAction = (chu_li_qi: (event: ActionsEvent) => void): () => void => {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const shi_jian_bian_liang_emitter = new NativeEventEmitter(UserApiModule)
  const shi_jian_ting_qi = shi_jian_bian_liang_emitter.addListener('api-action', yuan_shi_jian => {
    // NativeEventEmitter shares an event across listeners. Never replace its
    // JSON string with an object that the next listener will parse again.
    const yuan_shi_shu_ju: unknown = yuan_shi_jian.data
    const shi_jian = {
      ...yuan_shi_jian,
      data: typeof yuan_shi_shu_ju == 'string' && yuan_shi_shu_ju ? JSON.parse(yuan_shi_shu_ju) : yuan_shi_shu_ju,
    }
    if (shi_jian.action == 'init') {
      shi_jian.data = { ...shi_jian.data, info: { ...jia_zai_jiao_ben_xin_xi, ...shi_jian.data?.info } }
    } else if (shi_jian.action == 'showUpdateAlert') {
      if (!jia_zai_jiao_ben_xin_xi?.allowShowUpdateAlert) return
    }
    chu_li_qi(shi_jian as ActionsEvent)
  })

  return () => {
    shi_jian_ting_qi.remove()
  }
}

export const destroy = () => {
  UserApiModule.destroy()
}
