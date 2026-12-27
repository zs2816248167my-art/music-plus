import { createCipheriv, createDecipheriv, createHash, publicEncrypt, constants } from 'node:crypto'

export enum RSA_PADDING {
  OAEPWithSHA1AndMGF1Padding = 'RSA/ECB/OAEPWithSHA1AndMGF1Padding',
  NoPadding = 'RSA/ECB/NoPadding',
}

export enum AES_MODE {
  CBC_128_PKCS7Padding = 'AES/CBC/PKCS7Padding',
  ECB_128_NoPadding = 'AES',
}

// 规范化 RSA 公钥为标准 PEM 格式
const gui_fan_hua_gong_yao_pem = (yuan_shi_gong_yao: string): string => {
  const qu_kong_gong_yao = yuan_shi_gong_yao.trim()
  if (qu_kong_gong_yao.includes('BEGIN PUBLIC KEY')) return qu_kong_gong_yao
  const chun_jing_nei_rong = qu_kong_gong_yao.replace(/\s+/g, '')
  const fen_hang_nei_rong = chun_jing_nei_rong.match(/.{1,64}/g)?.join('\n') ?? chun_jing_nei_rong
  return `-----BEGIN PUBLIC KEY-----\n${fen_hang_nei_rong}\n-----END PUBLIC KEY-----`
}

// 将 Base64 字符串解码并对齐为 16 字节固定块
const gui_fan_hua_shi_liu_zi_jie_kuai = (bian_ma_shu_ju: string): Buffer => {
  const yuan_shi_zi_jie = Buffer.from(bian_ma_shu_ju, 'base64')
  if (yuan_shi_zi_jie.length === 16) return yuan_shi_zi_jie
  const mu_biao_huan_chong = Buffer.alloc(16)
  yuan_shi_zi_jie.copy(mu_biao_huan_chong, 0, 0, Math.min(yuan_shi_zi_jie.length, 16))
  return mu_biao_huan_chong
}

export const hashSHA1 = async (yuan_shi_wen_ben: string): Promise<string> =>
  createHash('sha1').update(String(yuan_shi_wen_ben), 'utf8').digest('hex')

export const hashSHA256 = async (yuan_shi_wen_ben: string): Promise<string> =>
  createHash('sha256').update(String(yuan_shi_wen_ben), 'utf8').digest('hex')

export const aesEncryptSync = (
  shu_ju_base64: string,
  mi_yao_base64: string,
  chu_shi_xiang_liang_base64: string,
  jia_mi_mo_shi: string,
): string => {
  const ming_wen_huan_chong = Buffer.from(shu_ju_base64, 'base64')
  const mi_yao_huan_chong = gui_fan_hua_shi_liu_zi_jie_kuai(mi_yao_base64)
  if (!chu_shi_xiang_liang_base64 || jia_mi_mo_shi === AES_MODE.ECB_128_NoPadding || jia_mi_mo_shi === 'AES/ECB/NoPadding') {
    const jia_mi_qi = createCipheriv('aes-128-ecb', mi_yao_huan_chong, null)
    if (jia_mi_mo_shi === 'AES/ECB/NoPadding') jia_mi_qi.setAutoPadding(false)
    return Buffer.concat([jia_mi_qi.update(ming_wen_huan_chong), jia_mi_qi.final()]).toString('base64')
  }
  const chu_shi_xiang_liang_huan_chong = gui_fan_hua_shi_liu_zi_jie_kuai(chu_shi_xiang_liang_base64)
  const jia_mi_qi = createCipheriv('aes-128-cbc', mi_yao_huan_chong, chu_shi_xiang_liang_huan_chong)
  return Buffer.concat([jia_mi_qi.update(ming_wen_huan_chong), jia_mi_qi.final()]).toString('base64')
}

export const aesDecryptSync = (
  shu_ju_base64: string,
  mi_yao_base64: string,
  chu_shi_xiang_liang_base64: string,
  jia_mi_mo_shi: string,
): string => {
  const mi_wen_huan_chong = Buffer.from(shu_ju_base64, 'base64')
  const mi_yao_huan_chong = gui_fan_hua_shi_liu_zi_jie_kuai(mi_yao_base64)
  if (!chu_shi_xiang_liang_base64 || jia_mi_mo_shi === AES_MODE.ECB_128_NoPadding || jia_mi_mo_shi === 'AES/ECB/NoPadding') {
    const jie_mi_qi = createDecipheriv('aes-128-ecb', mi_yao_huan_chong, null)
    if (jia_mi_mo_shi === 'AES/ECB/NoPadding') jie_mi_qi.setAutoPadding(false)
    return Buffer.concat([jie_mi_qi.update(mi_wen_huan_chong), jie_mi_qi.final()]).toString('utf8')
  }
  const chu_shi_xiang_liang_huan_chong = gui_fan_hua_shi_liu_zi_jie_kuai(chu_shi_xiang_liang_base64)
  const jie_mi_qi = createDecipheriv('aes-128-cbc', mi_yao_huan_chong, chu_shi_xiang_liang_huan_chong)
  return Buffer.concat([jie_mi_qi.update(mi_wen_huan_chong), jie_mi_qi.final()]).toString('utf8')
}

export const aesEncrypt = async (
  shu_ju_base64: string,
  mi_yao_base64: string,
  chu_shi_xiang_liang_base64: string,
  jia_mi_mo_shi: string,
): Promise<string> => aesEncryptSync(shu_ju_base64, mi_yao_base64, chu_shi_xiang_liang_base64, jia_mi_mo_shi)

export const aesDecrypt = async (
  shu_ju_base64: string,
  mi_yao_base64: string,
  chu_shi_xiang_liang_base64: string,
  jia_mi_mo_shi: string,
): Promise<string> => aesDecryptSync(shu_ju_base64, mi_yao_base64, chu_shi_xiang_liang_base64, jia_mi_mo_shi)

export const rsaEncryptSync = (shu_ju_base64: string, gong_yao_wen_ben: string, tian_chong_mo_shi: string): string => {
  const ming_wen_huan_chong = Buffer.from(shu_ju_base64, 'base64')
  const gong_yao_pem = gui_fan_hua_gong_yao_pem(gong_yao_wen_ben)
  const jia_mi_jie_guo = tian_chong_mo_shi === RSA_PADDING.NoPadding
    ? publicEncrypt({ key: gong_yao_pem, padding: constants.RSA_NO_PADDING }, ming_wen_huan_chong)
    : publicEncrypt({ key: gong_yao_pem, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha1' }, ming_wen_huan_chong)
  return jia_mi_jie_guo.toString('base64')
}

export const rsaEncrypt = async (
  shu_ju_base64: string,
  gong_yao_wen_ben: string,
  tian_chong_mo_shi: string,
): Promise<string> => rsaEncryptSync(shu_ju_base64, gong_yao_wen_ben, tian_chong_mo_shi)
