import { httpFetch } from '../../../request'
import { eapiAsync, linuxapiAsync, weapiAsync } from './crypto'

const yi_bu_jia_mi_qing_qiu = (di_zhi, xuan_xiang, jia_mi_han_shu) => {
  let yi_qu_xiao = false
  let dang_qian_qing_qiu = null
  const promise = Promise.resolve().then(() => {
    if (yi_qu_xiao) return Promise.reject(new Error('Aborted'))
    return jia_mi_han_shu()
  }).then(form => {
    if (yi_qu_xiao) return Promise.reject(new Error('Aborted'))
    dang_qian_qing_qiu = httpFetch(di_zhi, {
      ...xuan_xiang,
      form,
    })
    return dang_qian_qing_qiu.promise
  })
  return {
    promise,
    cancelHttp() {
      yi_qu_xiao = true
      dang_qian_qing_qiu?.cancelHttp()
    },
  }
}

export const weapiFetch = (di_zhi, xuan_xiang, zai_he) => yi_bu_jia_mi_qing_qiu(
  di_zhi,
  { method: 'post', ...xuan_xiang },
  () => weapiAsync(zai_he),
)

export const linuxapiFetch = (di_zhi, xuan_xiang, zai_he) => yi_bu_jia_mi_qing_qiu(
  di_zhi,
  { method: 'post', ...xuan_xiang },
  () => linuxapiAsync(zai_he),
)

export const eapiRequest = (di_zhi, shu_ju) => yi_bu_jia_mi_qing_qiu(
  'http://interface.music.163.com/eapi/batch',
  {
    method: 'post',
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
      origin: 'https://music.163.com',
    },
  },
  () => eapiAsync(di_zhi, shu_ju),
)
