export interface MemoryLruLoadOptions {
  ttlMs?: number
  staleWhileRevalidateMs?: number
}

interface CacheEntry<Value> {
  value: Value
  expiresAt: number
  staleUntil: number
}

/** 轻量内存 LRU，适合短生命周期的网络结果与请求合并。 */
export class MemoryLru<Value> {
  private readonly entries = new Map<string, CacheEntry<Value>>()
  private readonly pending = new Map<string, Promise<Value>>()

  constructor(private readonly maxEntries = 80, private readonly defaultTtlMs = 180_000, private readonly defaultStaleWhileRevalidateMs = 0) {}

  private touch(key: string, entry: CacheEntry<Value>) {
    this.entries.delete(key)
    this.entries.set(key, entry)
  }

  private trim() {
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value
      if (oldest == null) return
      this.entries.delete(oldest)
    }
  }

  private async load(key: string, loader: () => Value | PromiseLike<Value>, options: MemoryLruLoadOptions) {
    const pending = this.pending.get(key)
    if (pending) return pending

    const ttlMs = options.ttlMs ?? this.defaultTtlMs
    const staleWhileRevalidateMs = options.staleWhileRevalidateMs ?? this.defaultStaleWhileRevalidateMs
    const request = Promise.resolve().then(loader).then(value => {
      const now = Date.now()
      this.entries.set(key, {
        value,
        expiresAt: now + ttlMs,
        staleUntil: now + ttlMs + staleWhileRevalidateMs,
      })
      this.touch(key, this.entries.get(key)!)
      this.trim()
      return value
    }).finally(() => {
      if (this.pending.get(key) === request) this.pending.delete(key)
    })
    this.pending.set(key, request)
    return request
  }

  async getOrLoad(key: string, loader: () => Value | PromiseLike<Value>, options: MemoryLruLoadOptions = {}): Promise<Value> {
    const now = Date.now()
    const entry = this.entries.get(key)
    if (entry) {
      if (entry.expiresAt > now) {
        this.touch(key, entry)
        return Promise.resolve(entry.value)
      }
      if (entry.staleUntil > now) {
        this.touch(key, entry)
        void this.load(key, loader, options).catch(() => {})
        return Promise.resolve(entry.value)
      }
      this.entries.delete(key)
    }
    return this.load(key, loader, options)
  }

  clear() {
    this.entries.clear()
  }
}

