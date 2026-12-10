import { createHmac, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ACCESS_TTL_SECONDS = 15 * 60
const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60

export function getJwtSecret(dataDir: string, configured?: string): Buffer {
  if (configured) return Buffer.from(configured)
  mkdirSync(dataDir, { recursive: true })
  const secretPath = join(dataDir, 'jwt.secret')
  if (existsSync(secretPath)) return readFileSync(secretPath)
  const secret = randomBytes(32)
  writeFileSync(secretPath, secret, { mode: 0o600, flag: 'wx' })
  return secret
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, 64)
  return `${salt.toString('hex')}:${hash.toString('hex')}`
}

export function verifyPassword(password: string, encoded: string): boolean {
  const [saltHex, hashHex] = encoded.split(':')
  if (!saltHex || !hashHex || !/^[\da-f]+$/i.test(saltHex) || !/^[\da-f]+$/i.test(hashHex)) return false
  const salt = Buffer.from(saltHex, 'hex')
  const expected = Buffer.from(hashHex, 'hex')
  const actual = scryptSync(password, salt, expected.length)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

function base64url(value: Buffer | string): string {
  return Buffer.from(value).toString('base64url')
}

export interface AccessClaims {
  sub: string
  exp: number
  iat: number
}

export function signAccessToken(userId: string, secret: Buffer, now = Date.now()): string {
  const issued = Math.floor(now / 1000)
  const payload: AccessClaims = { sub: userId, iat: issued, exp: issued + ACCESS_TTL_SECONDS }
  const input = `${base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${base64url(JSON.stringify(payload))}`
  const signature = createHmac('sha256', secret).update(input).digest()
  return `${input}.${base64url(signature)}`
}

export function verifyAccessToken(token: string, secret: Buffer, now = Date.now()): AccessClaims | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const input = `${parts[0]}.${parts[1]}`
  const expected = createHmac('sha256', secret).update(input).digest()
  let actual: Buffer
  try { actual = Buffer.from(parts[2], 'base64url') } catch { return null }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString()) as { alg?: string }
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString()) as AccessClaims
    if (header.alg !== 'HS256' || typeof claims.sub !== 'string' || claims.exp <= Math.floor(now / 1000)) return null
    return claims
  } catch { return null }
}

export function newRefreshToken(): string {
  return randomBytes(48).toString('base64url')
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export const REFRESH_TTL_MS = REFRESH_TTL_SECONDS * 1000
export const ACCESS_TTL_MS = ACCESS_TTL_SECONDS * 1000
