import { deflateRawSync } from 'node:zlib'

const mo_ren_qing_qiu_tou: Record<string, string> = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.100 Safari/537.36',
}

const qian_ming_biao_ji_jian = '624868746c'
const qian_ming_pi_pei_zheng_ze = /(?:\d\w)+/g

interface http_qing_qiu_xuan_xiang {
  method?: string
  headers?: Record<string, string>
  body?: any
  form?: Record<string, any>
  formData?: any
  binary?: boolean
  timeout?: number
  format?: string
  cache?: string
}

interface http_xiang_ying_jie_guo {
  headers: Record<string, string>
  body: any
  statusCode: number
  statusMessage: string
  url: string
  ok: boolean
}

type http_hui_diao_han_shu = (
  cuo_wu: Error | null,
  xiang_ying: http_xiang_ying_jie_guo | null,
  xiang_ying_ti: any,
) => void

// 构建底层 fetch 所需的请求方法、请求头与请求体
const gou_jian_qing_qiu_can_shu = async (
  qing_qiu_di_zhi: string,
  qing_qiu_xuan_xiang: http_qing_qiu_xuan_xiang = {},
): Promise<{ method: string; headers: Record<string, string>; body: any }> => {
  const qing_qiu_fang_fa = (qing_qiu_xuan_xiang.method || 'GET').toUpperCase()
  const qing_qiu_tou: Record<string, string> = {
    Accept: 'application/json',
    ...mo_ren_qing_qiu_tou,
    ...(qing_qiu_xuan_xiang.headers || {}),
  }

  let qing_qiu_ti: any = qing_qiu_xuan_xiang.body
  const yi_you_nei_rong_lei_xing = Object.keys(qing_qiu_tou).some(
    tou_jian => tou_jian.toLowerCase() === 'content-type',
  )

  if (qing_qiu_fang_fa === 'POST' && !yi_you_nei_rong_lei_xing) {
    if (qing_qiu_xuan_xiang.form) {
      qing_qiu_tou['Content-Type'] = 'application/x-www-form-urlencoded'
      const biao_dan_can_shu = new URLSearchParams()
      for (const [biao_dan_jian, biao_dan_zhi] of Object.entries(qing_qiu_xuan_xiang.form)) {
        biao_dan_can_shu.append(biao_dan_jian, String(biao_dan_zhi ?? ''))
      }
      qing_qiu_ti = biao_dan_can_shu.toString()
    } else if (qing_qiu_xuan_xiang.formData) {
      qing_qiu_ti = qing_qiu_xuan_xiang.formData
    } else if (
      qing_qiu_ti !== undefined &&
      typeof qing_qiu_ti !== 'string' &&
      !Buffer.isBuffer(qing_qiu_ti) &&
      !(qing_qiu_ti instanceof Uint8Array)
    ) {
      qing_qiu_tou['Content-Type'] = 'application/json'
    }
  }

  const nei_rong_lei_xing_jian = Object.keys(qing_qiu_tou).find(
    tou_jian => tou_jian.toLowerCase() === 'content-type',
  )
  if (
    nei_rong_lei_xing_jian &&
    qing_qiu_tou[nei_rong_lei_xing_jian].toLowerCase().includes('application/json') &&
    qing_qiu_ti !== undefined &&
    typeof qing_qiu_ti !== 'string'
  ) {
    qing_qiu_ti = JSON.stringify(qing_qiu_ti)
  }

  if (qing_qiu_tou[qian_ming_biao_ji_jian]) {
    let jie_ma_tou_ming = Buffer.from(qian_ming_biao_ji_jian, 'hex').toString()
    jie_ma_tou_ming = jie_ma_tou_ming.replace(jie_ma_tou_ming.slice(-1), '')
    jie_ma_tou_ming = Buffer.from(jie_ma_tou_ming, 'base64').toString()
    const qian_ming_ban_ben = '200000'
    if (jie_ma_tou_ming) {
      const pi_pei_pian_duan = `${qing_qiu_di_zhi}${qian_ming_ban_ben}`.match(qian_ming_pi_pei_zheng_ze)
      const ya_suo_shu_ju = deflateRawSync(
        Buffer.from(JSON.stringify(pi_pei_pian_duan, null, 1).concat(qian_ming_ban_ben)).toString('base64'),
      ).toString('hex')
      qing_qiu_tou[jie_ma_tou_ming] = `${ya_suo_shu_ju}&${parseInt(qian_ming_ban_ben, 10)}`
    }
    delete qing_qiu_tou[qian_ming_biao_ji_jian]
  }

  return { method: qing_qiu_fang_fa, headers: qing_qiu_tou, body: qing_qiu_ti }
}

// 发起带超时控制与自动解码的 HTTP 请求
const zhi_xing_qing_qiu = (qing_qiu_di_zhi: string, qing_qiu_xuan_xiang: http_qing_qiu_xuan_xiang = {}) => {
  const chao_shi_hao_miao = qing_qiu_xuan_xiang.timeout ?? 15000
  const zhong_duan_kong_zhi_qi = new AbortController()
  const chao_shi_ding_shi_qi = setTimeout(() => zhong_duan_kong_zhi_qi.abort(), chao_shi_hao_miao)

  const qing_qiu_cheng_nuo = gou_jian_qing_qiu_can_shu(qing_qiu_di_zhi, qing_qiu_xuan_xiang)
    .then(async (gou_jian_jie_guo): Promise<http_xiang_ying_jie_guo> => {
      const yuan_shi_xiang_ying = await fetch(qing_qiu_di_zhi, {
        method: gou_jian_jie_guo.method,
        headers: gou_jian_jie_guo.headers,
        body: gou_jian_jie_guo.method === 'GET' || gou_jian_jie_guo.method === 'HEAD' ? undefined : gou_jian_jie_guo.body,
        signal: zhong_duan_kong_zhi_qi.signal,
        redirect: 'follow',
      })

      const xiang_ying_tou_ying_she: Record<string, string> = {}
      yuan_shi_xiang_ying.headers.forEach((tou_zhi: string, tou_jian: string) => {
        xiang_ying_tou_ying_she[tou_jian.toLowerCase()] = tou_zhi
      })

      let jie_xi_hou_xiang_ying_ti: any
      if (qing_qiu_xuan_xiang.binary) {
        jie_xi_hou_xiang_ying_ti = Buffer.from(await yuan_shi_xiang_ying.arrayBuffer())
      } else {
        const xiang_ying_wen_ben = await yuan_shi_xiang_ying.text()
        try {
          jie_xi_hou_xiang_ying_ti = JSON.parse(xiang_ying_wen_ben)
        } catch {
          jie_xi_hou_xiang_ying_ti = xiang_ying_wen_ben
        }
      }

      return {
        headers: xiang_ying_tou_ying_she,
        body: jie_xi_hou_xiang_ying_ti,
        statusCode: yuan_shi_xiang_ying.status,
        statusMessage: yuan_shi_xiang_ying.statusText,
        url: yuan_shi_xiang_ying.url,
        ok: yuan_shi_xiang_ying.ok,
      }
    })
    .finally(() => clearTimeout(chao_shi_ding_shi_qi))

  return {
    qing_qiu_cheng_nuo,
    zhong_duan_qing_qiu() {
      clearTimeout(chao_shi_ding_shi_qi)
      zhong_duan_kong_zhi_qi.abort()
    },
  }
}

export const httpFetch = (qing_qiu_di_zhi: string, qing_qiu_xuan_xiang: http_qing_qiu_xuan_xiang = { method: 'get' }) => {
  const qing_qiu_ju_bing = zhi_xing_qing_qiu(qing_qiu_di_zhi, qing_qiu_xuan_xiang)
  return {
    promise: qing_qiu_ju_bing.qing_qiu_cheng_nuo.catch((cuo_wu: unknown) => {
      if ((cuo_wu as { name?: string } | null)?.name === 'AbortError') {
        return Promise.reject(new Error('请求超时'))
      }
      return Promise.reject(cuo_wu)
    }),
    cancelHttp() {
      qing_qiu_ju_bing.zhong_duan_qing_qiu()
    },
  }
}

export const httpGet = (
  qing_qiu_di_zhi: string,
  qing_qiu_xuan_xiang_huo_hui_diao: http_qing_qiu_xuan_xiang | http_hui_diao_han_shu,
  hui_diao_han_shu?: http_hui_diao_han_shu,
) => {
  const zui_zhong_hui_diao =
    typeof qing_qiu_xuan_xiang_huo_hui_diao === 'function' ? qing_qiu_xuan_xiang_huo_hui_diao : hui_diao_han_shu
  const zui_zhong_xuan_xiang: http_qing_qiu_xuan_xiang =
    typeof qing_qiu_xuan_xiang_huo_hui_diao === 'function' ? {} : (qing_qiu_xuan_xiang_huo_hui_diao ?? {})
  const qing_qiu_ju_bing = zhi_xing_qing_qiu(qing_qiu_di_zhi, { ...zui_zhong_xuan_xiang, method: 'get' })
  qing_qiu_ju_bing.qing_qiu_cheng_nuo
    .then(xiang_ying_jie_guo => zui_zhong_hui_diao?.(null, xiang_ying_jie_guo, xiang_ying_jie_guo.body))
    .catch((cuo_wu: unknown) =>
      zui_zhong_hui_diao?.(cuo_wu instanceof Error ? cuo_wu : new Error(String(cuo_wu)), null, null),
    )
  return () => qing_qiu_ju_bing.zhong_duan_qing_qiu()
}

export const checkUrl = async (qing_qiu_di_zhi: string, qing_qiu_xuan_xiang: http_qing_qiu_xuan_xiang = {}) => {
  const xiang_ying_jie_guo = await zhi_xing_qing_qiu(qing_qiu_di_zhi, { method: 'head', ...qing_qiu_xuan_xiang })
    .qing_qiu_cheng_nuo
  if (xiang_ying_jie_guo.statusCode !== 200) throw new Error(String(xiang_ying_jie_guo.statusCode))
}
