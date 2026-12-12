import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { existsSync, statSync, createReadStream } from 'node:fs'
import { mkdir, readFile, readdir, stat, unlink, utimes, writeFile } from 'node:fs/promises'
import { basename, extname, join, resolve } from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { Readable } from 'node:stream'

const AUDIO_MIME: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
  '.wma': 'audio/x-ms-wma',
}

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36'
const PREROLL_TTL_MS = 15 * 60 * 1000
const PREROLL_MAX_ENTRIES = 32
const PREROLL_MAX_BYTES = 16 * 1024 * 1024
const DEFAULT_PREROLL_BYTES = 320 * 1024
const IMAGE_L1_MAX_ENTRIES = 256
const IMAGE_L1_MAX_BYTES = 32 * 1024 * 1024
const IMAGE_L2_MAX_BYTES = 100 * 1024 * 1024
const IMAGE_CACHE_CONTROL = 'public, max-age=604800, immutable'

type ImageCacheEntry = { buffer: Buffer; contentType: string; lastUsedAt: number }
type ImageDiskMeta = { url: string; contentType: string; fileName: string; size: number; lastUsedAt: number }

const json = (res: ServerResponse, status: number, message: string): void => {
  if (res.headersSent) return
  const body = JSON.stringify({ error: message })
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body) })
  res.end(body)
}

const isPrivateHost = (hostname: string): boolean => {
  const value = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (value === 'localhost' || value.endsWith('.localhost') || value.endsWith('.local') || value === '::1') return true
  const ipv4 = value.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (!ipv4) return false
  const [a, b] = ipv4.slice(1, 3).map(Number)
  return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || a === 0
}

const platformHeaders = (hostname: string): Record<string, string> => {
  const host = hostname.toLowerCase()
  const referer = host.includes('kuwo') || host.includes('kwcdn')
    ? 'https://www.kuwo.cn/'
    : host.includes('kugou') || host.includes('kgimg')
      ? 'https://www.kugou.com/'
      : host.includes('qq.com') || host.includes('gtimg')
        ? 'https://y.qq.com/'
        : host.includes('migu')
          ? 'https://music.migu.cn/'
          : host.includes('163.com') || host.includes('126.net')
            ? 'https://music.163.com/'
            : ''
  return referer
    ? { 'user-agent': USER_AGENT, referer, origin: new URL(referer).origin }
    : { 'user-agent': USER_AGENT }
}

const parseRange = (value: string | undefined, size: number): { start: number; end: number } | null => {
  if (!value) return null
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value.trim())
  if (!match) return null
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2] || 0))
  const end = match[2] ? Number(match[2]) : size - 1
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || start >= size) return null
  return { start, end: Math.min(end, size - 1) }
}

export class AudioProxy {
  private readonly server: Server
  private readonly localFiles = new Map<string, string>()
  private readonly prerollCache = new Map<string, { buffer: Buffer; contentType: string; totalSize: number; expiresAt: number; lastUsedAt: number }>()
  private readonly prerollInFlight = new Map<string, Promise<{ contentType: string; totalSize: number; cachedBytes: number; cacheHit: boolean }>>()
  private readonly imageCache = new Map<string, ImageCacheEntry>()
  private readonly imageInFlight = new Map<string, Promise<ImageCacheEntry>>()
  private readonly imageCacheDir?: string
  private imageCacheBytes = 0
  private origin = ''

  constructor(cacheDir?: string) {
    this.imageCacheDir = cacheDir
    this.server = createServer((req, res) => {
      res.setHeader('access-control-allow-origin', '*')
      res.setHeader('access-control-allow-headers', 'range, content-type')
      res.setHeader('access-control-expose-headers', 'content-range, content-length, accept-ranges')
      if (req.method === 'OPTIONS') {
        res.writeHead(204)
        res.end()
        return
      }
      void this.handle(req, res)
    })
  }

  async start(): Promise<void> {
    if (this.origin) return
    await new Promise<void>((resolveStart, reject) => {
      const onError = (error: Error): void => { this.server.off('error', onError); reject(error) }
      this.server.once('error', onError)
      this.server.listen(0, '127.0.0.1', () => { this.server.off('error', onError); resolveStart() })
    })
    const address = this.server.address()
    if (!address || typeof address === 'string') throw new Error('音频代理启动失败')
    this.origin = `http://127.0.0.1:${address.port}`
  }

  registerLocalFile(filePath: string): string {
    if (!this.origin) throw new Error('音频代理尚未启动')
    const absolutePath = resolve(filePath)
    const extension = extname(absolutePath).toLowerCase()
    if (!existsSync(absolutePath) || !statSync(absolutePath).isFile()) throw new Error('本地音频文件不存在')
    if (!AUDIO_MIME[extension]) throw new Error(`不支持的音频格式：${extension || '未知'}`)
    const token = randomBytes(24).toString('base64url')
    this.localFiles.set(token, absolutePath)
    return `${this.origin}/local?token=${encodeURIComponent(token)}`
  }

  wrapAudio(url: string): string {
    if (/^https?:\/\/127\.0\.0\.1(?::\d+)?\//i.test(url) || /^https?:\/\/localhost(?::\d+)?\//i.test(url)) return url
    return `${this.origin}/audio?url=${encodeURIComponent(url)}`
  }

  wrapImage(url: string): string {
    return `${this.origin}/image?url=${encodeURIComponent(url)}`
  }

  wrap(url: string): string {
    return this.wrapAudio(url)
  }

  close(): void {
    this.localFiles.clear()
    this.clearPrerollCache()
    this.imageCache.clear()
    this.imageInFlight.clear()
    this.imageCacheBytes = 0
    if (this.server.listening) this.server.close()
  }

  hasPreroll(url: string): boolean {
    const cached = this.getPreroll(url)
    return Boolean(cached)
  }

  clearPrerollCache(): void {
    this.prerollCache.clear()
    this.prerollInFlight.clear()
  }

  async prefetchAndVerify(url: string, options?: { prerollBytes?: number; timeoutMs?: number }): Promise<{ contentType: string; totalSize: number; cachedBytes: number; cacheHit: boolean }> {
    const cached = this.getPreroll(url)
    if (cached) return { contentType: cached.contentType, totalSize: cached.totalSize, cachedBytes: cached.buffer.length, cacheHit: true }
    const existing = this.prerollInFlight.get(url)
    if (existing) return existing
    const prerollBytes = Math.max(1, Math.min(Number(options?.prerollBytes ?? DEFAULT_PREROLL_BYTES), PREROLL_MAX_BYTES))
    const timeoutMs = Math.max(100, Number(options?.timeoutMs ?? 6000))
    const task = this.prefetchRemote(url, prerollBytes, timeoutMs)
    this.prerollInFlight.set(url, task)
    try {
      return await task
    } finally {
      if (this.prerollInFlight.get(url) === task) this.prerollInFlight.delete(url)
    }
  }

  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const incoming = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`)
      if (incoming.pathname === '/local') return this.handleLocal(req, res, incoming.searchParams.get('token'))
      if (incoming.pathname === '/audio') return await this.handleAudio(req, res, incoming.searchParams.get('url'))
      if (incoming.pathname === '/image') return await this.handleImage(res, incoming.searchParams.get('url'))
      json(res, 404, '代理路径不存在')
    } catch (error) {
      if (!res.destroyed && !res.writableEnded) {
        json(res, 502, error instanceof Error ? error.message : '代理请求失败')
      }
    }
  }

  private handleLocal(req: IncomingMessage, res: ServerResponse, token: string | null): void {
    if (!token) return json(res, 400, '缺少本地文件 token')
    const filePath = this.localFiles.get(token)
    if (!filePath || !existsSync(filePath)) return json(res, 404, '本地音频不存在')
    const stats = statSync(filePath)
    const mime = AUDIO_MIME[extname(filePath).toLowerCase()]
    const range = parseRange(req.headers.range, stats.size)
    if (req.headers.range && !range) {
      res.writeHead(416, { 'content-range': `bytes */${stats.size}`, 'accept-ranges': 'bytes' })
      res.end()
      return
    }
    const pipeLocal = (stream: ReturnType<typeof createReadStream>): void => {
      const cleanup = (): void => {
        if (!stream.destroyed) stream.destroy()
      }
      req.once('close', cleanup)
      res.once('close', cleanup)
      stream.once('error', () => {
        if (!res.destroyed && !res.writableEnded) res.end()
      })
      stream.once('end', () => {
        req.off('close', cleanup)
        res.off('close', cleanup)
      })
      stream.pipe(res)
    }
    const headers: Record<string, string | number> = { 'content-type': mime, 'accept-ranges': 'bytes' }
    if (!range) {
      headers['content-length'] = stats.size
      res.writeHead(200, headers)
      pipeLocal(createReadStream(filePath))
      return
    }
    headers['content-length'] = range.end - range.start + 1
    headers['content-range'] = `bytes ${range.start}-${range.end}/${stats.size}`
    res.writeHead(206, headers)
    pipeLocal(createReadStream(filePath, { start: range.start, end: range.end }))
  }

  private async handleAudio(req: IncomingMessage, res: ServerResponse, target: string | null): Promise<void> {
    if (!target) return json(res, 400, '缺少音频地址')
    let parsed: URL
    try { parsed = new URL(target) } catch { return json(res, 400, '音频地址无效') }
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || isPrivateHost(parsed.hostname)) return json(res, 400, '音频地址被安全策略拒绝')
    const cached = this.getPreroll(target)
    const rangeHeader = req.headers.range
    const totalSize = cached?.totalSize ?? 0
    const range = rangeHeader && totalSize > 0 ? parseRange(rangeHeader, totalSize) : null
    const rawRange = rangeHeader ? /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim()) : null
    if (rangeHeader && totalSize > 0 && !range) {
      res.writeHead(416, { 'content-range': `bytes */${totalSize}`, 'accept-ranges': 'bytes' })
      res.end()
      return
    }
    const start = range?.start ?? (rawRange?.[1] ? Number(rawRange[1]) : 0)
    const end = range?.end ?? (rawRange?.[2] ? Number(rawRange[2]) : (totalSize > 0 ? totalSize - 1 : -1))
    if (cached && start < cached.buffer.length) {
      const fullyCached = end >= 0 && end < cached.buffer.length
      if (fullyCached || (totalSize > 0 && cached.buffer.length >= totalSize)) {
        const body = cached.buffer.subarray(start, end >= 0 ? end + 1 : cached.buffer.length)
        const headers: Record<string, string | number> = { 'content-type': cached.contentType, 'accept-ranges': 'bytes', 'content-length': body.length }
        if (rangeHeader) headers['content-range'] = `bytes ${start}-${start + body.length - 1}/${totalSize}`
        res.writeHead(rangeHeader ? 206 : 200, headers)
        res.end(body)
        return
      }
      const continuationEnd = end >= 0 ? end : undefined
      const responseHeaders: Record<string, string | number> = { 'content-type': cached.contentType, 'accept-ranges': 'bytes' }
      if (rangeHeader && continuationEnd !== undefined && totalSize > 0) {
        responseHeaders['content-length'] = continuationEnd - start + 1
        responseHeaders['content-range'] = `bytes ${start}-${continuationEnd}/${totalSize}`
      } else if (!rangeHeader && totalSize > 0) {
        responseHeaders['content-length'] = totalSize
      }
      res.writeHead(rangeHeader ? 206 : 200, responseHeaders)
      res.write(cached.buffer.subarray(start))
      try {
        await this.pipeRemote(req, res, parsed, `bytes=${cached.buffer.length}-${continuationEnd ?? ''}`, cached.buffer.length, cached.contentType)
      } catch {
        if (!res.destroyed && !res.writableEnded) res.end()
      }
      return
    }

    await this.pipeRemote(req, res, parsed, rangeHeader, 0)
  }

  private getPreroll(url: string): { buffer: Buffer; contentType: string; totalSize: number; expiresAt: number; lastUsedAt: number } | null {
    const cached = this.prerollCache.get(url)
    if (!cached) return null
    if (cached.expiresAt <= Date.now()) {
      this.prerollCache.delete(url)
      return null
    }
    cached.lastUsedAt = Date.now()
    return cached
  }

  private async prefetchRemote(url: string, prerollBytes: number, timeoutMs: number): Promise<{ contentType: string; totalSize: number; cachedBytes: number; cacheHit: boolean }> {
    let parsed: URL
    try { parsed = new URL(url) } catch { throw new Error('音频地址无效') }
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || isPrivateHost(parsed.hostname)) throw new Error('音频地址被安全策略拒绝')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new Error('上游音频连接超时')), timeoutMs)
    let response: Response
    try {
      response = await fetch(parsed, { method: 'GET', headers: { ...platformHeaders(parsed.hostname), range: `bytes=0-${prerollBytes - 1}` }, redirect: 'follow', signal: controller.signal })
    } finally {
      clearTimeout(timer)
    }
    if (response.url && isPrivateHost(new URL(response.url).hostname)) {
      void response.body?.cancel().catch(() => undefined)
      throw new Error('上游重定向到内网地址，已拒绝')
    }
    const contentType = response.headers.get('content-type')?.toLowerCase() || 'audio/mpeg'
    if ((response.status !== 200 && response.status !== 206) || contentType.includes('text/html') || contentType.includes('application/json')) {
      void response.body?.cancel().catch(() => undefined)
      throw new Error(`上游音频响应无效（HTTP ${response.status}，${contentType}）`)
    }
    const contentRange = response.headers.get('content-range') ?? ''
    const totalSize = Number(/\/(\d+)$/.exec(contentRange)?.[1] ?? response.headers.get('content-length') ?? 0)
    if (totalSize > 0 && totalSize < 40960) {
      void response.body?.cancel().catch(() => undefined)
      throw new Error('上游返回过短占位流')
    }
    const chunks: Buffer[] = []
    let size = 0
    if (response.body) {
      const reader = response.body.getReader()
      try {
        while (size < prerollBytes) {
          const next = await reader.read()
          if (next.done) break
          const chunk = Buffer.from(next.value)
          const take = Math.min(chunk.length, prerollBytes - size)
          if (take > 0) {
            chunks.push(chunk.subarray(0, take))
            size += take
          }
          if (size >= prerollBytes) {
            await reader.cancel().catch(() => undefined)
            break
          }
        }
      } finally {
        reader.releaseLock()
      }
    }
    if (size < 1) throw new Error('上游未返回音频数据')
    const buffer = Buffer.concat(chunks, size)
    this.prerollCache.set(url, { buffer, contentType, totalSize, expiresAt: Date.now() + PREROLL_TTL_MS, lastUsedAt: Date.now() })
    this.evictPrerollCache()
    return { contentType, totalSize, cachedBytes: buffer.length, cacheHit: false }
  }

  private evictPrerollCache(): void {
    let total = [...this.prerollCache.values()].reduce((sum, item) => sum + item.buffer.length, 0)
    while (this.prerollCache.size > PREROLL_MAX_ENTRIES || total > PREROLL_MAX_BYTES) {
      const oldest = [...this.prerollCache.entries()].sort((a, b) => a[1].lastUsedAt - b[1].lastUsedAt)[0]
      if (!oldest) break
      total -= oldest[1].buffer.length
      this.prerollCache.delete(oldest[0])
    }
  }

  private async pipeRemote(req: IncomingMessage, res: ServerResponse, parsed: URL, range: string | undefined, skipBytes = 0, fallbackContentType = 'audio/mpeg'): Promise<void> {
    const headers = platformHeaders(parsed.hostname)
    if (range) headers.range = range
    const controller = new AbortController()
    const connectTimeout = setTimeout(() => controller.abort(new Error('上游音频连接超时')), 20000)
    const abortOnClientClose = (): void => {
      clearTimeout(connectTimeout)
      if (!controller.signal.aborted) controller.abort()
    }
    req.once('close', abortOnClientClose)
    let upstream: Response
    try {
      upstream = await fetch(parsed, { headers, redirect: 'follow', signal: controller.signal })
    } finally {
      clearTimeout(connectTimeout)
      req.off('close', abortOnClientClose)
    }
    if (upstream.url && isPrivateHost(new URL(upstream.url).hostname)) {
      void upstream.body?.cancel().catch(() => undefined)
      if (!res.headersSent) json(res, 502, '上游重定向到内网地址，已拒绝')
      return
    }
    const contentType = upstream.headers.get('content-type')?.toLowerCase() || fallbackContentType
    if ((upstream.status !== 200 && upstream.status !== 206) || contentType.includes('text/html') || contentType.includes('application/json')) {
      void upstream.body?.cancel().catch(() => undefined)
      if (!res.headersSent) json(res, 502, `上游音频响应无效（HTTP ${upstream.status}，${contentType}）`)
      else if (!res.writableEnded) res.end()
      return
    }
    if (!res.headersSent) {
      const responseHeaders: Record<string, string> = { 'content-type': contentType, 'accept-ranges': upstream.headers.get('accept-ranges') ?? 'bytes' }
      for (const name of ['content-length', 'content-range', 'etag', 'last-modified']) {
        const value = upstream.headers.get(name)
        if (value) responseHeaders[name] = value
      }
      res.writeHead(upstream.status === 206 ? 206 : 200, responseHeaders)
    }
    if (!upstream.body) {
      if (!res.writableEnded) res.end()
      return
    }
    const stream = Readable.fromWeb(upstream.body as any)
    let remainingSkip = upstream.status === 200 && skipBytes > 0 ? skipBytes : 0
    let cleaned = false
    const close = (): void => {
      if (cleaned) return
      cleaned = true
      req.off('close', close)
      res.off('close', close)
      if (!stream.destroyed) stream.destroy()
      if (!controller.signal.aborted) controller.abort()
    }
    const writeChunk = (data: Buffer): void => {
      if (res.destroyed || res.writableEnded) return
      if (!res.write(data)) {
        stream.pause()
        res.once('drain', () => {
          if (!cleaned && !stream.destroyed) stream.resume()
        })
      }
    }
    stream.on('data', (chunk: Buffer) => {
      if (res.destroyed || res.writableEnded) return
      if (remainingSkip > 0) {
        if (chunk.length <= remainingSkip) {
          remainingSkip -= chunk.length
          return
        }
        const offset = remainingSkip
        remainingSkip = 0
        writeChunk(chunk.subarray(offset))
        return
      }
      writeChunk(chunk)
    })
    stream.on('error', () => {
      close()
      if (!res.destroyed && !res.writableEnded) res.end()
    })
    res.once('error', close)
    req.once('close', close)
    res.once('close', close)
    stream.once('end', () => {
      req.off('close', close)
      res.off('close', close)
      if (!res.writableEnded && !res.destroyed) res.end()
    })
  }

  private async handleImage(res: ServerResponse, target: string | null): Promise<void> {
    if (!target) return json(res, 400, '缺少图片地址')
    let parsed: URL
    try { parsed = new URL(target) } catch { return json(res, 404, '图片地址无效') }
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || isPrivateHost(parsed.hostname)) return json(res, 404, '图片地址被拒绝')
    const cached = this.getImageMemory(target)
    if (cached) return this.sendImage(res, cached)
    let task = this.imageInFlight.get(target)
    if (!task) {
      task = this.loadImage(target, parsed)
      this.imageInFlight.set(target, task)
    }
    try {
      const image = await task
      this.setImageMemory(target, image)
      this.sendImage(res, image)
    } catch {
      json(res, 404, '图片加载失败')
    } finally {
      if (this.imageInFlight.get(target) === task) this.imageInFlight.delete(target)
    }
  }

  private async loadImage(target: string, parsed: URL): Promise<ImageCacheEntry> {
    const disk = await this.readImageDisk(target)
    if (disk) return disk
    const upstream = await fetch(parsed, { headers: platformHeaders(parsed.hostname), redirect: 'follow', signal: AbortSignal.timeout(15000) })
    if (upstream.url && isPrivateHost(new URL(upstream.url).hostname)) {
      void upstream.body?.cancel().catch(() => undefined)
      throw new Error('图片重定向到内网地址，已拒绝')
    }
    const contentType = upstream.headers.get('content-type')?.toLowerCase() ?? ''
    if (!upstream.ok || !contentType.startsWith('image/')) {
      void upstream.body?.cancel().catch(() => undefined)
      throw new Error('图片加载失败')
    }
    const image = { buffer: Buffer.from(await upstream.arrayBuffer()), contentType, lastUsedAt: Date.now() }
    void this.writeImageDisk(target, image).catch(() => undefined)
    return image
  }

  private getImageMemory(url: string): ImageCacheEntry | null {
    const cached = this.imageCache.get(url)
    if (!cached) return null
    cached.lastUsedAt = Date.now()
    this.imageCache.delete(url)
    this.imageCache.set(url, cached)
    return cached
  }

  private setImageMemory(url: string, image: ImageCacheEntry): void {
    const previous = this.imageCache.get(url)
    if (previous) this.imageCacheBytes -= previous.buffer.length
    const entry = { ...image, lastUsedAt: Date.now() }
    this.imageCache.delete(url)
    this.imageCache.set(url, entry)
    this.imageCacheBytes += entry.buffer.length
    while (this.imageCache.size > IMAGE_L1_MAX_ENTRIES || this.imageCacheBytes > IMAGE_L1_MAX_BYTES) {
      const oldest = this.imageCache.entries().next().value as [string, ImageCacheEntry] | undefined
      if (!oldest) break
      this.imageCache.delete(oldest[0])
      this.imageCacheBytes -= oldest[1].buffer.length
    }
  }

  private sendImage(res: ServerResponse, image: ImageCacheEntry): void {
    if (res.headersSent || res.destroyed) return
    res.writeHead(200, { 'content-type': image.contentType, 'content-length': image.buffer.length, 'cache-control': IMAGE_CACHE_CONTROL })
    res.end(image.buffer)
  }

  private imageHash(url: string): string {
    return createHash('sha256').update(url).digest('hex')
  }

  private async readImageDisk(url: string): Promise<ImageCacheEntry | null> {
    if (!this.imageCacheDir) return null
    const hash = this.imageHash(url)
    try {
      const meta = JSON.parse(await readFile(join(this.imageCacheDir, `${hash}.meta.json`), 'utf8')) as ImageDiskMeta
      if (!meta || meta.url !== url || !meta.fileName) return null
      const buffer = await readFile(join(this.imageCacheDir, meta.fileName))
      const image = { buffer, contentType: meta.contentType, lastUsedAt: Date.now() }
      void utimes(join(this.imageCacheDir, `${hash}.meta.json`), new Date(), new Date()).catch(() => undefined)
      return image
    } catch {
      return null
    }
  }

  private async writeImageDisk(url: string, image: ImageCacheEntry): Promise<void> {
    if (!this.imageCacheDir) return
    await mkdir(this.imageCacheDir, { recursive: true })
    const hash = this.imageHash(url)
    const extension = image.contentType.split('/')[1]?.replace(/[^a-z0-9]+/gi, '').slice(0, 8) || 'img'
    const fileName = `${hash}.${extension}`
    const metaPath = join(this.imageCacheDir, `${hash}.meta.json`)
    const dataPath = join(this.imageCacheDir, fileName)
    const meta: ImageDiskMeta = { url, contentType: image.contentType, fileName, size: image.buffer.length, lastUsedAt: Date.now() }
    await writeFile(dataPath, image.buffer)
    await writeFile(metaPath, JSON.stringify(meta), 'utf8')
    void this.evictImageDisk().catch(() => undefined)
  }

  private async evictImageDisk(): Promise<void> {
    if (!this.imageCacheDir) return
    const names = await readdir(this.imageCacheDir)
    const entries: Array<{ metaPath: string; dataPath: string; size: number; lastUsedAt: number }> = []
    for (const name of names) {
      if (!name.endsWith('.meta.json')) continue
      try {
        const metaPath = join(this.imageCacheDir, name)
        const meta = JSON.parse(await readFile(metaPath, 'utf8')) as ImageDiskMeta
        const dataPath = join(this.imageCacheDir, meta.fileName)
        const stats = await stat(dataPath)
        entries.push({ metaPath, dataPath, size: stats.size, lastUsedAt: Math.max(Number(meta.lastUsedAt) || 0, stats.mtimeMs) })
      } catch {
        // 清理损坏元数据时忽略单个文件失败。
      }
    }
    let total = entries.reduce((sum, item) => sum + item.size, 0)
    for (const item of entries.sort((a, b) => a.lastUsedAt - b.lastUsedAt)) {
      if (total <= IMAGE_L2_MAX_BYTES) break
      await unlink(item.dataPath).catch(() => undefined)
      await unlink(item.metaPath).catch(() => undefined)
      total -= item.size
    }
  }
}

export const audioFileName = (filePath: string): string => basename(filePath, extname(filePath))
