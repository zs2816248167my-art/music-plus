// import needle from 'needle'
// import progress from 'request-progress'
import BackgroundTimer from 'react-native-background-timer'

const mo_ren_qing_qiu_tou = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.100 Safari/537.36',
}
// var proxyUrl = "http://" + user + ":" + password + "@" + host + ":" + port;
// var proxiedRequest = request.defaults({'proxy': proxyUrl});

const chu_li_qing_qiu_shu_ju = async({
  method: bian_liang_method = 'get',
  headers: qing_qiu_tou = {},
  format: ge_shi_hua = 'json',
  credentials: bian_liang_credentials = 'omit',
  cache: huan_cun = 'default',
  ...xuan_xiang_3
}) => {
  // console.log(url, options)
  qing_qiu_tou = Object.assign({
    Accept: 'application/json',
  }, qing_qiu_tou)
  const nei_rong_lei_xing_jian_ming = Object.keys(qing_qiu_tou).find(jian_ming_3 => jian_ming_3.toLowerCase() === 'content-type')
  if (bian_liang_method.toLocaleLowerCase() === 'post' && nei_rong_lei_xing_jian_ming == null) {
    if (xuan_xiang_3.form) {
      qing_qiu_tou['Content-Type'] = 'application/x-www-form-urlencoded'
      const bian_liang_form_zheng_wen = []
      for (let [jian_ming_2, shu_zhi_2] of Object.entries(xuan_xiang_3.form)) {
        let bian_liang_encoded_jian_ming = encodeURIComponent(jian_ming_2)
        let bian_liang_encoded_shu_zhi = encodeURIComponent(shu_zhi_2)
        bian_liang_form_zheng_wen.push(`${bian_liang_encoded_jian_ming}=${bian_liang_encoded_shu_zhi}`)
      }
      xuan_xiang_3.body = bian_liang_form_zheng_wen.join('&')
      delete xuan_xiang_3.form
    } else if (xuan_xiang_3.formData) {
      qing_qiu_tou['Content-Type'] = 'multipart/form-data'
      xuan_xiang_3.body = xuan_xiang_3.formData
      delete xuan_xiang_3.formData
    } else {
      qing_qiu_tou['Content-Type'] = 'application/json'
    }
  }
  const bian_liang_normalized_nei_rong_lei_xing = String(nei_rong_lei_xing_jian_ming == null ? qing_qiu_tou['Content-Type'] ?? '' : qing_qiu_tou[nei_rong_lei_xing_jian_ming]).toLowerCase()
  if (bian_liang_normalized_nei_rong_lei_xing.split(';', 1)[0].trim() === 'application/json' && xuan_xiang_3.body != null && typeof xuan_xiang_3.body !== 'string') {
    xuan_xiang_3.body = JSON.stringify(xuan_xiang_3.body)
  }

  return {
    ...xuan_xiang_3,
    method: bian_liang_method,
    credentials: bian_liang_credentials,
    cache: huan_cun,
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

export const fetchData = (di_zhi, { timeout: chao_shi = 13_000, ...xuan_xiang_2 }) => {
  // console.log('---start---', url)

  const bian_liang_controller = new global.AbortController()
  let biao_shi = BackgroundTimer.setTimeout(() => {
    biao_shi = null
    bian_liang_controller.abort()
  }, chao_shi)

  return {
    request: chu_li_qing_qiu_shu_ju(xuan_xiang_2).then(xuan_xiang => {
      const la_qu_xuan_xiang = {
        ...xuan_xiang,
        ...(xuan_xiang.follow_max === 0 ? { redirect: 'manual' } : {}),
        signal: bian_liang_controller.signal,
      }
      delete la_qu_xuan_xiang.follow_max
      return global.fetch(di_zhi, {
        ...la_qu_xuan_xiang,
      }).then(xiang_ying_2 => (xuan_xiang.binary ? xiang_ying_2.blob() : xiang_ying_2.text()).then(wen_ben => {
        /** @type {Record<string, string>} */
        let xiang_ying_qing_qiu_tou = {}
        if (xiang_ying_2.headers?.map && typeof xiang_ying_2.headers.map === 'object') {
          xiang_ying_qing_qiu_tou = xiang_ying_2.headers.map
        } else if (xiang_ying_2.headers && typeof xiang_ying_2.headers.forEach === 'function') {
          xiang_ying_2.headers.forEach((shu_zhi, jian_ming) => { xiang_ying_qing_qiu_tou[jian_ming] = shu_zhi })
        } else if (xiang_ying_2.headers) {
          try { xiang_ying_qing_qiu_tou = Object.fromEntries(xiang_ying_2.headers) } catch {}
        }
        // console.log(options, headers, text)
        return {
          headers: xiang_ying_qing_qiu_tou,
          body: wen_ben,
          statusCode: xiang_ying_2.status,
          statusMessage: xiang_ying_2.statusText,
          url: xiang_ying_2.url,
          ok: xiang_ying_2.ok,
        }
      })).then(xiang_ying => {
        if (xuan_xiang.binary) {
          return bian_liang_blob_mu_biao_huan_chong(xiang_ying.body).then(huan_chong => {
            xiang_ying.body = huan_chong
            return xiang_ying
          })
        } else {
          try {
            xiang_ying.body = JSON.parse(xiang_ying.body)
          } catch {}
          return xiang_ying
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
