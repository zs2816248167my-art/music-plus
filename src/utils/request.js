// import needle from 'needle'
// import progress from 'request-progress'
import BackgroundTimer from 'react-native-background-timer'
import { requestMsg } from './message'
import { bHh } from './musicSdk/options'
import { deflateRaw } from 'pako'

const mo_ren_qing_qiu_tou = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.100 Safari/537.36',
}
// var proxyUrl = "http://" + user + ":" + password + "@" + host + ":" + port;
// var proxiedRequest = request.defaults({'proxy': proxyUrl});


/**
 * 请求超时自动重试
 * @param {*} di_zhi_5
 * @param {*} xuan_xiang_6
 */
export const httpFetch = (di_zhi_5, xuan_xiang_6 = { method: 'get' }) => {
  const qing_qiu_dui_xiang_2 = la_qu_shu_ju(di_zhi_5, xuan_xiang_6)
  return {
    promise: qing_qiu_dui_xiang_2.request.catch(cuo_wu_3 => {
      console.log('出错', cuo_wu_3.message)
      switch (cuo_wu_3.message) {
        case 'socket hang up':
          return Promise.reject(new Error(requestMsg.unachievable))
        case 'Aborted':
          return Promise.reject(new Error(requestMsg.timeout))
        case 'Network request failed':
          return Promise.reject(new Error(requestMsg.notConnectNetwork))
        default:
          return Promise.reject(cuo_wu_3)
      }
    }),
    cancelHttp() {
      qing_qiu_dui_xiang_2.abort()
    },
  }
}

/**
 * http get 请求
 * @param {*} di_zhi_4 地址
 * @param {*} xuan_xiang_5 选项
 * @param {*} hui_diao 回调
 * @return {Number} index 用于取消请求
 */
export const httpGet = (di_zhi_4, xuan_xiang_5, hui_diao) => {
  if (typeof xuan_xiang_5 === 'function') {
    hui_diao = xuan_xiang_5
    xuan_xiang_5 = {}
  }
  const qing_qiu_dui_xiang = la_qu_shu_ju(di_zhi_4, { ...xuan_xiang_5, method: 'get' })
  qing_qiu_dui_xiang.request.then(xiang_ying_4 => {
    hui_diao(null, xiang_ying_4, xiang_ying_4.body)
  }).catch(cuo_wu_2 => {
    // debugRequest && console.log(JSON.stringify(err))
    hui_diao(cuo_wu_2, null, null)
  })

  return () => {
    qing_qiu_dui_xiang.abort()
  }
}

/*
const fetchWithTimeout = (resource, options) => {
  const { timeout = 8000 } = options

  const controller = new global.AbortController()
  const id = BackgroundTimer.setTimeout(() => controller.abort(), timeout)

  return {
    request: global.fetch(resource, {
      ...options,
      signal: controller.signal,
    }).then(response => {
      BackgroundTimer.clearTimeout(id)
      return response
    }),
    abort() {
      controller.abort()
    },
  }
} */


const chu_li_bian_liang_deflate_yuan_shi = shu_ju_2 => new Promise((resolve, reject) => {
  resolve(Buffer.from(deflateRaw(shu_ju_2)))
  // deflateRaw(data, (err, buf) => {
  //   if (err) return reject(err)
  //   resolve(buf)
  // })
})

const bian_liang_regx = /(?:\d\w)+/g

const chu_li_qing_qiu_shu_ju = async(di_zhi_3, {
  method: bian_liang_method = 'get',
  headers: qing_qiu_tou = {},
  format: ge_shi_hua = 'json',
  cache: huan_cun = 'no-store',
  ...xuan_xiang_4
}) => {
  // console.log(url, options)
  qing_qiu_tou = Object.assign({
    Accept: 'application/json',
  }, qing_qiu_tou)
  xuan_xiang_4.cache = huan_cun
  if (bian_liang_method.toLocaleLowerCase() === 'post' && !qing_qiu_tou['Content-Type']) {
    if (xuan_xiang_4.form) {
      qing_qiu_tou['Content-Type'] = 'application/x-www-form-urlencoded'
      const bian_liang_form_zheng_wen_2 = []
      for (let [jian_ming_2, shu_zhi_4] of Object.entries(xuan_xiang_4.form)) {
        let bian_liang_encoded_jian_ming_2 = encodeURIComponent(jian_ming_2)
        let bian_liang_encoded_shu_zhi_2 = encodeURIComponent(shu_zhi_4)
        bian_liang_form_zheng_wen_2.push(`${bian_liang_encoded_jian_ming_2}=${bian_liang_encoded_shu_zhi_2}`)
      }
      xuan_xiang_4.body = bian_liang_form_zheng_wen_2.join('&')
      delete xuan_xiang_4.form
    } else if (xuan_xiang_4.formData) {
      qing_qiu_tou['Content-Type'] = 'multipart/form-data'
      const bian_liang_form_zheng_wen = []
      for (let [jian_ming, shu_zhi_3] of Object.entries(xuan_xiang_4.form)) {
        let bian_liang_encoded_jian_ming = encodeURIComponent(jian_ming)
        let bian_liang_encoded_shu_zhi = encodeURIComponent(shu_zhi_3)
        bian_liang_form_zheng_wen.push(`${bian_liang_encoded_jian_ming}=${bian_liang_encoded_shu_zhi}`)
      }
      xuan_xiang_4.body = xuan_xiang_4.formData
      delete xuan_xiang_4.formData
    } else {
      qing_qiu_tou['Content-Type'] = 'application/json'
    }
  }
  if (qing_qiu_tou['Content-Type'] === 'application/json' && xuan_xiang_4.body) {
    xuan_xiang_4.body = JSON.stringify(xuan_xiang_4.body)
  }
  if (qing_qiu_tou[bHh]) {
    let wen_ben_2 = Buffer.from(bHh, 'hex').toString()
    wen_ben_2 = wen_ben_2.replace(wen_ben_2.substr(-1), '')
    wen_ben_2 = Buffer.from(wen_ben_2, 'base64').toString()
    const shu_zhi = process.versions.app.split('-')[0].split('.').map(shu_liang => shu_liang.length < 3 ? shu_liang.padStart(3, '0') : shu_liang).join('')
    const shu_zhi_2 = process.versions.app.split('-')[1] || ''
    qing_qiu_tou[wen_ben_2] = !wen_ben_2 || `${(await chu_li_bian_liang_deflate_yuan_shi(Buffer.from(JSON.stringify(`${di_zhi_3}${shu_zhi}`.match(bian_liang_regx), null, 1).concat(shu_zhi)).toString('base64'))).toString('hex')}&${parseInt(shu_zhi)}${shu_zhi_2}`
    delete qing_qiu_tou[bHh]
  }

  return {
    ...xuan_xiang_4,
    method: bian_liang_method,
    headers: Object.assign({}, mo_ren_qing_qiu_tou, qing_qiu_tou),
  }
}

// https://stackoverflow.com/a/64945178
const bian_liang_blob_mu_biao_huan_chong = (bian_liang_blob) => {
  return new Promise((resolve, reject) => {
    const bian_liang_reader = new global.FileReader()
    bian_liang_reader.onerror = reject
    bian_liang_reader.onload = () => {
      const shu_ju = bian_liang_reader.result.slice(bian_liang_reader.result.indexOf('base64,') + 7)
      resolve(Buffer.from(shu_ju, 'base64'))
    }
    bian_liang_reader.readAsDataURL(bian_liang_blob)
  })
}

const la_qu_shu_ju = (di_zhi_2, { timeout: chao_shi = 15000, ...xuan_xiang_3 }) => {
  console.log('---start---', di_zhi_2)

  const bian_liang_controller = new global.AbortController()
  let biao_shi = BackgroundTimer.setTimeout(() => {
    biao_shi = null
    bian_liang_controller.abort()
  }, chao_shi)

  return {
    request: chu_li_qing_qiu_shu_ju(di_zhi_2, xuan_xiang_3).then(xuan_xiang_2 => {
      return global.fetch(di_zhi_2, {
        ...xuan_xiang_2,
        signal: bian_liang_controller.signal,
      }).then(xiang_ying_3 => (xuan_xiang_2.binary ? xiang_ying_3.blob() : xiang_ying_3.text()).then(wen_ben => {
        // console.log(options, headers, text)
        return {
          headers: xiang_ying_3.headers.map,
          body: wen_ben,
          statusCode: xiang_ying_3.status,
          statusMessage: xiang_ying_3.statusText,
          url: xiang_ying_3.url,
          ok: xiang_ying_3.ok,
        }
      })).then(xiang_ying_2 => {
        if (xuan_xiang_2.binary) {
          return bian_liang_blob_mu_biao_huan_chong(xiang_ying_2.body).then(huan_chong => {
            xiang_ying_2.body = huan_chong
            return xiang_ying_2
          })
        } else {
          try {
            xiang_ying_2.body = JSON.parse(xiang_ying_2.body)
          } catch {}
          return xiang_ying_2
        }
      }).catch(cuo_wu => {
        // console.log(err, err.code, err.message)
        return Promise.reject(cuo_wu)
      }).finally(() => {
        if (biao_shi == null) return
        BackgroundTimer.clearTimeout(biao_shi)
      })
    }),
    abort() {
      bian_liang_controller.abort()
    },
  }
}

export const checkUrl = async(di_zhi, xuan_xiang = {}) => {
  return la_qu_shu_ju(di_zhi, { method: 'head', ...xuan_xiang }).request.then(xiang_ying => {
    if (xiang_ying.statusCode === 200) {
      return Promise.resolve()
    } else {
      throw new Error(xiang_ying.statusCode)
    }
  })
}
