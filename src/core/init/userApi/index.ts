import {
  type InitParams,
  onScriptAction,
  sendAction,
  loadScript,
  destroy,
  hasMultiRuntimeSupport,
  type ResponseParams,
  type UpdateInfoParams,
  type RequestParams,
} from '@/utils/nativeModules/userApi'
import { log, setUserApiList, setUserApiStatus } from '@/core/userApi'
import settingState from '@/store/setting/state'
import BackgroundTimer from 'react-native-background-timer'
import { toOldMusicInfo } from '@/utils'
import { fetchData } from './request'
import { getUserApiList, getUserApiScript } from '@/utils/data'
import { confirmDialog, openUrl, tipDialog } from '@/utils/tools'
import { BUILTIN_USER_API_ID, BUILTIN_USER_APIS, isBuiltinUserApiId } from '@/config/builtinUserApi'
import { updateSetting } from '@/core/common'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'

const mo_ren_yun_xing_shi = 'default'

interface StandbyRuntimeState {
  runtimeId: string
  apiId: string
  ready: boolean
  sources: Record<string, { actions: string[], qualitys: LX.Quality[] }>
  activeKey?: string
}

const standbyPool: StandbyRuntimeState[] = ['standby', 'standby2'].map(runtimeId => ({
  runtimeId, apiId: '', ready: false, sources: {},
}))
const standbyFor = (runtimeId: string) => standbyPool.find(slot => slot.runtimeId === runtimeId)
let sendStandby: (data: LX.UserApi.UserApiRequestParams, runtimeId: string, timeout: number) => {
  promise: Promise<ResponseParams['result']>
  cancel: () => void
}

export const getStandbyUserApiId = (slot = standbyPool[0]) => slot.ready ? slot.apiId : ''
export const supportsStandbyMusicUrl = (source: string, slot = standbyPool[0]) =>
  slot.ready && Boolean(slot.sources[source]?.actions.includes('musicUrl'))
export const getStandbyQualityList = (source: string, slot = standbyPool[0]): LX.Quality[] =>
  slot.sources[source]?.qualitys ?? []

export const requestStandbyMusicUrl = (
  lai_yuan: string,
  ge_qu_xin_xi: LX.Music.MusicInfo,
  yin_zhi: LX.Quality,
  timeout = 4000,
  slot = standbyPool[0],
) => {
  if (!supportsStandbyMusicUrl(lai_yuan, slot)) return null
  const apiId = slot.apiId
  const task = sendStandby({
    requestKey: `standby_req__${Math.random().toString().substring(2)}`,
    data: {
      source: lai_yuan,
      action: 'musicUrl',
      info: { type: yin_zhi, musicInfo: toOldMusicInfo(ge_qu_xin_xi) },
    },
  }, slot.runtimeId, timeout)
  return {
    cancel: task.cancel,
    promise: task.promise.then(result => ({
      type: yin_zhi,
      url: String(result?.data?.url ?? result?.data ?? ''),
      apiId,
    })),
  }
}

const standbyAdapters = standbyPool.map(slot => ({
  getApiId: () => getStandbyUserApiId(slot),
  supportsMusicUrl: (source: string) => supportsStandbyMusicUrl(source, slot),
  getQualityList: (source: string) => getStandbyQualityList(source, slot),
  requestMusicUrl: (source: string, info: LX.Music.MusicInfo, quality: LX.Quality, timeout?: number) =>
    requestStandbyMusicUrl(source, info, quality, timeout, slot),
}))
export const getStandbyUserApis = () => standbyAdapters.filter(api => api.getApiId())
const publishStandbys = () => {
  if (!global.lx) return
  global.lx.standbyUserApis = getStandbyUserApis()
  global.lx.standbyUserApi = global.lx.standbyUserApis[0] ?? standbyAdapters[0]
}

export default async(she_zhi: LX.AppSetting) => {
  publishStandbys()
  const yong_hu_jie_kou_qing_qiu_ying_she = new Map<string, {
    runtimeId: string
    generation: number
    resolve: (value: ResponseParams['result']) => void
    reject: (error: Error) => void
    timeout: number
  }>()
  const jiao_ben_qing_qiu_ying_she = new Map<string, { runtimeId: string, owner?: string, request: Promise<any>, abort: () => void }>()
  const yun_xing_shi_dai_ci = new Map<string, number>()
  const huo_qu_dai_ci = (yun_xing_shi_id: string) => yun_xing_shi_dai_ci.get(yun_xing_shi_id) ?? 0
  const di_zeng_dai_ci = (yun_xing_shi_id: string) => {
    const xia_yi_dai = huo_qu_dai_ci(yun_xing_shi_id) + 1
    yun_xing_shi_dai_ci.set(yun_xing_shi_id, xia_yi_dai)
    // 中止该运行时此前仍在途的全部脚本 HTTP 请求，防止销毁后串台
    for (const [jian, ren_wu] of Array.from(jiao_ben_qing_qiu_ying_she.entries())) {
      if (ren_wu.runtimeId === yun_xing_shi_id) {
        jiao_ben_qing_qiu_ying_she.delete(jian)
        ren_wu.abort()
      }
    }
    return xia_yi_dai
  }

  const qu_xiao_qing_qiu = (qing_qiu_jian_ming_6: string, _xiao_xi: string, yun_xing_shi_id = mo_ren_yun_xing_shi) => {
    const fu_he_jian = `${yun_xing_shi_id}:${qing_qiu_jian_ming_6}`
    const mu_biao_4 = jiao_ben_qing_qiu_ying_she.get(fu_he_jian)
    if (!mu_biao_4) return
    jiao_ben_qing_qiu_ying_she.delete(fu_he_jian)
    mu_biao_4.abort()
  }

  const fa_song_jiao_ben_qing_qiu = (qing_qiu_jian_ming_5: string, di_zhi: string, xuan_xiang: RequestParams['options'], yun_xing_shi_id: string) => {
    const fu_he_jian = `${yun_xing_shi_id}:${qing_qiu_jian_ming_5}`
    const dai_ci = huo_qu_dai_ci(yun_xing_shi_id)
    let qing_qiu = fetchData(di_zhi, xuan_xiang)
    qing_qiu.request.then(xiang_ying_4 => {
      if (huo_qu_dai_ci(yun_xing_shi_id) !== dai_ci) return
      sendAction('response', {
        error: null,
        requestKey: qing_qiu_jian_ming_5,
        response: xiang_ying_4,
      }, yun_xing_shi_id)
    }).catch(cuo_wu_4 => {
      if (huo_qu_dai_ci(yun_xing_shi_id) !== dai_ci) return
      sendAction('response', {
        error: cuo_wu_4.message,
        requestKey: qing_qiu_jian_ming_5,
        response: null,
      }, yun_xing_shi_id)
    }).finally(() => {
      if (jiao_ben_qing_qiu_ying_she.get(fu_he_jian)?.request === qing_qiu.request) {
        jiao_ben_qing_qiu_ying_she.delete(fu_he_jian)
      }
    })
    jiao_ben_qing_qiu_ying_she.set(fu_he_jian, { runtimeId: yun_xing_shi_id, owner: standbyFor(yun_xing_shi_id)?.activeKey, ...qing_qiu })
  }

  const chuang_jian_yong_hu_jie_kou_qing_qiu = (
    shu_ju: LX.UserApi.UserApiRequestParams,
    yun_xing_shi_id = mo_ren_yun_xing_shi,
    chao_shi_hao_miao = 20_000,
  ) => {
    let yi_jie_shu = false
    const fu_he_jian = `${yun_xing_shi_id}:${shu_ju.requestKey}`
    const dai_ci = huo_qu_dai_ci(yun_xing_shi_id)
    const slot = standbyFor(yun_xing_shi_id)
    // 脚本 HTTP 使用独立随机键，发起时绑定当前请求代次，取消时不能清空整个运行时。
    if (slot) slot.activeKey = fu_he_jian
    const qing_li_bing_qu_xiao = (yuan_yin = 'request canceled') => {
      if (yi_jie_shu) return
      yi_jie_shu = true
      const mu_biao_3 = yong_hu_jie_kou_qing_qiu_ying_she.get(fu_he_jian)
      if (mu_biao_3) {
        yong_hu_jie_kou_qing_qiu_ying_she.delete(fu_he_jian)
        BackgroundTimer.clearTimeout(mu_biao_3.timeout)
        mu_biao_3.reject(new Error(yuan_yin))
      }
      if (slot) {
        for (const [jian, ren_wu] of Array.from(jiao_ben_qing_qiu_ying_she.entries())) {
          if (ren_wu.owner === fu_he_jian) {
            jiao_ben_qing_qiu_ying_she.delete(jian)
            ren_wu.abort()
          }
        }
      }
    }

    const chu_li_jie_kou_geng_xin = () => {
      if (yun_xing_shi_id !== mo_ren_yun_xing_shi) return
      qing_li_bing_qu_xiao('request failed')
    }
    const qing_qiu_cheng_nuo = new Promise<ResponseParams['result']>((resolve, reject) => {
      yong_hu_jie_kou_qing_qiu_ying_she.set(fu_he_jian, {
        runtimeId: yun_xing_shi_id,
        generation: dai_ci,
        resolve: (zhi) => { yi_jie_shu = true; resolve(zhi) },
        reject: (err) => { yi_jie_shu = true; reject(err) },
        timeout: BackgroundTimer.setTimeout(() => { qing_li_bing_qu_xiao('request timeout') }, chao_shi_hao_miao),
      })
      sendAction('request', shu_ju, yun_xing_shi_id)
    }).finally(() => {
      if (slot?.activeKey === fu_he_jian) slot.activeKey = undefined
      if (yun_xing_shi_id === mo_ren_yun_xing_shi) {
        global.state_event.off('apiSourceUpdated', chu_li_jie_kou_geng_xin)
      }
    })
    if (yun_xing_shi_id === mo_ren_yun_xing_shi) {
      global.state_event.on('apiSourceUpdated', chu_li_jie_kou_geng_xin)
    }
    return {
      promise: qing_qiu_cheng_nuo,
      cancel: () => { qing_li_bing_qu_xiao('request canceled') },
    }
  }

  sendStandby = chuang_jian_yong_hu_jie_kou_qing_qiu

  const yu_re_re_bei_nei_zhi_yuan = (primary: string) => {
    const ids = hasMultiRuntimeSupport() && isBuiltinUserApiId(primary)
      ? ['stellarwave', 'sixinone', 'helloworld', 'dialen', 'molan', 'fish']
          .map(name => `user_api_builtin_${name}`).filter(id => id !== primary && BUILTIN_USER_APIS.some(api => api.id === id))
      : []
    standbyPool.forEach((slot, index) => {
      const info = BUILTIN_USER_APIS.find(api => api.id === ids[index])
      if (slot.apiId === (info?.id ?? '')) return
      const generation = di_zeng_dai_ci(slot.runtimeId)
      slot.apiId = info?.id ?? ''
      slot.ready = false
      slot.sources = {}
      slot.activeKey = undefined
      if (!info) {
        destroy(slot.runtimeId)
        return
      }
      void getUserApiScript(info.id).then(script => {
        if (generation !== huo_qu_dai_ci(slot.runtimeId)) return
        if (!script) slot.apiId = ''
        else loadScript({ ...info, script }, slot.runtimeId)
      }).catch(() => {
        if (generation === huo_qu_dai_ci(slot.runtimeId)) slot.apiId = ''
      })
    })
    publishStandbys()
  }

  const chu_li_yong_hu_jie_kou_xiang_ying = ({ status: zhuang_tai_2, result: jie_guo, requestKey: qing_qiu_jian_ming_4, errorMessage: cuo_wu_xiao_xi_2 }: ResponseParams, yun_xing_shi_id: string) => {
    const fu_he_jian = `${yun_xing_shi_id}:${qing_qiu_jian_ming_4}`
    const mu_biao = yong_hu_jie_kou_qing_qiu_ying_she.get(fu_he_jian)
    if (!mu_biao || mu_biao.generation !== huo_qu_dai_ci(yun_xing_shi_id)) return
    yong_hu_jie_kou_qing_qiu_ying_she.delete(fu_he_jian)
    BackgroundTimer.clearTimeout(mu_biao.timeout)
    if (zhuang_tai_2) mu_biao.resolve(jie_guo)
    else mu_biao.reject(new Error(cuo_wu_xiao_xi_2 ?? 'failed'))
  }

  const chu_li_re_bei_zhuang_tai_bian_geng = ({ status: zhuang_tai, info: xin_xi }: InitParams, re_bei_zhuang_tai: StandbyRuntimeState) => {
    if (!xin_xi || xin_xi.id !== re_bei_zhuang_tai.apiId) return
    if (zhuang_tai && xin_xi.sources) {
      const ping_tai_biao: Record<string, { actions: string[], qualitys: LX.Quality[] }> = {}
      for (const [lai_yuan, { actions: dong_zuo_zu, type: lei_xing_2, qualitys: lai_yuan_yin_zhi_zu }] of Object.entries(xin_xi.sources)) {
        if (lei_xing_2 != 'music') continue
        ping_tai_biao[lai_yuan] = { actions: dong_zuo_zu, qualitys: lai_yuan_yin_zhi_zu }
      }
      re_bei_zhuang_tai.sources = ping_tai_biao
      re_bei_zhuang_tai.ready = true
    } else {
      re_bei_zhuang_tai.ready = false
      re_bei_zhuang_tai.apiId = ''
      re_bei_zhuang_tai.sources = {}
    }
    publishStandbys()
  }

  const chu_li_zhuang_tai_bian_geng = ({ status: zhuang_tai, errorMessage: cuo_wu_xiao_xi, info: xin_xi }: InitParams) => {
    setUserApiStatus(zhuang_tai, cuo_wu_xiao_xi)
    if (!xin_xi || xin_xi.id !== settingState.setting['common.apiSource']) return
    if (zhuang_tai) {
      if (xin_xi.sources) {
        let jie_kou_zu: any = {}
        let yin_zhi_zu: LX.QualityList = {}
        for (const [lai_yuan, { actions: dong_zuo_zu, type: lei_xing_2, qualitys: lai_yuan_yin_zhi_zu }] of Object.entries(xin_xi.sources)) {
          if (lei_xing_2 != 'music') continue
          jie_kou_zu[lai_yuan as LX.Source] = {}
          for (const dong_zuo of dong_zuo_zu) {
            switch (dong_zuo) {
              case 'musicUrl':
                jie_kou_zu[lai_yuan].getMusicUrl = (ge_qu_xin_xi_3: LX.Music.MusicInfo, lei_xing: LX.Quality) => {
                  const qing_qiu_jian_ming_3 = `request__${Math.random().toString().substring(2)}`
                  const ren_wu = chuang_jian_yong_hu_jie_kou_qing_qiu({
                    requestKey: qing_qiu_jian_ming_3,
                    data: {
                      source: lai_yuan,
                      action: 'musicUrl',
                      info: {
                        type: lei_xing,
                        musicInfo: ge_qu_xin_xi_3,
                      },
                    },
                  })
                  return {
                    canceleFn() {
                      ren_wu.cancel()
                    },
                    promise: ren_wu.promise.then(xiang_ying_3 => {
                      return { type: lei_xing, url: xiang_ying_3.data.url }
                    }).catch(cuo_wu_3 => {
                      console.log(cuo_wu_3.message)
                      throw cuo_wu_3
                    }),
                  }
                }
                break
              case 'lyric':
                jie_kou_zu[lai_yuan].getLyric = (ge_qu_xin_xi_2: LX.Music.MusicInfo) => {
                  const qing_qiu_jian_ming_2 = `request__${Math.random().toString().substring(2)}`
                  const ren_wu = chuang_jian_yong_hu_jie_kou_qing_qiu({
                    requestKey: qing_qiu_jian_ming_2,
                    data: {
                      source: lai_yuan,
                      action: 'lyric',
                      info: {
                        type: lei_xing_2,
                        musicInfo: ge_qu_xin_xi_2,
                      },
                    },
                  })
                  return {
                    canceleFn() {
                      ren_wu.cancel()
                    },
                    promise: ren_wu.promise.then(xiang_ying_2 => {
                      return xiang_ying_2.data
                    }).catch(async cuo_wu_2 => {
                      console.log(cuo_wu_2.message)
                      return Promise.reject(cuo_wu_2)
                    }),
                  }
                }
                break
              case 'pic':
                jie_kou_zu[lai_yuan].getPic = (ge_qu_xin_xi: LX.Music.MusicInfo) => {
                  const qing_qiu_jian_ming = `request__${Math.random().toString().substring(2)}`
                  const ren_wu = chuang_jian_yong_hu_jie_kou_qing_qiu({
                    requestKey: qing_qiu_jian_ming,
                    data: {
                      source: lai_yuan,
                      action: 'pic',
                      info: {
                        type: lei_xing_2,
                        musicInfo: ge_qu_xin_xi,
                      },
                    },
                  })
                  return {
                    canceleFn() {
                      ren_wu.cancel()
                    },
                    promise: ren_wu.promise.then(xiang_ying => {
                      return xiang_ying.data
                    }).catch(async cuo_wu => {
                      console.log(cuo_wu.message)
                      return Promise.reject(cuo_wu)
                    }),
                  }
                }
                break
              default:
                break
            }
          }
          yin_zhi_zu[lai_yuan as LX.Source] = lai_yuan_yin_zhi_zu
        }
        global.lx.qualityList = yin_zhi_zu
        global.lx.apis = jie_kou_zu
        global.state_event.apiSourceUpdated(settingState.setting['common.apiSource'])
        // 主源就绪后静默在独立 QuickJS 线程预热两个内置源
        yu_re_re_bei_nei_zhi_yuan(settingState.setting['common.apiSource'])
      }
    } else {
      if (cuo_wu_xiao_xi) {
        void tipDialog({
          message: `${global.i18n.t('user_api__init_failed_alert', { name: xin_xi.name })}\n${cuo_wu_xiao_xi}`,
          btnText: global.i18n.t('ok'),
        })
      }
    }
    if (!global.lx.apiInitPromise[1]) global.lx.apiInitPromise[2](zhuang_tai)
  }

  const xian_shi_geng_xin_jing_gao = ({ name: ming_cheng, log: ri_zhi, updateUrl: geng_xin_di_zhi }: UpdateInfoParams) => {
    if (geng_xin_di_zhi) {
      void confirmDialog({
        message: `${global.i18n.t('user_api_update_alert', { name: ming_cheng })}\n${ri_zhi}`,
        confirmButtonText: global.i18n.t('user_api_update_alert_open_url'),
        cancelButtonText: global.i18n.t('close'),
      }).then(que_ren => {
        if (!que_ren) return
        setTimeout(() => {
          void openUrl(geng_xin_di_zhi)
        }, 300)
      })
    } else {
      void tipDialog({
        message: `${global.i18n.t('user_api_update_alert', { name: ming_cheng })}\n${ri_zhi}`,
        btnText: global.i18n.t('ok'),
      })
    }
  }

  onScriptAction((shi_jian) => {
    const yun_xing_shi_id = shi_jian.runtimeId ?? mo_ren_yun_xing_shi
    const slot = standbyFor(yun_xing_shi_id)
    switch (shi_jian.action) {
      case 'init':
        if ((shi_jian as unknown as { errorMessage?: string }).errorMessage) shi_jian.data.errorMessage = (shi_jian as unknown as { errorMessage: string }).errorMessage
        if (slot) chu_li_re_bei_zhuang_tai_bian_geng(shi_jian.data, slot)
        else chu_li_zhuang_tai_bian_geng(shi_jian.data)
        break
      case 'response':
        chu_li_yong_hu_jie_kou_xiang_ying(shi_jian.data, yun_xing_shi_id)
        break
      case 'request':
        fa_song_jiao_ben_qing_qiu(shi_jian.data.requestKey, shi_jian.data.url, shi_jian.data.options, yun_xing_shi_id)
        break
      case 'cancelRequest':
        qu_xiao_qing_qiu(shi_jian.data, 'request canceled', yun_xing_shi_id)
        break
      case 'showUpdateAlert':
        if (yun_xing_shi_id === mo_ren_yun_xing_shi) xian_shi_geng_xin_jing_gao(shi_jian.data)
        break
      case 'log':
        switch ((shi_jian as unknown as { type: keyof typeof log }).type) {
          case 'log':
          case 'info':
            log.info((shi_jian as unknown as { log: string }).log)
            break
          case 'error':
            log.error((shi_jian as unknown as { log: string }).log)
            break
          case 'warn':
            log.warn((shi_jian as unknown as { log: string }).log)
            break
          default:
            break
        }
        break
      default:
        break
    }
  })

  const yong_hu_jie_kou_lie_biao = await getUserApiList()
  setUserApiList(yong_hu_jie_kou_lie_biao)
  const xuan_zhong_jie_kou_biao_shi = she_zhi['common.apiSource']
  const shi_fou_bian_liang_available = Boolean(xuan_zhong_jie_kou_biao_shi) && (
    yong_hu_jie_kou_lie_biao.some(jie_kou_2 => jie_kou_2.id === xuan_zhong_jie_kou_biao_shi) ||
    apiSourceInfo.some(jie_kou => jie_kou.id === xuan_zhong_jie_kou_biao_shi && !jie_kou.disabled)
  )
  if (!shi_fou_bian_liang_available) {
    she_zhi['common.apiSource'] = BUILTIN_USER_API_ID
    updateSetting({ 'common.apiSource': BUILTIN_USER_API_ID })
  }
}
