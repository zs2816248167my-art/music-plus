import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export interface CachePolicy {
  freshTtlMs: number
  staleTtlMs: number
  refresh?: boolean
  persist?: boolean
}

interface CacheEntry<T> {
  value: T
  storedAt: number
  freshUntil: number
  staleUntil: number
}

interface PersistedCacheEntry {
  value: unknown
  storedAt: number
  freshUntil: number
  staleUntil: number
}

interface SWRCacheOptions {
  maxEntries?: number
  diskPath?: string
}

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object')

export class SWRCache<T> {
  private readonly entries = new Map<string, CacheEntry<T>>()
  private readonly inFlight = new Map<string, Promise<T>>()
  private readonly maxEntries: number
  private readonly diskPath?: string
  private readonly loadPromise: Promise<void>
  private persistTimer: ReturnType<typeof setTimeout> | null = null
  private persistQueue: Promise<void> = Promise.resolve()

  constructor(options: SWRCacheOptions = {}) {
    this.maxEntries = Math.max(1, options.maxEntries ?? 256)
    this.diskPath = options.diskPath
    this.loadPromise = this.loadSnapshot()
  }

  async get(key: string, loader: () => Promise<T>, policy: CachePolicy): Promise<T> {
    await this.loadPromise
    const now = Date.now()
    const cached = this.entries.get(key)
    if (!policy.refresh && cached) {
      this.touch(key, cached)
      if (now < cached.freshUntil) return cached.value
      if (now < cached.staleUntil) {
        this.refresh(key, loader, policy)
        return cached.value
      }
    }
    return this.load(key, loader, policy)
  }

  clear(): void {
    this.entries.clear()
    this.inFlight.clear()
    if (this.persistTimer) clearTimeout(this.persistTimer)
    this.persistTimer = null
  }

  private refresh(key: string, loader: () => Promise<T>, policy: CachePolicy): void {
    if (this.inFlight.has(key)) return
    void this.load(key, loader, { ...policy, refresh: true }).catch(() => undefined)
  }

  private async load(key: string, loader: () => Promise<T>, policy: CachePolicy): Promise<T> {
    const existing = this.inFlight.get(key)
    if (existing) return existing
    const task = loader().then(value => {
      const now = Date.now()
      this.entries.delete(key)
      this.entries.set(key, {
        value,
        storedAt: now,
        freshUntil: now + Math.max(0, policy.freshTtlMs),
        staleUntil: now + Math.max(policy.freshTtlMs, policy.staleTtlMs),
      })
      this.evictMemory()
      if (policy.persist && this.diskPath) this.schedulePersist()
      return value
    })
    this.inFlight.set(key, task)
    try {
      return await task
    } finally {
      if (this.inFlight.get(key) === task) this.inFlight.delete(key)
    }
  }

  private touch(key: string, entry: CacheEntry<T>): void {
    this.entries.delete(key)
    this.entries.set(key, entry)
  }

  private evictMemory(): void {
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value
      if (oldest === undefined) break
      this.entries.delete(oldest)
    }
  }

  private schedulePersist(): void {
    if (!this.diskPath) return
    if (this.persistTimer) clearTimeout(this.persistTimer)
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null
      void this.persist().catch(() => undefined)
    }, 300)
  }

  private async persist(): Promise<void> {
    if (!this.diskPath) return
    const snapshot: Record<string, PersistedCacheEntry> = {}
    for (const [key, entry] of this.entries) snapshot[key] = entry as PersistedCacheEntry
    const payload = JSON.stringify(snapshot)
    const task = this.persistQueue.then(async () => {
      await mkdir(dirname(this.diskPath as string), { recursive: true })
      const temporary = `${this.diskPath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
      try {
        await writeFile(temporary, payload, 'utf8')
        await rename(temporary, this.diskPath as string)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EPERM' && (error as NodeJS.ErrnoException).code !== 'EBUSY') throw error
        await writeFile(this.diskPath as string, payload, 'utf8')
        await unlink(temporary).catch(() => undefined)
      }
    })
    this.persistQueue = task.catch(() => undefined)
    await task
  }

  private async loadSnapshot(): Promise<void> {
    if (!this.diskPath) return
    try {
      const parsed = JSON.parse(await readFile(this.diskPath, 'utf8')) as unknown
      if (!isRecord(parsed)) return
      for (const [key, value] of Object.entries(parsed)) {
        if (!isRecord(value) || typeof value.freshUntil !== 'number' || typeof value.staleUntil !== 'number' || typeof value.storedAt !== 'number') continue
        this.entries.set(key, value as unknown as CacheEntry<T>)
      }
      this.evictMemory()
    } catch {
      // 首次启动或损坏快照均按冷缓存处理。
    }
  }
}
