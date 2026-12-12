import vm from 'node:vm'
import { createCipheriv, createHash, publicEncrypt, randomBytes } from 'node:crypto'
import { deflate, inflate } from 'node:zlib'
import { promisify } from 'node:util'
import type { Track, UserApiRecord, UserApiRuntimeStatus, UserApiSourceCapability } from '../shared/ipcTypes'

declare const require: NodeRequire

const { BUILTIN_USER_API_ID, BUILTIN_USER_APIS, BUILTIN_USER_API, BUILTIN_USER_API_IDS, isBuiltinUserApiId: bundleIsBuiltinUserApiId } = require('./sdkBundle.cjs') as {
  BUILTIN_USER_API_ID: string
  BUILTIN_USER_APIS: UserApiRecord[]
  BUILTIN_USER_API: UserApiRecord
  BUILTIN_USER_API_IDS: readonly string[]
  isBuiltinUserApiId: (id?: string | null) => boolean
}

export { BUILTIN_USER_API_ID, BUILTIN_USER_APIS, BUILTIN_USER_API }
export const isBuiltinUserApiId = (id?: string | null): boolean => bundleIsBuiltinUserApiId(id)

const inflateAsync = promisify(inflate)
const deflateAsync = promisify(deflate)
const SUPPORTED_SOURCES = ['kw', 'kg', 'tx', 'wy', 'mg'] as const
const SUPPORTED_QUALITIES = ['128k', '320k', 'flac', 'flac24bit'] as const

type RuntimeState = {
  record: UserApiRecord
  context: vm.Context
  requestHandler: ((payload: unknown) => unknown) | null
  sources: Record<string, UserApiSourceCapability>
  status: UserApiRuntimeStatus['status']
  message: string
  initPromise: Promise<void>
  initResolve: () => void
  initReject: (error: Error) => void
  initialized: boolean
}

const text = (value: unknown): string => typeof value === 'string' ? value.trim() : ''

export function parseScriptMetadata(script: string): UserApiRecord {
  const metadata: Record<string, string> = {}
  const block = /\/\*[\s\S]*?\*\//g
  const lines = script.match(block)?.join('\n') ?? ''
  const read = (key: string): string => {
    const pattern = new RegExp(`(?:^|\\n)\\s*(?:\\/\\*+!?\\s*)?(?:\\*\\s*)?@${key}\\s+(.+?)(?:\\s*\\*\\/)?\\s*(?=\\n|$)`, 'i')
    return text(pattern.exec(lines)?.[1]) || text(new RegExp(`^\\s*//\\s*@${key}\\s+(.+)$`, 'mi').exec(script)?.[1])
  }
  for (const key of ['name', 'description', 'version', 'author', 'homepage']) metadata[key] = read(key)
  return {
    id: randomBytes(16).toString('hex'),
    name: metadata.name || '未命名音源',
    description: metadata.description,
    version: metadata.version,
    author: metadata.author,
    homepage: metadata.homepage,
    script,
    enabled: true,
  }
}

export const metadata = parseScriptMetadata

const isBlockedUrl = (value: string): boolean => {
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return true
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return true
  const hostname = parsed.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) return true
  if (hostname === '127.0.0.1' || hostname === '0.0.0.0' || hostname === '::1' || hostname === '[::1]') return true
  const ipv4 = hostname.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (!ipv4) return false
  const [a, b] = ipv4.slice(1, 3).map(Number)
  return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254)
}

const parseHeaders = (headers: unknown): Record<string, string> => {
  if (!headers || typeof headers !== 'object') return {}
  return Object.fromEntries(Object.entries(headers as Record<string, unknown>).map(([key, value]) => [key.toLowerCase(), String(value)]))
}

const parseFields = (fields: unknown): Record<string, string> => {
  if (!fields || typeof fields !== 'object') return {}
  return Object.fromEntries(Object.entries(fields as Record<string, unknown>).map(([key, value]) => [key, String(value)]))
}

export const requestFromSandbox = async (url: string, options: Record<string, unknown> = {}): Promise<{ statusCode: number; statusMessage: string; headers: Record<string, string>; body: unknown }> => {
  if (isBlockedUrl(url)) throw new Error('请求地址被安全策略拒绝')
  const method = String(options.method ?? 'GET').toUpperCase()
  const headers = parseHeaders(options.headers)
  let body: string | Uint8Array | undefined
  const hasContentType = Object.keys(headers).some(key => key.toLowerCase() === 'content-type')
  if (options.body != null) {
    if (typeof options.body === 'string' || options.body instanceof Uint8Array) {
      body = options.body as string | Uint8Array
    } else {
      body = JSON.stringify(options.body)
      if (!hasContentType) headers['content-type'] = 'application/json'
    }
  } else if (options.form != null) {
    body = new URLSearchParams(parseFields(options.form)).toString()
    if (!hasContentType) headers['content-type'] = 'application/x-www-form-urlencoded'
  } else if (options.formData != null) {
    body = JSON.stringify(options.formData)
    if (!hasContentType) headers['content-type'] = 'application/json'
  }
  if (!Object.keys(headers).some(key => key.toLowerCase() === 'user-agent')) {
    headers['user-agent'] = 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/86.0.4240.198 Safari/537.36'
  }
  const timeout = Math.min(Math.max(Number(options.timeout) || 12000, 1), 15000)
  const response = await fetch(url, {
    method,
    headers,
    body: body as any,
    redirect: Number(options.follow_max) === 0 ? 'manual' : 'follow',
    signal: AbortSignal.timeout(timeout),
  })
  const raw = options.binary === true ? Buffer.from(await response.arrayBuffer()) : await response.text()
  let parsed: unknown = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = raw
    }
  }
  return {
    statusCode: response.status,
    statusMessage: response.statusText,
    headers: Object.fromEntries(response.headers.entries()),
    body: parsed,
  }
}

const aesEncrypt = (input: unknown, mode: string, key: unknown, iv?: unknown): Uint8Array => {
  const toBuffer = (value: unknown): Buffer => typeof value === 'string' ? Buffer.from(value) : Buffer.from(value as ArrayLike<number>)
  const keyBuffer = toBuffer(key).subarray(0, 16)
  const cipher = createCipheriv(mode.includes('ecb') ? 'aes-128-ecb' : 'aes-128-cbc', keyBuffer, mode.includes('ecb') ? null : toBuffer(iv ?? '').subarray(0, 16))
  return new Uint8Array(Buffer.concat([cipher.update(toBuffer(input)), cipher.final()]))
}

const rsaEncrypt = (input: unknown, key: string): Uint8Array => new Uint8Array(publicEncrypt(key as any, Buffer.from(input as ArrayLike<number>)))

const bufferUtils = {
  from(input: unknown, encoding?: BufferEncoding): Uint8Array {
    if (typeof input === 'string') return new Uint8Array(Buffer.from(input, encoding === 'binary' ? 'latin1' : encoding))
    if (Array.isArray(input) || ArrayBuffer.isView(input)) return new Uint8Array(input as ArrayLike<number>)
    throw new TypeError('不支持的 buffer 输入')
  },
  bufToString(input: unknown, encoding = 'utf8'): string | Uint8Array {
    const value = Buffer.from(input as ArrayLike<number>)
    if (encoding === 'binary') return new Uint8Array(value)
    return value.toString(encoding === 'utf-8' ? 'utf8' : encoding as BufferEncoding)
  },
}

const createRuntime = (record: UserApiRecord): RuntimeState => {
  let initResolve!: () => void
  let initReject!: (error: Error) => void
  const initPromise = new Promise<void>((resolve, reject) => {
    initResolve = resolve
    initReject = reject
  })
  void initPromise.catch(() => undefined)
  const runtime: RuntimeState = { record, context: undefined as unknown as vm.Context, requestHandler: null, sources: {}, status: 'initing', message: '', initPromise, initResolve, initReject, initialized: false }
  const lx = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    version: '2.0.0',
    env: 'desktop',
    currentScriptInfo: {
      name: record.name,
      description: record.description ?? '',
      version: record.version ?? '',
      author: record.author ?? '',
      homepage: record.homepage ?? '',
      rawScript: record.script ?? '',
    },
    on: async (eventName: string, handler: (payload: unknown) => unknown) => {
      if (eventName !== 'request' || typeof handler !== 'function') throw new Error('不支持的事件')
      runtime.requestHandler = handler
    },
    send: async (eventName: string, data: unknown) => {
      if (eventName !== 'inited') return
      if (runtime.initialized) throw new Error('脚本已初始化')
      const sources = (data as { sources?: Record<string, { type?: string; actions?: unknown; qualitys?: unknown }> })?.sources ?? {}
      runtime.sources = {}
      for (const source of SUPPORTED_SOURCES) {
        const item = sources[source]
        if (!item || item.type !== 'music') continue
        const actions = Array.isArray(item.actions) ? Array.from(item.actions, String).filter(value => value === 'musicUrl' || value === 'lyric' || value === 'pic') : []
        const qualitys = Array.isArray(item.qualitys) ? Array.from(item.qualitys, String).filter(value => (SUPPORTED_QUALITIES as readonly string[]).includes(value)) : []
        runtime.sources[source] = { type: 'music', actions, qualitys }
      }
      runtime.initialized = true
      runtime.status = 'ready'
      runtime.message = ''
      runtime.initResolve()
    },
    request: (url: string, options: Record<string, unknown> | ((error: Error | null, response: unknown, body: unknown) => void), callback?: (error: Error | null, response: unknown, body: unknown) => void) => {
      const cb = typeof options === 'function' ? options : callback
      const requestOptions = typeof options === 'function' ? {} : options ?? {}
      if (!cb) throw new Error('request callback required')
      let cancelled = false
      void requestFromSandbox(String(url), requestOptions).then(response => {
        if (!cancelled) cb(null, response, response.body)
      }).catch(error => {
        if (!cancelled) cb(error instanceof Error ? error : new Error(String(error)), null, null)
      })
      return () => { cancelled = true }
    },
    utils: {
      crypto: {
        aesEncrypt,
        rsaEncrypt,
        randomBytes: (size: number) => new Uint8Array(randomBytes(Math.max(0, Math.min(1024 * 1024, size)))),
        md5: (value: string) => createHash('md5').update(value).digest('hex'),
      },
      buffer: bufferUtils,
      zlib: {
        inflate: (value: Uint8Array) => inflateAsync(Buffer.from(value)),
        deflate: (value: Uint8Array) => deflateAsync(Buffer.from(value)),
      },
    },
  }
  const sandboxConsole = {
    log: (...args: unknown[]) => console.log('[user-api]', ...args),
    info: (...args: unknown[]) => console.info('[user-api]', ...args),
    debug: (...args: unknown[]) => console.debug('[user-api]', ...args),
    warn: (...args: unknown[]) => console.warn('[user-api]', ...args),
    error: (...args: unknown[]) => console.error('[user-api]', ...args),
    group: (...args: unknown[]) => console.group('[user-api]', ...args),
    groupCollapsed: (...args: unknown[]) => console.groupCollapsed('[user-api]', ...args),
    groupEnd: () => console.groupEnd(),
  }
  const contextGlobals = {
    lx,
    globalThis: undefined,
    console: sandboxConsole,
    setTimeout,
    clearTimeout,
    Buffer,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    Uint16Array,
    Uint32Array,
    Int8Array,
    Int16Array,
    Int32Array,
    Float32Array,
    Float64Array,
    DataView,
    ArrayBuffer,
    crypto: { getRandomValues: (array: Uint8Array) => { randomBytes(array.length).copy(Buffer.from(array.buffer, array.byteOffset, array.byteLength)); return array } },
  }
  runtime.context = vm.createContext(contextGlobals)
  ;(runtime.context as unknown as Record<string, unknown>).globalThis = runtime.context
  return runtime
}

export class UserApiManager {
  private readonly runtimes = new Map<string, RuntimeState>()

  getRuntimeList(userApis: UserApiRecord[], builtinControl: string[] | boolean = true): UserApiRecord[] {
    const disabledBuiltinApiIds = Array.isArray(builtinControl)
      ? new Set(builtinControl)
      : new Set(builtinControl === false ? BUILTIN_USER_API_IDS : [])
    const builtin = BUILTIN_USER_APIS.map(record => ({
      ...record,
      enabled: !disabledBuiltinApiIds.has(record.id),
      builtin: true,
    }))
    const custom = userApis.filter(api => !isBuiltinUserApiId(api.id) && api.builtin !== true)
    return [...builtin, ...custom].map(record => {
      const runtime = this.runtimes.get(record.id)
      return {
        ...record,
        runtime: runtime ? { id: record.id, status: runtime.status, message: runtime.message, sources: runtime.sources } : { id: record.id, status: 'idle', message: '', sources: {} },
      }
    })
  }

  async ensureLoaded(record: UserApiRecord): Promise<UserApiRecord> {
    const existing = this.runtimes.get(record.id)
    if (existing) {
      await this.waitForInit(existing)
      return this.runtimeRecord(existing)
    }
    if (!record.script) throw new Error('音源脚本为空')
    const runtime = createRuntime(record)
    this.runtimes.set(record.id, runtime)
    try {
      new vm.Script(`"use strict";\n${record.script}`, { filename: `user-api-${record.id}.js` }).runInContext(runtime.context, { timeout: 3000 })
      await this.waitForInit(runtime)
      return this.runtimeRecord(runtime)
    } catch (error) {
      runtime.status = 'error'
      runtime.message = error instanceof Error ? error.message : String(error)
      runtime.initReject(error instanceof Error ? error : new Error(runtime.message))
      throw new Error(runtime.message)
    }
  }

  unload(id: string): void {
    this.runtimes.delete(id)
  }

  async requestMusicUrl(apiId: string, source: string, track: Track, quality: string, timeoutMs = 10000): Promise<string> {
    const record = this.runtimes.get(apiId)?.record ?? BUILTIN_USER_APIS.find(item => item.id === apiId)
    if (!record) throw new Error('音源不存在')
    await this.ensureLoaded(record)
    const runtime = this.runtimes.get(apiId)
    if (!runtime || runtime.status !== 'ready') throw new Error('音源尚未就绪')
    const capability = runtime.sources[source]
    if (!capability?.actions.includes('musicUrl')) throw new Error(`音源不支持 ${source} 播放地址`)
    if (capability.qualitys.length > 0 && !capability.qualitys.includes(quality)) throw new Error(`音源不支持 ${quality}`)
    if (!runtime.requestHandler) throw new Error('音源未注册 request 处理器')
    const songmid = track.songmid ?? track.meta?.songId ?? track.id
    const musicInfo: Record<string, unknown> = {
      name: track.name,
      singer: track.singer,
      source: track.source,
      songmid,
      interval: track.interval ?? '',
      albumName: track.albumName ?? track.meta?.albumName ?? '',
      albumId: track.albumId ?? track.meta?.albumId ?? '',
      img: track.img ?? track.meta?.picUrl ?? '',
      types: track.types ?? track.meta?.qualitys ?? [],
      _types: track._types ?? track.meta?._qualitys ?? {},
      typeUrl: {},
    }
    const hash = track.hash ?? track.meta?.hash
    if (hash) musicInfo.hash = hash
    const strMediaMid = track.strMediaMid ?? track.meta?.strMediaMid
    if (strMediaMid) musicInfo.strMediaMid = strMediaMid
    const albumMid = track.albumMid ?? track.meta?.albumMid
    if (albumMid) musicInfo.albumMid = albumMid
    const songId = track.songId ?? track.meta?.id
    if (songId != null && songId !== '') musicInfo.songId = songId
    const copyrightId = track.copyrightId ?? track.meta?.copyrightId
    if (copyrightId) musicInfo.copyrightId = copyrightId

    const info = {
      type: quality,
      musicInfo,
    }
    const timeout = Math.min(Math.max(Number(timeoutMs) || 10000, 1), 15000)
    const result = await Promise.race([
      Promise.resolve(runtime.requestHandler({ source, action: 'musicUrl', info })),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('音源请求超时')), timeout)),
    ])
    const url = typeof result === 'string' ? result : (result as { url?: unknown })?.url
    if (typeof url !== 'string' || !/^https?:\/\/[^\s]+$/i.test(url)) throw new Error('音源返回了无效播放地址')
    return url
  }

  async testApi(record: UserApiRecord): Promise<{ ok: boolean; message: string; source?: string; url?: string }> {
    const loaded = await this.ensureLoaded(record)
    const tests: Array<{ source: string; track: Track }> = [
      { source: 'tx', track: { id: '0039MnYb0qxYhV', songmid: '0039MnYb0qxYhV', strMediaMid: '0039MnYb0qxYhV', source: 'tx', name: '晴天', singer: '周杰伦' } },
      { source: 'wy', track: { id: '186016', songmid: 186016, songId: 186016, source: 'wy', name: '晴天', singer: '周杰伦' } },
      { source: 'kw', track: { id: '228908', songmid: '228908', source: 'kw', name: '晴天', singer: '周杰伦' } },
      { source: 'kg', track: { id: '20505418', songmid: '20505418', hash: 'B3A52A7A958BF0AED0EBFBA2E9A818B7', source: 'kg', name: '晴天', singer: '周杰伦' } },
      { source: 'mg', track: { id: '3790007', songmid: '3790007', copyrightId: '60054701923', source: 'mg', name: '晴天', singer: '周杰伦' } },
    ]
    for (const test of tests) {
      if (!loaded.runtime?.sources?.[test.source]?.actions.includes('musicUrl')) continue
      const qualities = loaded.runtime.sources[test.source].qualitys
      for (const quality of qualities.length ? qualities : ['320k']) {
        try {
          const url = await this.requestMusicUrl(record.id, test.source, test.track, quality)
          try {
            const referer = test.source === 'tx'
              ? 'https://y.qq.com/'
              : test.source === 'wy'
                ? 'https://music.163.com/'
                : test.source === 'kw'
                  ? 'https://www.kuwo.cn/'
                  : test.source === 'kg'
                    ? 'https://www.kugou.com/'
                    : 'https://music.migu.cn/'
            const probe = await fetch(url, {
              method: 'GET',
              headers: { range: 'bytes=0-1', referer, 'user-agent': 'Mozilla/5.0' },
              redirect: 'follow',
              signal: AbortSignal.timeout(5000),
            })
            const ct = probe.headers.get('content-type')?.toLowerCase() ?? ''
            void probe.body?.cancel().catch(() => undefined)
            if (probe.status >= 200 && probe.status <= 206 && !ct.includes('text/html') && !ct.includes('application/json')) {
              return { ok: true, message: `音源测试成功（${test.source} · ${quality}，音频流可达）`, source: test.source, url }
            }
          } catch {
            // 音频流不可达时记录并继续尝试其他平台/音质
          }
        } catch {
          // 依次尝试声明的音质与平台。
        }
      }
    }
    return { ok: false, message: '未能从该音源获取测试歌曲播放地址' }
  }

  private async waitForInit(runtime: RuntimeState): Promise<void> {
    if (runtime.initialized) return
    await Promise.race([
      runtime.initPromise,
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('音源初始化超时（8 秒）')), 8000)),
    ])
  }

  private runtimeRecord(runtime: RuntimeState): UserApiRecord {
    return {
      ...runtime.record,
      runtime: { id: runtime.record.id, status: runtime.status, message: runtime.message, sources: runtime.sources },
    }
  }
}

export async function runScript(script: string, event: string, data: unknown): Promise<unknown> {
  const manager = new UserApiManager()
  const record = parseScriptMetadata(script)
  await manager.ensureLoaded(record)
  if (event === 'request') return manager.requestMusicUrl(record.id, String((data as { source?: string })?.source ?? 'tx'), data as Track, String((data as { quality?: string })?.quality ?? '320k'))
  return undefined
}
