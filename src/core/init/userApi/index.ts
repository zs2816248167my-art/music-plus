import { type InitParams, onScriptAction, sendAction, type ResponseParams, type UpdateInfoParams, type RequestParams } from '@/utils/nativeModules/userApi'
import { log, setUserApiList, setUserApiStatus } from '@/core/userApi'
import settingState from '@/store/setting/state'
import BackgroundTimer from 'react-native-background-timer'
import { fetchData } from './request'
import { getUserApiList } from '@/utils/data'
import { confirmDialog, openUrl, tipDialog } from '@/utils/tools'
import { BUILTIN_USER_API_ID } from '@/config/builtinUserApi'
import { updateSetting } from '@/core/common'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'


export default async(she_zhi: LX.AppSetting) => {
  const yong_hu_jie_kou_qing_qiu_ying_she = new Map<string, { resolve: (value: ResponseParams['result']) => void, reject: (error: Error) => void, timeout: number }>()
  const jiao_ben_qing_qiu_ying_she = new Map<string, { request: Promise<any>, abort: () => void }>()

  const qu_xiao_qing_qiu = (qing_qiu_jian_ming_6: string, xiao_xi: string) => {
    const mu_biao_4 = jiao_ben_qing_qiu_ying_she.get(qing_qiu_jian_ming_6)
    if (!mu_biao_4) return
    jiao_ben_qing_qiu_ying_she.delete(qing_qiu_jian_ming_6)
    mu_biao_4.abort()
  }
  const fa_song_jiao_ben_qing_qiu = (qing_qiu_jian_ming_5: string, di_zhi: string, xuan_xiang: RequestParams['options']) => {
    let qing_qiu = fetchData(di_zhi, xuan_xiang)
    qing_qiu.request.then(xiang_ying_4 => {
      // console.log(response)
      sendAction('response', {
        error: null,
        requestKey: qing_qiu_jian_ming_5,
        response: xiang_ying_4,
      })
    }).catch(cuo_wu_4 => {
      sendAction('response', {
        error: cuo_wu_4.message,
        requestKey: qing_qiu_jian_ming_5,
        response: null,
      })
    }).finally(() => {
      jiao_ben_qing_qiu_ying_she.delete(qing_qiu_jian_ming_5)
    })
    jiao_ben_qing_qiu_ying_she.set(qing_qiu_jian_ming_5, qing_qiu)
  }
  const fa_song_yong_hu_jie_kou_qing_qiu = async(shu_ju: LX.UserApi.UserApiRequestParams) => {
    const chu_li_jie_kou_geng_xin = () => {
      const mu_biao_3 = yong_hu_jie_kou_qing_qiu_ying_she.get(shu_ju.requestKey)
      if (!mu_biao_3) return
      yong_hu_jie_kou_qing_qiu_ying_she.delete(shu_ju.requestKey)
      BackgroundTimer.clearTimeout(mu_biao_3.timeout)
      mu_biao_3.reject(new Error('request failed'))
    }
    const qing_qiu_cheng_nuo = new Promise<ResponseParams['result']>((resolve, reject) => {
      yong_hu_jie_kou_qing_qiu_ying_she.set(shu_ju.requestKey, {
        resolve,
        reject,
        timeout: BackgroundTimer.setTimeout(() => {
          const mu_biao_2 = yong_hu_jie_kou_qing_qiu_ying_she.get(shu_ju.requestKey)
          if (!mu_biao_2) return
          yong_hu_jie_kou_qing_qiu_ying_she.delete(shu_ju.requestKey)
          mu_biao_2.reject(new Error('request timeout'))
        }, 20_000),
      })
      sendAction('request', shu_ju)
    }).finally(() => {
      global.state_event.off('apiSourceUpdated', chu_li_jie_kou_geng_xin)
    })
    global.state_event.on('apiSourceUpdated', chu_li_jie_kou_geng_xin)
    return qing_qiu_cheng_nuo
  }
  const chu_li_yong_hu_jie_kou_xiang_ying = ({ status: zhuang_tai_2, result: jie_guo, requestKey: qing_qiu_jian_ming_4, errorMessage: cuo_wu_xiao_xi_2 }: ResponseParams) => {
    const mu_biao = yong_hu_jie_kou_qing_qiu_ying_she.get(qing_qiu_jian_ming_4)
    if (!mu_biao) return
    yong_hu_jie_kou_qing_qiu_ying_she.delete(qing_qiu_jian_ming_4)
    BackgroundTimer.clearTimeout(mu_biao.timeout)
    if (zhuang_tai_2) mu_biao.resolve(jie_guo)
    else mu_biao.reject(new Error(cuo_wu_xiao_xi_2 ?? 'failed'))
  }
  const chu_li_zhuang_tai_bian_geng = ({ status: zhuang_tai, errorMessage: cuo_wu_xiao_xi, info: xin_xi }: InitParams) => {
    // console.log(status, message, info)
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
                  return {
                    canceleFn() {
                      // userApiRequestCancel(requestKey)
                    },
                    promise: fa_song_yong_hu_jie_kou_qing_qiu({
                      requestKey: qing_qiu_jian_ming_3,
                      data: {
                        source: lai_yuan,
                        action: 'musicUrl',
                        info: {
                          type: lei_xing,
                          musicInfo: ge_qu_xin_xi_3,
                        },
                      },
                      // eslint-disable-next-line @typescript-eslint/promise-function-async
                    }).then(xiang_ying_3 => {
                      // console.log(res)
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
                  return {
                    canceleFn() {
                      // userApiRequestCancel(requestKey)
                    },
                    promise: fa_song_yong_hu_jie_kou_qing_qiu({
                      requestKey: qing_qiu_jian_ming_2,
                      data: {
                        source: lai_yuan,
                        action: 'lyric',
                        info: {
                          type: lei_xing_2,
                          musicInfo: ge_qu_xin_xi_2,
                        },
                      },
                      // eslint-disable-next-line @typescript-eslint/promise-function-async
                    }).then(xiang_ying_2 => {
                      // console.log(res)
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
                  return {
                    canceleFn() {
                      // userApiRequestCancel(requestKey)
                    },
                    promise: fa_song_yong_hu_jie_kou_qing_qiu({
                      requestKey: qing_qiu_jian_ming,
                      data: {
                        source: lai_yuan,
                        action: 'pic',
                        info: {
                          type: lei_xing_2,
                          musicInfo: ge_qu_xin_xi,
                        },
                      },
                      // eslint-disable-next-line @typescript-eslint/promise-function-async
                    }).then(xiang_ying => {
                      // console.log(res)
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
      }
    } else {
      if (cuo_wu_xiao_xi) {
        void tipDialog({
          message: `${global.i18n.t('user_api__init_failed_alert', { name: xin_xi.name })}\n${cuo_wu_xiao_xi}`,
          // selection: true,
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
        // selection: true,
        // showCancel: true,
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
        // selection: true,
        btnText: global.i18n.t('ok'),
      })
    }
  }

  onScriptAction((shi_jian) => {
    // console.log('script actuon: ', event)
    switch (shi_jian.action) {
      case 'init':
        if ((shi_jian as unknown as { errorMessage?: string }).errorMessage) shi_jian.data.errorMessage = (shi_jian as unknown as { errorMessage: string }).errorMessage
        chu_li_zhuang_tai_bian_geng(shi_jian.data)
        break
      case 'response':
        chu_li_yong_hu_jie_kou_xiang_ying(shi_jian.data)
        break
      case 'request':
        fa_song_jiao_ben_qing_qiu(shi_jian.data.requestKey, shi_jian.data.url, shi_jian.data.options)
        break
      case 'cancelRequest':
        qu_xiao_qing_qiu(shi_jian.data, 'request canceled')
        break
      case 'showUpdateAlert':
        xian_shi_geng_xin_jing_gao(shi_jian.data)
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
