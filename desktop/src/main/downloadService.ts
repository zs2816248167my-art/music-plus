import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { createWriteStream, existsSync, mkdirSync, statSync, unlinkSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { Readable } from 'node:stream'
import type { AudioQuality, DownloadRecord, Track } from '../shared/ipcTypes'
import type { JsonStorage } from './storage'
import type { MusicService } from './musicService'

export function sanitizeFileName(name: string): string {
  const safe = String(name || '未命名歌曲')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/[. ]+$/g, '')
    .trim()
  return (safe || '未命名歌曲').slice(0, 180)
}

const defaultDownloadDir = (): string => {
  try { return join(app.getPath('music'), 'MUSIC++') } catch { return join(process.cwd(), '.music-plus-downloads') }
}

const extensionFor = (contentType: string, url: string, quality: string): string => {
  const type = contentType.toLowerCase()
  if (type.includes('flac')) return '.flac'
  if (type.includes('mp4') || type.includes('m4a') || type.includes('aac')) return '.m4a'
  if (type.includes('mpeg') || type.includes('mp3')) return '.mp3'
  const ext = extname(new URL(url).pathname).toLowerCase()
  if (['.flac', '.mp3', '.m4a'].includes(ext)) return ext
  return quality.includes('flac') ? '.flac' : '.mp3'
}

type ProgressListener = (records: DownloadRecord[]) => void

export class DownloadService {
  private readonly controllers = new Map<string, AbortController>()
  private readonly listeners = new Set<ProgressListener>()
  private lastEmitAt = 0
  private emitTimer: ReturnType<typeof setTimeout> | null = null

  constructor(private readonly store: JsonStorage, private readonly musicService: MusicService, private readonly notifyWindow?: (records: DownloadRecord[]) => void) {
    const records = this.store.get().downloads ?? []
    const repaired = records.map(record => record.status === 'downloading' ? { ...record, status: 'failed' as const, error: '应用退出时下载未完成' } : record)
    if (JSON.stringify(records) !== JSON.stringify(repaired)) this.store.set('downloads', repaired)
  }

  list(): DownloadRecord[] { return this.store.get().downloads ?? [] }

  onProgress(listener: ProgressListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  async start(track: Track, quality: AudioQuality = this.store.get().setting.playQuality): Promise<DownloadRecord> {
    const id = randomUUID()
    const dir = this.store.get().setting.downloadDir || defaultDownloadDir()
    mkdirSync(dir, { recursive: true })
    const baseName = sanitizeFileName(`${track.name} - ${track.singer}`)
    const record: DownloadRecord = { id, track: structuredClone(track), filePath: join(dir, baseName), quality, size: 0, receivedBytes: 0, status: 'downloading', progress: 0, createdAt: Date.now() }
    this.save([record, ...this.list()])
    void this.download(record).catch(error => this.fail(record.id, error instanceof Error ? error.message : String(error)))
    return structuredClone(record)
  }

  async cancel(id: string): Promise<DownloadRecord[]> {
    this.controllers.get(id)?.abort()
    const records = this.list().map(record => record.id === id && record.status === 'downloading' ? { ...record, status: 'canceled' as const } : record)
    this.save(records)
    return records
  }

  async remove(id: string, deleteFile = false): Promise<DownloadRecord[]> {
    const record = this.list().find(item => item.id === id)
    this.controllers.get(id)?.abort()
    this.controllers.delete(id)
    if (deleteFile && record?.filePath && existsSync(record.filePath)) {
      try { unlinkSync(record.filePath) } catch { /* 文件可能仍被系统占用 */ }
    }
    const records = this.list().filter(item => item.id !== id)
    this.save(records)
    return records
  }

  private async download(record: DownloadRecord): Promise<void> {
    const controller = new AbortController()
    this.controllers.set(record.id, controller)
    let filePath = record.filePath
    try {
      const resolved = await this.musicService.resolve(record.track, { quality: record.quality as AudioQuality })
      const response = await fetch(resolved.rawUrl, { signal: controller.signal, headers: { 'user-agent': 'MUSIC++ Desktop' } })
      if (!response.ok || !response.body) throw new Error(`下载请求失败（${response.status}）`)
      const total = Number(response.headers.get('content-length') ?? 0)
      const extension = extensionFor(response.headers.get('content-type') ?? '', resolved.rawUrl, record.quality)
      if (!filePath.toLowerCase().endsWith(extension)) filePath += extension
      const next = this.list().map(item => item.id === record.id ? { ...item, filePath, size: total } : item)
      this.save(next)
      const output = createWriteStream(filePath)
      const input = Readable.fromWeb(response.body as any)
      let received = 0
      input.on('data', (chunk: Buffer) => {
        received += chunk.length
        const progress = total > 0 ? Math.min(1, received / total) : 0
        this.update(record.id, { receivedBytes: received, size: total, progress })
      })
      await new Promise<void>((resolve, reject) => {
        input.once('error', reject)
        output.once('error', reject)
        output.once('finish', resolve)
        input.pipe(output)
      })
      if (controller.signal.aborted) return
      this.update(record.id, { status: 'completed', receivedBytes: received, size: total || received, progress: 1 })
    } catch (error) {
      if (controller.signal.aborted) {
        this.update(record.id, { status: 'canceled' })
        return
      }
      throw error
    } finally {
      this.controllers.delete(record.id)
    }
  }

  private fail(id: string, error: string): void { this.update(id, { status: 'failed', error }) }

  private update(id: string, patch: Partial<DownloadRecord>): void {
    const records = this.list().map(record => record.id === id ? { ...record, ...patch } : record)
    this.save(records)
  }

  private save(records: DownloadRecord[]): void {
    this.store.set('downloads', records)
    const now = Date.now()
    if (now - this.lastEmitAt < 120 && !this.emitTimer) {
      this.emitTimer = setTimeout(() => { this.emitTimer = null; this.emit(records) }, 120)
      return
    }
    this.emit(records)
  }

  private emit(records: DownloadRecord[]): void {
    this.lastEmitAt = Date.now()
    const snapshot = structuredClone(records)
    this.notifyWindow?.(snapshot)
    for (const listener of this.listeners) listener(snapshot)
  }
}
