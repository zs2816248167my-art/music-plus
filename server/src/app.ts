import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { randomUUID, createHash } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { ALL_SYNC_DOMAINS } from '../../shared/sync/protocol.js'
import type { AuthResponse, AuthUser, SyncDomain, SyncDomainData } from '../../shared/sync/types.js'
import { ACCESS_TTL_MS, getJwtSecret, hashPassword, hashRefreshToken, newRefreshToken, REFRESH_TTL_MS, signAccessToken, verifyAccessToken, verifyPassword } from './auth.js'
import { openDatabase, type DomainRow, type UserRow } from './db.js'

export interface AppOptions {
  dataDir?: string
  databasePath?: string
  db?: DatabaseSync
  jwtSecret?: string
  corsOrigin?: string
  bodyLimitBytes?: number
}

class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message) }
}

const asRecord = (value: unknown): Record<string, unknown> => {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'INVALID_BODY', '请求体必须是 JSON 对象')
  return value as Record<string, unknown>
}

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

async function readJson(req: IncomingMessage, limit: number): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  let length = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    length += buffer.length
    if (length > limit) throw new HttpError(413, 'BODY_TOO_LARGE', '请求体超过大小限制')
    chunks.push(buffer)
  }
  try { return asRecord(JSON.parse(Buffer.concat(chunks).toString('utf8'))) } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, 'INVALID_JSON', '请求体不是有效 JSON')
  }
}

function userDto(row: UserRow): AuthUser {
  return { id: row.id, username: row.username, email: row.email, displayName: row.display_name, createdAt: row.created_at, updatedAt: row.updated_at }
}

export function createApp(options: AppOptions = {}): Server {
  const dataDir = options.dataDir ?? process.env.DATA_DIR ?? join(process.cwd(), 'data')
  mkdirSync(dataDir, { recursive: true })
  const db = options.db ?? openDatabase(options.databasePath ?? join(dataDir, 'sync.db'))
  const secret = getJwtSecret(dataDir, options.jwtSecret ?? process.env.JWT_SECRET)
  const bodyLimit = options.bodyLimitBytes ?? 20 * 1024 * 1024
  const origin = options.corsOrigin ?? process.env.CORS_ORIGIN ?? '*'

  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    res.setHeader('access-control-allow-origin', origin)
    res.setHeader('access-control-allow-methods', 'GET,POST,PUT,OPTIONS')
    res.setHeader('access-control-allow-headers', 'authorization,content-type')
    res.setHeader('access-control-max-age', '86400')
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }
    const url = new URL(req.url ?? '/', 'http://localhost')
    const path = url.pathname
    const method = req.method ?? 'GET'

    const currentUser = (): UserRow => {
      const authorization = req.headers.authorization ?? ''
      const match = /^Bearer\s+(.+)$/i.exec(authorization)
      const claims = match ? verifyAccessToken(match[1], secret) : null
      if (!claims) throw new HttpError(401, 'UNAUTHORIZED', '需要有效的访问令牌')
      const row = db.prepare('SELECT * FROM users WHERE id = ?').get(claims.sub) as UserRow | undefined
      if (!row) throw new HttpError(401, 'UNAUTHORIZED', '账号不存在')
      return row
    }

    const issueTokens = (row: UserRow, deviceName?: unknown, platform?: unknown): AuthResponse => {
      const refreshToken = newRefreshToken()
      const now = Date.now()
      db.prepare('INSERT INTO refresh_tokens (id,user_id,token_hash,device_name,platform,expires_at,created_at) VALUES (?,?,?,?,?,?,?)')
        .run(randomUUID(), row.id, hashRefreshToken(refreshToken), typeof deviceName === 'string' ? deviceName : null, typeof platform === 'string' ? platform : null, now + REFRESH_TTL_MS, now)
      return { user: userDto(row), accessToken: signAccessToken(row.id, secret, now), refreshToken, tokenType: 'Bearer', expiresIn: Math.floor(ACCESS_TTL_MS / 1000) }
    }

    if (method === 'GET' && path === '/api/health') { json(res, 200, { status: 'ok' }); return }

    if (method === 'POST' && path === '/api/auth/register') {
      const body = await readJson(req, bodyLimit)
      const username = typeof body.username === 'string' ? body.username.trim() : ''
      const password = typeof body.password === 'string' ? body.password : ''
      const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase() : null
      if (username.length < 3 || username.length > 32) throw new HttpError(400, 'INVALID_USERNAME', '用户名长度必须为 3 到 32 个字符')
      if (password.length < 6) throw new HttpError(400, 'INVALID_PASSWORD', '密码至少需要 6 个字符')
      const now = Date.now()
      const id = randomUUID()
      const displayName = typeof body.displayName === 'string' && body.displayName.trim() ? body.displayName.trim() : username
      try {
        db.prepare('INSERT INTO users (id,username,email,password_hash,display_name,created_at,updated_at) VALUES (?,?,?,?,?,?,?)')
          .run(id, username, email, hashPassword(password), displayName, now, now)
      } catch (error) {
        if (String(error).includes('UNIQUE')) throw new HttpError(409, 'ACCOUNT_EXISTS', '用户名或邮箱已被使用')
        throw error
      }
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRow
      json(res, 201, issueTokens(user, body.deviceName, body.platform)); return
    }

    if (method === 'POST' && path === '/api/auth/login') {
      const body = await readJson(req, bodyLimit)
      const identity = typeof body.username === 'string' ? body.username.trim() : typeof body.email === 'string' ? body.email.trim() : ''
      const password = typeof body.password === 'string' ? body.password : ''
      const user = db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE').get(identity, identity) as UserRow | undefined
      if (!user || !verifyPassword(password, user.password_hash)) throw new HttpError(401, 'INVALID_CREDENTIALS', '用户名、邮箱或密码错误')
      json(res, 200, issueTokens(user, body.deviceName, body.platform)); return
    }

    if (method === 'POST' && path === '/api/auth/refresh') {
      const body = await readJson(req, bodyLimit)
      const token = typeof body.refreshToken === 'string' ? body.refreshToken : ''
      const tokenHash = hashRefreshToken(token)
      const row = db.prepare('SELECT r.*, u.* FROM refresh_tokens r JOIN users u ON u.id = r.user_id WHERE r.token_hash = ? AND r.revoked_at IS NULL AND r.expires_at > ?').get(tokenHash, Date.now()) as (UserRow & { token_hash: string, device_name: string, platform: string }) | undefined
      if (!row) throw new HttpError(401, 'INVALID_REFRESH_TOKEN', '刷新令牌无效或已过期')
      db.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ?').run(Date.now(), tokenHash)
      json(res, 200, issueTokens(row, row.device_name, row.platform)); return
    }

    if (method === 'POST' && path === '/api/auth/logout') {
      const body = await readJson(req, bodyLimit)
      if (typeof body.refreshToken === 'string') db.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL').run(Date.now(), hashRefreshToken(body.refreshToken))
      json(res, 200, { success: true }); return
    }

    if (method === 'GET' && path === '/api/auth/me') { json(res, 200, { user: userDto(currentUser()) }); return }

    if (method === 'POST' && path === '/api/auth/change-password') {
      const user = currentUser()
      const body = await readJson(req, bodyLimit)
      const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : ''
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : ''
      if (!verifyPassword(currentPassword, user.password_hash)) throw new HttpError(401, 'INVALID_PASSWORD', '当前密码错误')
      if (newPassword.length < 6) throw new HttpError(400, 'INVALID_PASSWORD', '新密码至少需要 6 个字符')
      db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(newPassword), Date.now(), user.id)
      db.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(Date.now(), user.id)
      json(res, 200, { success: true }); return
    }

    if (method === 'GET' && (path === '/api/sync/meta' || path === '/api/sync/snapshot')) {
      const user = currentUser()
      const requested = url.searchParams.get('domains')?.split(',').filter(Boolean)
      if (requested?.some(domain => !ALL_SYNC_DOMAINS.includes(domain as SyncDomain))) throw new HttpError(400, 'INVALID_DOMAIN', '包含不支持的同步域')
      const rows = db.prepare('SELECT * FROM sync_domains WHERE user_id = ?').all(user.id) as unknown as DomainRow[]
      const selected = requested ? rows.filter(row => requested.includes(row.domain)) : rows
      const domains = Object.fromEntries(selected.map(row => [row.domain, { domain: row.domain, version: row.version, hash: row.hash, updatedAt: row.updated_at }]))
      if (path.endsWith('/meta')) { json(res, 200, { domains }); return }
      const snapshot = Object.fromEntries(selected.map(row => [row.domain, JSON.parse(row.data_json)]))
      json(res, 200, { snapshot, domains }); return
    }

    if (method === 'PUT' && path === '/api/sync/snapshot') {
      const user = currentUser()
      const body = await readJson(req, bodyLimit)
      const submitted = asRecord(body.domains)
      const baseVersions = asRecord(body.baseVersions ?? {})
      const entries = Object.entries(submitted)
      if (entries.length === 0 || entries.some(([domain, data]) => !ALL_SYNC_DOMAINS.includes(domain as SyncDomain) || data == null || typeof data !== 'object' || Array.isArray(data))) {
        throw new HttpError(400, 'INVALID_DOMAINS', 'domains 必须包含有效的同步域对象')
      }
      const conflicts: Record<string, { data: unknown, meta: unknown }> = {}
      for (const [domain] of entries) {
        const current = db.prepare('SELECT * FROM sync_domains WHERE user_id = ? AND domain = ?').get(user.id, domain) as DomainRow | undefined
        const expected = Number(baseVersions[domain] ?? 0)
        if (!body.force && (current?.version ?? 0) !== expected) {
          if (current) conflicts[domain] = { data: JSON.parse(current.data_json), meta: { domain, version: current.version, hash: current.hash, updatedAt: current.updated_at } }
          else conflicts[domain] = { data: {}, meta: { domain, version: 0, hash: '', updatedAt: 0 } }
        }
      }
      if (Object.keys(conflicts).length) {
        json(res, 409, { error: { code: 'SYNC_CONFLICT', message: '同步版本冲突' }, conflicts }); return
      }
      const now = Date.now()
      db.exec('BEGIN IMMEDIATE')
      try {
        const meta: Record<string, unknown> = {}
        for (const [domain, data] of entries) {
          const current = db.prepare('SELECT version FROM sync_domains WHERE user_id = ? AND domain = ?').get(user.id, domain) as { version: number } | undefined
          const version = (current?.version ?? 0) + 1
          const dataJson = JSON.stringify(data)
          const hash = createHash('sha256').update(dataJson).digest('hex')
          db.prepare(`INSERT INTO sync_domains (user_id,domain,version,data_json,hash,updated_at) VALUES (?,?,?,?,?,?)
            ON CONFLICT(user_id,domain) DO UPDATE SET version=excluded.version,data_json=excluded.data_json,hash=excluded.hash,updated_at=excluded.updated_at`)
            .run(user.id, domain, version, dataJson, hash, now)
          meta[domain] = { domain, version, hash, updatedAt: now }
        }
        db.exec('COMMIT')
        json(res, 200, { domains: meta }); return
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    }

    throw new HttpError(404, 'NOT_FOUND', '找不到请求的接口')
  }

  return createServer((req, res) => {
    void handler(req, res).catch(error => {
      if (res.headersSent) { res.destroy(); return }
      const httpError = error instanceof HttpError ? error : new HttpError(500, 'INTERNAL_ERROR', '服务器内部错误')
      json(res, httpError.status, { error: { code: httpError.code, message: httpError.message } })
    })
  })
}
