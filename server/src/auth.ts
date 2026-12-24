import { createHmac, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// 访问令牌与刷新令牌有效期（秒）
const fang_wen_ling_pai_you_xiao_miao_shu = 15 * 60
const shua_xin_ling_pai_you_xiao_miao_shu = 30 * 24 * 60 * 60

// 读取或首次生成持久化 JWT 密钥
export function getJwtSecret(shu_ju_mu_lu: string, pei_zhi_mi_yao?: string): Buffer {
  if (pei_zhi_mi_yao) return Buffer.from(pei_zhi_mi_yao)
  mkdirSync(shu_ju_mu_lu, { recursive: true })
  const mi_yao_wen_jian_lu_jing = join(shu_ju_mu_lu, 'jwt.secret')
  if (existsSync(mi_yao_wen_jian_lu_jing)) return readFileSync(mi_yao_wen_jian_lu_jing)
  const sheng_cheng_mi_yao = randomBytes(32)
  writeFileSync(mi_yao_wen_jian_lu_jing, sheng_cheng_mi_yao, { mode: 0o600, flag: 'wx' })
  return sheng_cheng_mi_yao
}

// 使用随机盐值与 scrypt 对明文密码进行哈希
export function hashPassword(ming_wen_mi_ma: string): string {
  const sui_ji_yan = randomBytes(16)
  const mi_ma_ha_xi = scryptSync(ming_wen_mi_ma, sui_ji_yan, 64)
  return `${sui_ji_yan.toString('hex')}:${mi_ma_ha_xi.toString('hex')}`
}

// 恒定时间校验明文密码与存储哈希是否一致
export function verifyPassword(ming_wen_mi_ma: string, bian_ma_mi_ma: string): boolean {
  const [yan_shi_liu_jin_zhi, ha_xi_shi_liu_jin_zhi] = bian_ma_mi_ma.split(':')
  if (!yan_shi_liu_jin_zhi || !ha_xi_shi_liu_jin_zhi || !/^[\da-f]+$/i.test(yan_shi_liu_jin_zhi) || !/^[\da-f]+$/i.test(ha_xi_shi_liu_jin_zhi)) {
    return false
  }
  const sui_ji_yan = Buffer.from(yan_shi_liu_jin_zhi, 'hex')
  const yu_qi_ha_xi = Buffer.from(ha_xi_shi_liu_jin_zhi, 'hex')
  const shi_ji_ha_xi = scryptSync(ming_wen_mi_ma, sui_ji_yan, yu_qi_ha_xi.length)
  return shi_ji_ha_xi.length === yu_qi_ha_xi.length && timingSafeEqual(shi_ji_ha_xi, yu_qi_ha_xi)
}

// 编码为 Base64URL 字符串
function zhuan_base64_url(shu_ru_zhi: Buffer | string): string {
  return Buffer.from(shu_ru_zhi).toString('base64url')
}

export interface AccessClaims {
  sub: string
  exp: number
  iat: number
}

// 签发 HS256 JWT 访问令牌
export function signAccessToken(yong_hu_id: string, qian_ming_mi_yao: Buffer, dang_qian_shi_jian = Date.now()): string {
  const qian_fa_miao_shu = Math.floor(dang_qian_shi_jian / 1000)
  const ling_pai_zai_he: AccessClaims = {
    sub: yong_hu_id,
    iat: qian_fa_miao_shu,
    exp: qian_fa_miao_shu + fang_wen_ling_pai_you_xiao_miao_shu,
  }
  const qian_ming_yuan_wen = `${zhuan_base64_url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${zhuan_base64_url(JSON.stringify(ling_pai_zai_he))}`
  const qian_ming_jie_guo = createHmac('sha256', qian_ming_mi_yao).update(qian_ming_yuan_wen).digest()
  return `${qian_ming_yuan_wen}.${zhuan_base64_url(qian_ming_jie_guo)}`
}

// 校验并解析访问令牌载荷
export function verifyAccessToken(fang_wen_ling_pai: string, qian_ming_mi_yao: Buffer, dang_qian_shi_jian = Date.now()): AccessClaims | null {
  const ling_pai_fen_duan = fang_wen_ling_pai.split('.')
  if (ling_pai_fen_duan.length !== 3) return null
  const qian_ming_yuan_wen = `${ling_pai_fen_duan[0]}.${ling_pai_fen_duan[1]}`
  const yu_qi_qian_ming = createHmac('sha256', qian_ming_mi_yao).update(qian_ming_yuan_wen).digest()
  let shi_ji_qian_ming: Buffer
  try {
    shi_ji_qian_ming = Buffer.from(ling_pai_fen_duan[2], 'base64url')
  } catch {
    return null
  }
  if (shi_ji_qian_ming.length !== yu_qi_qian_ming.length || !timingSafeEqual(shi_ji_qian_ming, yu_qi_qian_ming)) return null
  try {
    const ling_pai_tou = JSON.parse(Buffer.from(ling_pai_fen_duan[0], 'base64url').toString()) as { alg?: string }
    const ling_pai_sheng_ming = JSON.parse(Buffer.from(ling_pai_fen_duan[1], 'base64url').toString()) as AccessClaims
    if (ling_pai_tou.alg !== 'HS256' || typeof ling_pai_sheng_ming.sub !== 'string' || ling_pai_sheng_ming.exp <= Math.floor(dang_qian_shi_jian / 1000)) {
      return null
    }
    return ling_pai_sheng_ming
  } catch {
    return null
  }
}

// 生成高熵随机刷新令牌
export function newRefreshToken(): string {
  return randomBytes(48).toString('base64url')
}

// 计算刷新令牌的 SHA-256 摘要用于落库存储
export function hashRefreshToken(shua_xin_ling_pai: string): string {
  return createHash('sha256').update(shua_xin_ling_pai).digest('hex')
}

export const REFRESH_TTL_MS = shua_xin_ling_pai_you_xiao_miao_shu * 1000
export const ACCESS_TTL_MS = fang_wen_ling_pai_you_xiao_miao_shu * 1000
