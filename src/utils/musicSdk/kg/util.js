import pako from 'pako'
import { Buffer } from 'buffer'
import { toMD5 } from '../utils'
import { httpFetch } from '../../request'

// https://github.com/lyswhut/lx-music-desktop/issues/296#issuecomment-683285784
const bian_liang_enc_jian_ming = Buffer.from([0x40, 0x47, 0x61, 0x77, 0x5e, 0x32, 0x74, 0x47, 0x51, 0x36, 0x31, 0x2d, 0xce, 0xd2, 0x6e, 0x69], 'binary')
export const decodeLyric = zi_fu_chuan => new Promise((resolve, reject) => {
  if (!zi_fu_chuan.length) return
  const buf_str = Buffer.from(zi_fu_chuan, 'base64').slice(4)
  for (let suo_yin = 0, chang_du = buf_str.length; suo_yin < chang_du; suo_yin++) {
    buf_str[suo_yin] = buf_str[suo_yin] ^ bian_liang_enc_jian_ming[suo_yin % 16]
  }
  const jie_guo_2 = pako.inflate(buf_str, { to: 'string' })
  resolve(jie_guo_2)
  // (err, result) => {
  //   if (err) return reject(err)
  //   resolve(result.toString())
  // }
})

// s.content[0].lyricContent.forEach(([str]) => {
//   console.log(str)
// })

/**
 * 签名
 * @param {*} can_shu
 * @param {*} apiver
 */
export const signatureParams = (can_shu, ping_tai = 'android', zheng_wen = '') => {
  let bian_liang_keyparam = 'OIlwieks28dk2k092lksi2UIkp'
  if (ping_tai === 'web') bian_liang_keyparam = 'NVPh5oo715z5DIWAeQlhMDsWXXQV4hwt'
  let can_shu_lie_biao = can_shu.split('&')
  can_shu_lie_biao.sort()
  let sign_params = `${bian_liang_keyparam}${can_shu_lie_biao.join('')}${zheng_wen}${bian_liang_keyparam}`
  return toMD5(sign_params)
}

/**
 * 创建一个适用于KG的Http请求
 * @param {*} di_zhi
 * @param {*} xuan_xiang
 * @param {*} chong_shi_shu_zi
 */
export const createHttpFetch = async(di_zhi, xuan_xiang, chong_shi_shu_zi = 0) => {
  if (chong_shi_shu_zi > 2) throw new Error('try max num')
  let jie_guo
  xuan_xiang.cache = 'default'
  try {
    jie_guo = await httpFetch(di_zhi, xuan_xiang).promise
  } catch (cuo_wu) {
    console.log(cuo_wu)
    return createHttpFetch(di_zhi, xuan_xiang, ++chong_shi_shu_zi)
  }
  // console.log(result.statusCode, result.body)
  if (jie_guo.statusCode !== 200 ||
    (
      jie_guo.body.error_code ??
      jie_guo.body.errcode ??
      jie_guo.body.err_code) != 0
  ) return createHttpFetch(di_zhi, xuan_xiang, ++chong_shi_shu_zi)
  if (jie_guo.body.data) return jie_guo.body.data
  if (Array.isArray(jie_guo.body.info)) return jie_guo.body
  return jie_guo.body.info
}
