import { createCipheriv, createDecipheriv, createHash, publicEncrypt, constants } from 'node:crypto'

export enum RSA_PADDING {
  OAEPWithSHA1AndMGF1Padding = 'RSA/ECB/OAEPWithSHA1AndMGF1Padding',
  NoPadding = 'RSA/ECB/NoPadding',
}

export enum AES_MODE {
  CBC_128_PKCS7Padding = 'AES/CBC/PKCS7Padding',
  ECB_128_NoPadding = 'AES',
}

const normalizePublicPem = (key: string): string => {
  const trimmed = key.trim()
  if (trimmed.includes('BEGIN PUBLIC KEY')) return trimmed
  const clean = trimmed.replace(/\s+/g, '')
  const lines = clean.match(/.{1,64}/g)?.join('\n') ?? clean
  return `-----BEGIN PUBLIC KEY-----\n${lines}\n-----END PUBLIC KEY-----`
}

const normalizeBlock16 = (b64: string): Buffer => {
  const raw = Buffer.from(b64, 'base64')
  if (raw.length === 16) return raw
  const buf = Buffer.alloc(16)
  raw.copy(buf, 0, 0, Math.min(raw.length, 16))
  return buf
}

export const hashSHA1 = async (text: string): Promise<string> =>
  createHash('sha1').update(String(text), 'utf8').digest('hex')

export const hashSHA256 = async (text: string): Promise<string> =>
  createHash('sha256').update(String(text), 'utf8').digest('hex')

export const aesEncryptSync = (dataB64: string, keyB64: string, ivB64: string, mode: string): string => {
  const data = Buffer.from(dataB64, 'base64')
  const key = normalizeBlock16(keyB64)
  if (!ivB64 || mode === AES_MODE.ECB_128_NoPadding || mode === 'AES/ECB/NoPadding') {
    const cipher = createCipheriv('aes-128-ecb', key, null)
    if (mode === 'AES/ECB/NoPadding') cipher.setAutoPadding(false)
    return Buffer.concat([cipher.update(data), cipher.final()]).toString('base64')
  }
  const iv = normalizeBlock16(ivB64)
  const cipher = createCipheriv('aes-128-cbc', key, iv)
  return Buffer.concat([cipher.update(data), cipher.final()]).toString('base64')
}

export const aesDecryptSync = (dataB64: string, keyB64: string, ivB64: string, mode: string): string => {
  const data = Buffer.from(dataB64, 'base64')
  const key = normalizeBlock16(keyB64)
  if (!ivB64 || mode === AES_MODE.ECB_128_NoPadding || mode === 'AES/ECB/NoPadding') {
    const decipher = createDecipheriv('aes-128-ecb', key, null)
    if (mode === 'AES/ECB/NoPadding') decipher.setAutoPadding(false)
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
  }
  const iv = normalizeBlock16(ivB64)
  const decipher = createDecipheriv('aes-128-cbc', key, iv)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}

export const aesEncrypt = async (dataB64: string, keyB64: string, ivB64: string, mode: string): Promise<string> =>
  aesEncryptSync(dataB64, keyB64, ivB64, mode)

export const aesDecrypt = async (dataB64: string, keyB64: string, ivB64: string, mode: string): Promise<string> =>
  aesDecryptSync(dataB64, keyB64, ivB64, mode)

export const rsaEncryptSync = (dataB64: string, key: string, padding: string): string => {
  const data = Buffer.from(dataB64, 'base64')
  const pem = normalizePublicPem(key)
  const encrypted = padding === RSA_PADDING.NoPadding
    ? publicEncrypt({ key: pem, padding: constants.RSA_NO_PADDING }, data)
    : publicEncrypt({ key: pem, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha1' }, data)
  return encrypted.toString('base64')
}

export const rsaEncrypt = async (dataB64: string, key: string, padding: string): Promise<string> =>
  rsaEncryptSync(dataB64, key, padding)
