// https://github.com/Binaryify/NeteaseCloudMusicApi/blob/master/util/crypto.js
import { btoa } from 'react-native-quick-base64'
import { aesEncrypt, aesEncryptSync, aesDecryptSync, rsaEncrypt, rsaEncryptSync, AES_MODE, RSA_PADDING } from '@/utils/nativeModules/crypto'
import { toMD5 } from '../../utils'
const bian_liang_iv_3 = btoa('0102030405060708')
const bian_liang_preset_jian_ming = btoa('0CoJUm6Qyw8W8jud')
const bian_liang_linuxapi_jian_ming = btoa('rFgB&h#%2?^eDg:Q')
const sui_ji_zi_fu_biao = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const bian_liang_public_jian_ming = '-----BEGIN PUBLIC KEY-----\nMIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDgtQn2JZ34ZC28NWYpAUd98iZ37BUrX/aKzmFbt7clFSs6sXqHauqKWqdtLkF2KexO40H1YTX8z2lSgBBOAxLsvaklV8k4cBFK9snQXE9/DDaFt6Rr7iVZMldczhC0JNgTz+SHXT6CBHuX3e9SdB1Ua44oncaTWz7OBGLbCiK45wIDAQAB\n-----END PUBLIC KEY-----'
const bian_liang_eapi_jian_ming = btoa('e82ckenh8dichen8')

// 严格生成 16 字节随机 ASCII 密钥，避免 Math.random 小数位不足导致 Android AES 抛出 InvalidKeyException
export const generateAesKey16 = () => {
  let jie_guo = ''
  for (let suo_yin = 0; suo_yin < 16; suo_yin++) {
    jie_guo += sui_ji_zi_fu_biao.charAt(Math.floor(Math.random() * sui_ji_zi_fu_biao.length))
  }
  return jie_guo
}

const dui_cheng_jia_mi_jia_mi = (yi_64_2, mo_shi_2, jian_ming_3, bian_liang_iv_2) => {
  return aesEncryptSync(yi_64_2, jian_ming_3, bian_liang_iv_2, mo_shi_2)
}

const dui_cheng_jia_mi_yi_bu = (yi_64_2, mo_shi_2, jian_ming_3, bian_liang_iv_2) => {
  return aesEncrypt(yi_64_2, jian_ming_3, bian_liang_iv_2, mo_shi_2)
}

const dui_cheng_jia_mi_jie_mi = (yi_64, mo_shi, jian_ming_2, bian_liang_iv) => {
  return aesDecryptSync(yi_64, jian_ming_2, bian_liang_iv, mo_shi)
}

const fei_dui_cheng_jia_mi = (huan_chong, jian_ming) => {
  huan_chong = Buffer.concat([Buffer.alloc(128 - huan_chong.length), huan_chong])
  return Buffer.from(rsaEncryptSync(huan_chong.toString('base64'), jian_ming, RSA_PADDING.NoPadding), 'base64')
}

const fei_dui_cheng_jia_mi_yi_bu = async(huan_chong, jian_ming) => {
  huan_chong = Buffer.concat([Buffer.alloc(128 - huan_chong.length), huan_chong])
  const mi_wen_yi_64 = await rsaEncrypt(huan_chong.toString('base64'), jian_ming, RSA_PADDING.NoPadding)
  return Buffer.from(mi_wen_yi_64, 'base64')
}

export const weapi = bian_liang_object_3 => {
  const wen_ben_3 = JSON.stringify(bian_liang_object_3)
  const mi_yao_jian_ming = generateAesKey16()
  return {
    params: dui_cheng_jia_mi_jia_mi(btoa(dui_cheng_jia_mi_jia_mi(Buffer.from(wen_ben_3).toString('base64'), AES_MODE.CBC_128_PKCS7Padding, bian_liang_preset_jian_ming, bian_liang_iv_3)), AES_MODE.CBC_128_PKCS7Padding, btoa(mi_yao_jian_ming), bian_liang_iv_3),
    encSecKey: fei_dui_cheng_jia_mi(Buffer.from(mi_yao_jian_ming).reverse(), bian_liang_public_jian_ming).toString('hex'),
  }
}

// 异步非阻塞 weapi 加密，避免在 Android RN JS 线程同步阻塞跨桥加密
export const weapiAsync = async bian_liang_object_3 => {
  const wen_ben_3 = JSON.stringify(bian_liang_object_3)
  const mi_yao_jian_ming = generateAesKey16()
  const [di_yi_ceng_mi_wen, jia_mi_mi_yao] = await Promise.all([
    dui_cheng_jia_mi_yi_bu(Buffer.from(wen_ben_3).toString('base64'), AES_MODE.CBC_128_PKCS7Padding, bian_liang_preset_jian_ming, bian_liang_iv_3),
    fei_dui_cheng_jia_mi_yi_bu(Buffer.from(mi_yao_jian_ming).reverse(), bian_liang_public_jian_ming),
  ])
  const params = await dui_cheng_jia_mi_yi_bu(btoa(di_yi_ceng_mi_wen), AES_MODE.CBC_128_PKCS7Padding, btoa(mi_yao_jian_ming), bian_liang_iv_3)
  return {
    params,
    encSecKey: jia_mi_mi_yao.toString('hex'),
  }
}

export const linuxapi = bian_liang_object_2 => {
  const wen_ben_2 = JSON.stringify(bian_liang_object_2)
  return {
    eparams: Buffer.from(dui_cheng_jia_mi_jia_mi(Buffer.from(wen_ben_2).toString('base64'), AES_MODE.ECB_128_NoPadding, bian_liang_linuxapi_jian_ming, ''), 'base64').toString('hex').toUpperCase(),
  }
}

export const linuxapiAsync = async bian_liang_object_2 => {
  const wen_ben_2 = JSON.stringify(bian_liang_object_2)
  const mi_wen = await dui_cheng_jia_mi_yi_bu(Buffer.from(wen_ben_2).toString('base64'), AES_MODE.ECB_128_NoPadding, bian_liang_linuxapi_jian_ming, '')
  return {
    eparams: Buffer.from(mi_wen, 'base64').toString('hex').toUpperCase(),
  }
}

export const eapi = (di_zhi, bian_liang_object) => {
  const wen_ben = typeof bian_liang_object === 'object' ? JSON.stringify(bian_liang_object) : bian_liang_object
  const xiao_xi = `nobody${di_zhi}use${wen_ben}md5forencrypt`
  const bian_liang_digest = toMD5(xiao_xi)
  const shu_ju = `${di_zhi}-36cd479b6b5-${wen_ben}-36cd479b6b5-${bian_liang_digest}`
  return {
    params: Buffer.from(dui_cheng_jia_mi_jia_mi(Buffer.from(shu_ju).toString('base64'), AES_MODE.ECB_128_NoPadding, bian_liang_eapi_jian_ming, ''), 'base64').toString('hex').toUpperCase(),
  }
}

export const eapiAsync = async(di_zhi, bian_liang_object) => {
  const wen_ben = typeof bian_liang_object === 'object' ? JSON.stringify(bian_liang_object) : bian_liang_object
  const xiao_xi = `nobody${di_zhi}use${wen_ben}md5forencrypt`
  const bian_liang_digest = toMD5(xiao_xi)
  const shu_ju = `${di_zhi}-36cd479b6b5-${wen_ben}-36cd479b6b5-${bian_liang_digest}`
  const mi_wen = await dui_cheng_jia_mi_yi_bu(Buffer.from(shu_ju).toString('base64'), AES_MODE.ECB_128_NoPadding, bian_liang_eapi_jian_ming, '')
  return {
    params: Buffer.from(mi_wen, 'base64').toString('hex').toUpperCase(),
  }
}

export const eapiDecrypt = jia_mi_qi_huan_chong => {
  return dui_cheng_jia_mi_jie_mi(jia_mi_qi_huan_chong, AES_MODE.ECB_128_NoPadding, bian_liang_eapi_jian_ming, '').toString()
}
