import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { randomUUID, createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { ALL_SYNC_DOMAINS } from '../../shared/sync/protocol.js'
import type { AuthResponse, AuthUser, SyncDomain } from '../../shared/sync/types.js'
import {
  ACCESS_TTL_MS,
  getJwtSecret,
  hashPassword,
  hashRefreshToken,
  newRefreshToken,
  REFRESH_TTL_MS,
  signAccessToken,
  verifyAccessToken,
  verifyPassword,
} from './auth.js'
import { openDatabase, type DomainRow, type UserRow } from './db.js'

export interface AppOptions {
  dataDir?: string
  databasePath?: string
  db?: DatabaseSync
  jwtSecret?: string
  corsOrigin?: string
  bodyLimitBytes?: number
}

const mi_ma_zui_da_chang_du = 256
const you_xiang_ge_shi_zheng_ze = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const jiu_ling_pai_bao_liu_hao_miao = 7 * 24 * 60 * 60 * 1000

const shi_sqlite_mang_cuo_wu = (yi_chang: unknown): boolean => {
  const wen_ben = String(yi_chang ?? '')
  return wen_ben.includes('SQLITE_BUSY') || wen_ben.includes('database is locked')
}

// 内部 HTTP 业务异常
class HttpYiChang extends Error {
  constructor(
    public zhuang_tai_ma: number,
    public cuo_wu_dai_ma: string,
    cuo_wu_xiao_xi: string,
  ) {
    super(cuo_wu_xiao_xi)
  }
}

// 校验并返回普通 JSON 对象
const zhuan_wei_dui_xiang_ji_lu = (shu_ru_zhi: unknown): Record<string, unknown> => {
  if (shu_ru_zhi == null || typeof shu_ru_zhi !== 'object' || Array.isArray(shu_ru_zhi)) {
    throw new HttpYiChang(400, 'INVALID_BODY', '请求体必须是 JSON 对象')
  }
  return shu_ru_zhi as Record<string, unknown>
}

// 输出 JSON 响应
function fa_song_json(xiang_ying: ServerResponse, zhuang_tai_ma: number, xiang_ying_ti: unknown): void {
  xiang_ying.writeHead(zhuang_tai_ma, { 'content-type': 'application/json; charset=utf-8' })
  xiang_ying.end(JSON.stringify(xiang_ying_ti))
}

// 读取并限制大小的请求体 JSON
async function du_qu_json_qing_qiu_ti(qing_qiu: IncomingMessage, zi_jie_shang_xian: number): Promise<Record<string, unknown>> {
  const shu_ju_kuai_lie_biao: Buffer[] = []
  let zong_zi_jie_shu = 0
  for await (const shu_ju_kuai of qing_qiu) {
    const huan_chong_qu = Buffer.isBuffer(shu_ju_kuai) ? shu_ju_kuai : Buffer.from(shu_ju_kuai)
    zong_zi_jie_shu += huan_chong_qu.length
    if (zong_zi_jie_shu > zi_jie_shang_xian) throw new HttpYiChang(413, 'BODY_TOO_LARGE', '请求体超过大小限制')
    shu_ju_kuai_lie_biao.push(huan_chong_qu)
  }
  try {
    return zhuan_wei_dui_xiang_ji_lu(JSON.parse(Buffer.concat(shu_ju_kuai_lie_biao).toString('utf8')))
  } catch (yi_chang) {
    if (yi_chang instanceof HttpYiChang) throw yi_chang
    throw new HttpYiChang(400, 'INVALID_JSON', '请求体不是有效 JSON')
  }
}

// 将数据库用户行映射为对外响应对象
function gou_jian_yong_hu_xiang_ying(yong_hu_hang: UserRow): AuthUser {
  return {
    id: yong_hu_hang.id,
    username: yong_hu_hang.username,
    email: yong_hu_hang.email,
    displayName: yong_hu_hang.display_name,
    createdAt: yong_hu_hang.created_at,
    updatedAt: yong_hu_hang.updated_at,
  }
}

// 创建云同步 HTTP 服务实例
export function createApp(pei_zhi_xuan_xiang: AppOptions = {}): Server {
  const shu_ju_mu_lu = pei_zhi_xuan_xiang.dataDir ?? process.env.DATA_DIR ?? join(process.cwd(), 'data')
  mkdirSync(shu_ju_mu_lu, { recursive: true })
  const shu_ju_ku = pei_zhi_xuan_xiang.db ?? openDatabase(pei_zhi_xuan_xiang.databasePath ?? join(shu_ju_mu_lu, 'sync.db'))
  const jwt_mi_yao = getJwtSecret(shu_ju_mu_lu, pei_zhi_xuan_xiang.jwtSecret ?? process.env.JWT_SECRET)
  const qing_qiu_ti_shang_xian = pei_zhi_xuan_xiang.bodyLimitBytes ?? 20 * 1024 * 1024
  const yun_xu_kua_yu_yuan = pei_zhi_xuan_xiang.corsOrigin ?? process.env.CORS_ORIGIN ?? '*'

  const chu_li_qing_qiu = async (qing_qiu: IncomingMessage, xiang_ying: ServerResponse): Promise<void> => {
    xiang_ying.setHeader('access-control-allow-origin', yun_xu_kua_yu_yuan)
    xiang_ying.setHeader('access-control-allow-methods', 'GET,POST,PUT,OPTIONS')
    xiang_ying.setHeader('access-control-allow-headers', 'authorization,content-type')
    xiang_ying.setHeader('access-control-max-age', '86400')
    if (qing_qiu.method === 'OPTIONS') { xiang_ying.writeHead(204); xiang_ying.end(); return }

    const qing_qiu_url = new URL(qing_qiu.url ?? '/', 'http://localhost')
    const qing_qiu_lu_jing = qing_qiu_url.pathname
    const qing_qiu_fang_fa = qing_qiu.method ?? 'GET'

    const huo_qu_dang_qian_yong_hu = (): UserRow => {
      const shou_quan_tou = qing_qiu.headers.authorization ?? ''
      const pi_pei_jie_guo = /^Bearer\s+(.+)$/i.exec(shou_quan_tou)
      const ling_pai_sheng_ming = pi_pei_jie_guo ? verifyAccessToken(pi_pei_jie_guo[1], jwt_mi_yao) : null
      if (!ling_pai_sheng_ming) throw new HttpYiChang(401, 'UNAUTHORIZED', '需要有效的访问令牌')
      const yong_hu_hang = shu_ju_ku.prepare('SELECT * FROM users WHERE id = ?').get(ling_pai_sheng_ming.sub) as UserRow | undefined
      if (!yong_hu_hang) throw new HttpYiChang(401, 'UNAUTHORIZED', '账号不存在')
      return yong_hu_hang
    }

    const qing_li_guo_qi_shua_xin_ling_pai = (dang_qian_shi_jian: number): void => {
      shu_ju_ku
        .prepare('DELETE FROM refresh_tokens WHERE expires_at <= ? OR (revoked_at IS NOT NULL AND revoked_at < ?)')
        .run(dang_qian_shi_jian, dang_qian_shi_jian - jiu_ling_pai_bao_liu_hao_miao)
    }

    const qian_fa_renzheng_ling_pai = (yong_hu_hang: UserRow, she_bei_ming_cheng?: unknown, ping_tai_ming_cheng?: unknown): AuthResponse => {
      const shua_xin_ling_pai = newRefreshToken()
      const dang_qian_shi_jian = Date.now()
      qing_li_guo_qi_shua_xin_ling_pai(dang_qian_shi_jian)
      shu_ju_ku.prepare('INSERT INTO refresh_tokens (id,user_id,token_hash,device_name,platform,expires_at,created_at) VALUES (?,?,?,?,?,?,?)')
        .run(
          randomUUID(),
          yong_hu_hang.id,
          hashRefreshToken(shua_xin_ling_pai),
          typeof she_bei_ming_cheng === 'string' ? she_bei_ming_cheng : null,
          typeof ping_tai_ming_cheng === 'string' ? ping_tai_ming_cheng : null,
          dang_qian_shi_jian + REFRESH_TTL_MS,
          dang_qian_shi_jian,
        )
      return {
        user: gou_jian_yong_hu_xiang_ying(yong_hu_hang),
        accessToken: signAccessToken(yong_hu_hang.id, jwt_mi_yao, dang_qian_shi_jian),
        refreshToken: shua_xin_ling_pai,
        tokenType: 'Bearer',
        expiresIn: Math.floor(ACCESS_TTL_MS / 1000),
      }
    }

    if (qing_qiu_fang_fa === 'GET' && qing_qiu_lu_jing === '/api/health') {
      fa_song_json(xiang_ying, 200, { status: 'ok' })
      return
    }

    if (qing_qiu_fang_fa === 'POST' && qing_qiu_lu_jing === '/api/auth/register') {
      const qing_qiu_ti = await du_qu_json_qing_qiu_ti(qing_qiu, qing_qiu_ti_shang_xian)
      const yong_hu_ming = typeof qing_qiu_ti.username === 'string' ? qing_qiu_ti.username.trim() : ''
      const mi_ma = typeof qing_qiu_ti.password === 'string' ? qing_qiu_ti.password : ''
      const you_xiang = typeof qing_qiu_ti.email === 'string' && qing_qiu_ti.email.trim() ? qing_qiu_ti.email.trim().toLowerCase() : null
      if (yong_hu_ming.length < 3 || yong_hu_ming.length > 32) throw new HttpYiChang(400, 'INVALID_USERNAME', '用户名长度必须为 3 到 32 个字符')
      if (mi_ma.length < 6 || mi_ma.length > mi_ma_zui_da_chang_du) throw new HttpYiChang(400, 'INVALID_PASSWORD', `密码长度必须为 6 到 ${mi_ma_zui_da_chang_du} 个字符`)
      if (you_xiang && (you_xiang.length > 128 || !you_xiang_ge_shi_zheng_ze.test(you_xiang))) {
        throw new HttpYiChang(400, 'INVALID_EMAIL', '邮箱格式无效')
      }
      const dang_qian_shi_jian = Date.now()
      const xin_yong_hu_id = randomUUID()
      const xian_shi_ming_cheng = typeof qing_qiu_ti.displayName === 'string' && qing_qiu_ti.displayName.trim() ? qing_qiu_ti.displayName.trim() : yong_hu_ming
      try {
        shu_ju_ku.prepare('INSERT INTO users (id,username,email,password_hash,display_name,created_at,updated_at) VALUES (?,?,?,?,?,?,?)')
          .run(xin_yong_hu_id, yong_hu_ming, you_xiang, hashPassword(mi_ma), xian_shi_ming_cheng, dang_qian_shi_jian, dang_qian_shi_jian)
      } catch (yi_chang) {
        if (String(yi_chang).includes('UNIQUE')) throw new HttpYiChang(409, 'ACCOUNT_EXISTS', '用户名或邮箱已被使用')
        throw yi_chang
      }
      const xin_yong_hu_hang = shu_ju_ku.prepare('SELECT * FROM users WHERE id = ?').get(xin_yong_hu_id) as unknown as UserRow
      fa_song_json(xiang_ying, 201, qian_fa_renzheng_ling_pai(xin_yong_hu_hang, qing_qiu_ti.deviceName, qing_qiu_ti.platform))
      return
    }

    if (qing_qiu_fang_fa === 'POST' && qing_qiu_lu_jing === '/api/auth/login') {
      const qing_qiu_ti = await du_qu_json_qing_qiu_ti(qing_qiu, qing_qiu_ti_shang_xian)
      const deng_lu_biao_shi = typeof qing_qiu_ti.username === 'string'
        ? qing_qiu_ti.username.trim()
        : typeof qing_qiu_ti.email === 'string'
          ? qing_qiu_ti.email.trim()
          : ''
      const mi_ma = typeof qing_qiu_ti.password === 'string' ? qing_qiu_ti.password : ''
      if (mi_ma.length > mi_ma_zui_da_chang_du) {
        throw new HttpYiChang(401, 'INVALID_CREDENTIALS', '用户名、邮箱或密码错误')
      }
      const yong_hu_hang = shu_ju_ku
        .prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE')
        .get(deng_lu_biao_shi, deng_lu_biao_shi) as UserRow | undefined
      if (!yong_hu_hang || !verifyPassword(mi_ma, yong_hu_hang.password_hash)) {
        throw new HttpYiChang(401, 'INVALID_CREDENTIALS', '用户名、邮箱或密码错误')
      }
      fa_song_json(xiang_ying, 200, qian_fa_renzheng_ling_pai(yong_hu_hang, qing_qiu_ti.deviceName, qing_qiu_ti.platform))
      return
    }

    if (qing_qiu_fang_fa === 'POST' && qing_qiu_lu_jing === '/api/auth/refresh') {
      const qing_qiu_ti = await du_qu_json_qing_qiu_ti(qing_qiu, qing_qiu_ti_shang_xian)
      const shua_xin_ling_pai = typeof qing_qiu_ti.refreshToken === 'string' ? qing_qiu_ti.refreshToken : ''
      if (!shua_xin_ling_pai) throw new HttpYiChang(401, 'INVALID_REFRESH_TOKEN', '刷新令牌无效或已过期')
      const ling_pai_ha_xi = hashRefreshToken(shua_xin_ling_pai)
      const dang_qian_shi_jian = Date.now()
      shu_ju_ku.exec('BEGIN IMMEDIATE')
      try {
        const diao_xiao_jie_guo = shu_ju_ku
          .prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > ?')
          .run(dang_qian_shi_jian, ling_pai_ha_xi, dang_qian_shi_jian)
        if (Number(diao_xiao_jie_guo.changes) !== 1) {
          shu_ju_ku.exec('ROLLBACK')
          throw new HttpYiChang(401, 'INVALID_REFRESH_TOKEN', '刷新令牌无效或已过期')
        }
        const lian_biao_hang = shu_ju_ku
          .prepare('SELECT r.device_name, r.platform, u.* FROM refresh_tokens r JOIN users u ON u.id = r.user_id WHERE r.token_hash = ?')
          .get(ling_pai_ha_xi) as (UserRow & { device_name: string | null, platform: string | null }) | undefined
        if (!lian_biao_hang) {
          shu_ju_ku.exec('ROLLBACK')
          throw new HttpYiChang(401, 'INVALID_REFRESH_TOKEN', '刷新令牌无效或已过期')
        }
        const ren_zheng_xiang_ying = qian_fa_renzheng_ling_pai(lian_biao_hang, lian_biao_hang.device_name, lian_biao_hang.platform)
        shu_ju_ku.exec('COMMIT')
        fa_song_json(xiang_ying, 200, ren_zheng_xiang_ying)
        return
      } catch (yi_chang) {
        try { shu_ju_ku.exec('ROLLBACK') } catch { /* 事务可能已回滚 */ }
        throw yi_chang
      }
    }

    if (qing_qiu_fang_fa === 'POST' && qing_qiu_lu_jing === '/api/auth/logout') {
      const qing_qiu_ti = await du_qu_json_qing_qiu_ti(qing_qiu, qing_qiu_ti_shang_xian)
      if (typeof qing_qiu_ti.refreshToken === 'string') {
        shu_ju_ku
          .prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL')
          .run(Date.now(), hashRefreshToken(qing_qiu_ti.refreshToken))
      }
      fa_song_json(xiang_ying, 200, { success: true })
      return
    }

    if (qing_qiu_fang_fa === 'GET' && qing_qiu_lu_jing === '/api/auth/me') {
      fa_song_json(xiang_ying, 200, { user: gou_jian_yong_hu_xiang_ying(huo_qu_dang_qian_yong_hu()) })
      return
    }

    if (qing_qiu_fang_fa === 'POST' && qing_qiu_lu_jing === '/api/auth/change-password') {
      const dang_qian_yong_hu = huo_qu_dang_qian_yong_hu()
      const qing_qiu_ti = await du_qu_json_qing_qiu_ti(qing_qiu, qing_qiu_ti_shang_xian)
      const jiu_mi_ma = typeof qing_qiu_ti.currentPassword === 'string' ? qing_qiu_ti.currentPassword : ''
      const xin_mi_ma = typeof qing_qiu_ti.newPassword === 'string' ? qing_qiu_ti.newPassword : ''
      if (jiu_mi_ma.length > mi_ma_zui_da_chang_du || !verifyPassword(jiu_mi_ma, dang_qian_yong_hu.password_hash)) {
        throw new HttpYiChang(401, 'INVALID_PASSWORD', '当前密码错误')
      }
      if (xin_mi_ma.length < 6 || xin_mi_ma.length > mi_ma_zui_da_chang_du) {
        throw new HttpYiChang(400, 'INVALID_PASSWORD', `新密码长度必须为 6 到 ${mi_ma_zui_da_chang_du} 个字符`)
      }
      shu_ju_ku.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(xin_mi_ma), Date.now(), dang_qian_yong_hu.id)
      shu_ju_ku.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(Date.now(), dang_qian_yong_hu.id)
      fa_song_json(xiang_ying, 200, { success: true })
      return
    }

    if (qing_qiu_fang_fa === 'GET' && (qing_qiu_lu_jing === '/api/sync/meta' || qing_qiu_lu_jing === '/api/sync/snapshot')) {
      const dang_qian_yong_hu = huo_qu_dang_qian_yong_hu()
      const zhi_ding_yu_lie_biao = qing_qiu_url.searchParams.get('domains')?.split(',').filter(Boolean)
      if (zhi_ding_yu_lie_biao?.some(tong_bu_yu => !ALL_SYNC_DOMAINS.includes(tong_bu_yu as SyncDomain))) {
        throw new HttpYiChang(400, 'INVALID_DOMAIN', '包含不支持的同步域')
      }
      const suo_you_yu_hang = shu_ju_ku.prepare('SELECT * FROM sync_domains WHERE user_id = ?').all(dang_qian_yong_hu.id) as unknown as DomainRow[]
      const shai_xuan_yu_hang = zhi_ding_yu_lie_biao ? suo_you_yu_hang.filter(yu_hang => zhi_ding_yu_lie_biao.includes(yu_hang.domain)) : suo_you_yu_hang
      const yu_yuan_shu_ju_ying_she = Object.fromEntries(
        shai_xuan_yu_hang.map(yu_hang => [yu_hang.domain, { domain: yu_hang.domain, version: yu_hang.version, hash: yu_hang.hash, updatedAt: yu_hang.updated_at }]),
      )
      if (qing_qiu_lu_jing.endsWith('/meta')) {
        fa_song_json(xiang_ying, 200, { domains: yu_yuan_shu_ju_ying_she })
        return
      }
      const kuai_zhao_ying_she = Object.fromEntries(shai_xuan_yu_hang.map(yu_hang => [yu_hang.domain, JSON.parse(yu_hang.data_json)]))
      fa_song_json(xiang_ying, 200, { snapshot: kuai_zhao_ying_she, domains: yu_yuan_shu_ju_ying_she })
      return
    }

    if (qing_qiu_fang_fa === 'PUT' && qing_qiu_lu_jing === '/api/sync/snapshot') {
      const dang_qian_yong_hu = huo_qu_dang_qian_yong_hu()
      const qing_qiu_ti = await du_qu_json_qing_qiu_ti(qing_qiu, qing_qiu_ti_shang_xian)
      const ti_jiao_yu_dui_xiang = zhuan_wei_dui_xiang_ji_lu(qing_qiu_ti.domains)
      const ji_zhun_ban_ben_ying_she = zhuan_wei_dui_xiang_ji_lu(qing_qiu_ti.baseVersions ?? {})
      const ti_jiao_yu_tiao_mu = Object.entries(ti_jiao_yu_dui_xiang)
      if (
        ti_jiao_yu_tiao_mu.length === 0 ||
        ti_jiao_yu_tiao_mu.some(([tong_bu_yu, yu_shu_ju]) => !ALL_SYNC_DOMAINS.includes(tong_bu_yu as SyncDomain) || yu_shu_ju == null || typeof yu_shu_ju !== 'object' || Array.isArray(yu_shu_ju))
      ) {
        throw new HttpYiChang(400, 'INVALID_DOMAINS', 'domains 必须包含有效的同步域对象')
      }
      const dang_qian_shi_jian = Date.now()
      shu_ju_ku.exec('BEGIN IMMEDIATE')
      try {
        const chong_tu_ying_she: Record<string, { data: unknown, meta: unknown }> = {}
        const xian_you_ban_ben_ying_she = new Map<string, number>()
        for (const [tong_bu_yu] of ti_jiao_yu_tiao_mu) {
          const xian_you_yu_hang = shu_ju_ku.prepare('SELECT * FROM sync_domains WHERE user_id = ? AND domain = ?').get(dang_qian_yong_hu.id, tong_bu_yu) as DomainRow | undefined
          const dang_qian_ban_ben = xian_you_yu_hang?.version ?? 0
          xian_you_ban_ben_ying_she.set(tong_bu_yu, dang_qian_ban_ben)
          const yu_qi_ban_ben = Number(ji_zhun_ban_ben_ying_she[tong_bu_yu] ?? 0)
          if (!qing_qiu_ti.force && dang_qian_ban_ben !== yu_qi_ban_ben) {
            if (xian_you_yu_hang) {
              chong_tu_ying_she[tong_bu_yu] = {
                data: JSON.parse(xian_you_yu_hang.data_json),
                meta: { domain: tong_bu_yu, version: xian_you_yu_hang.version, hash: xian_you_yu_hang.hash, updatedAt: xian_you_yu_hang.updated_at },
              }
            } else {
              chong_tu_ying_she[tong_bu_yu] = {
                data: {},
                meta: { domain: tong_bu_yu, version: 0, hash: '', updatedAt: 0 },
              }
            }
          }
        }
        if (Object.keys(chong_tu_ying_she).length) {
          shu_ju_ku.exec('ROLLBACK')
          fa_song_json(xiang_ying, 409, { error: { code: 'SYNC_CONFLICT', message: '同步版本冲突' }, conflicts: chong_tu_ying_she })
          return
        }
        const geng_xin_yuan_shu_ju: Record<string, unknown> = {}
        for (const [tong_bu_yu, yu_shu_ju] of ti_jiao_yu_tiao_mu) {
          const xin_ban_ben_hao = (xian_you_ban_ben_ying_she.get(tong_bu_yu) ?? 0) + 1
          const shu_ju_json = JSON.stringify(yu_shu_ju)
          const shu_ju_ha_xi = createHash('sha256').update(shu_ju_json).digest('hex')
          shu_ju_ku.prepare(`INSERT INTO sync_domains (user_id,domain,version,data_json,hash,updated_at) VALUES (?,?,?,?,?,?)
            ON CONFLICT(user_id,domain) DO UPDATE SET version=excluded.version,data_json=excluded.data_json,hash=excluded.hash,updated_at=excluded.updated_at`)
            .run(dang_qian_yong_hu.id, tong_bu_yu, xin_ban_ben_hao, shu_ju_json, shu_ju_ha_xi, dang_qian_shi_jian)
          geng_xin_yuan_shu_ju[tong_bu_yu] = { domain: tong_bu_yu, version: xin_ban_ben_hao, hash: shu_ju_ha_xi, updatedAt: dang_qian_shi_jian }
        }
        shu_ju_ku.exec('COMMIT')
        fa_song_json(xiang_ying, 200, { domains: geng_xin_yuan_shu_ju })
        return
      } catch (yi_chang) {
        try { shu_ju_ku.exec('ROLLBACK') } catch { /* 事务可能已回滚 */ }
        throw yi_chang
      }
    }

    throw new HttpYiChang(404, 'NOT_FOUND', '找不到请求的接口')
  }

  return createServer((qing_qiu, xiang_ying) => {
    void chu_li_qing_qiu(qing_qiu, xiang_ying).catch(yi_chang => {
      if (xiang_ying.headersSent) { xiang_ying.destroy(); return }
      const http_yi_chang = yi_chang instanceof HttpYiChang
        ? yi_chang
        : shi_sqlite_mang_cuo_wu(yi_chang)
          ? new HttpYiChang(503, 'DATABASE_BUSY', '服务繁忙，请稍后重试')
          : new HttpYiChang(500, 'INTERNAL_ERROR', '服务器内部错误')
      fa_song_json(xiang_ying, http_yi_chang.zhuang_tai_ma, { error: { code: http_yi_chang.cuo_wu_dai_ma, message: http_yi_chang.message } })
    })
  })
}
