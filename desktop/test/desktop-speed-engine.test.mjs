import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Script } from 'node:vm'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const { SourceHealthTracker } = require('../dist/desktop/src/main/sourceHealth.js')
const { AudioDiskCache, buildAudioLogicalKey } = require('../dist/desktop/src/main/audioDiskCache.js')
const { AudioProxy } = require('../dist/desktop/src/main/audioProxy.js')
const { MusicService, normalizeTrack } = require('../dist/desktop/src/main/musicService.js')
const { JsonStorage } = require('../dist/desktop/src/main/storage.js')

const loadTsModule = async (relativeUrl) => {
  const source = await readFile(new URL(relativeUrl, import.meta.url), 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText
  const moduleValue = { exports: {} }
  new Script(`(function (require, module, exports) { ${compiled}\n })`)
    .runInThisContext()(require, moduleValue, moduleValue.exports)
  return moduleValue.exports
}

test('SourceHealthTracker 动态排序、自适应阶梯延迟、不惩罚取消败者且支持磁盘持久化', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'auralis-health-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const persistPath = join(dir, 'source-health.json')
  const tracker = new SourceHealthTracker(persistPath)
  const apis = [
    { id: 'api_slow', builtin: true },
    { id: 'api_fast', builtin: true },
    { id: 'api_mid', builtin: true },
  ]

  // 初始状态保留用户选中源首选权重，默认阶梯延迟 300ms
  assert.equal(tracker.rankApis(apis, 'wy', 'api_slow')[0].id, 'api_slow')
  assert.equal(tracker.getHedgeDelayMs('api_slow', 'wy'), 300)

  // 记录 api_slow 超高延迟（>1200ms）与 api_fast 低延迟（<400ms）
  for (let i = 0; i < 4; i += 1) {
    tracker.recordSuccess('api_slow', 'wy', 2200, 300)
    tracker.recordSuccess('api_fast', 'wy', 90, 40)
    tracker.recordSuccess('api_mid', 'wy', 480, 80)
  }
  const ranked = tracker.rankApis(apis, 'wy', 'api_slow')
  assert.equal(ranked[0].id, 'api_fast')
  assert.equal(tracker.getHedgeDelayMs('api_slow', 'wy'), 150)

  // 被主动取消的竞速败者绝不计为失败
  tracker.recordFailure('api_fast', 'wy', { aborted: true })
  assert.equal(tracker.getRecord('api_fast', 'wy').failureCount, 0)
  assert.equal(tracker.isCoolingDown('api_fast', 'wy'), false)

  // 连续失败 2 次进入 60s 冷却且阶梯延迟归 0ms
  const now = 1_700_000_000_000
  tracker.recordFailure('api_mid', 'wy', { timeout: true }, now)
  assert.equal(tracker.getHedgeDelayMs('api_mid', 'wy', now), 0)
  assert.equal(tracker.isCoolingDown('api_mid', 'wy', now), false)
  tracker.recordFailure('api_mid', 'wy', { timeout: true }, now + 100)
  assert.equal(tracker.isCoolingDown('api_mid', 'wy', now + 200), true)

  // 持久化后重启可恢复延迟画像
  tracker.flushSync()
  const reloaded = new SourceHealthTracker(persistPath)
  assert.ok(reloaded.getEstimatedLatencyMs('api_fast', 'wy') < reloaded.getEstimatedLatencyMs('api_slow', 'wy'))
})

test('AudioDiskCache 支持原子提交、两层键防音质污染、残损拒绝与 LRU 淘汰', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'auralis-disk-cache-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const cache = new AudioDiskCache(dir, { maxBytes: 1024 * 1024 })
  const payloadA = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(600_000 - 3, 0x2a)])
  const payloadB = Buffer.concat([Buffer.from('fLaC'), Buffer.alloc(600_000 - 4, 0x3b)])

  // 残损写入（少写字节）不得提交
  const badKey = buildAudioLogicalKey('wy', 'bad1', '320k', 'api_1')
  const badWriter = cache.createWriter({
    logicalKey: badKey,
    actualSource: 'wy',
    actualId: 'bad1',
    actualQuality: '320k',
    requestedQuality: '320k',
    contentType: 'audio/mpeg',
    apiId: 'api_1',
  })
  badWriter.write(payloadA.subarray(0, 50_000))
  assert.equal(await badWriter.commit(payloadA.length), false)
  assert.equal(cache.getCompleteFile(badKey), null)

  // 正常写入 128k 后不会污染 320k 逻辑键
  const key128 = buildAudioLogicalKey('wy', 'song1', '128k', 'api_1')
  const key320 = buildAudioLogicalKey('wy', 'song1', '320k', 'api_1')
  const writerA = cache.createWriter({
    logicalKey: key128,
    actualSource: 'wy',
    actualId: 'song1',
    actualQuality: '128k',
    requestedQuality: '128k',
    contentType: 'audio/mpeg',
    apiId: 'api_1',
  })
  writerA.write(payloadA)
  assert.equal(await writerA.commit(payloadA.length), true)
  const hitA = cache.getCompleteFile(key128)
  assert.ok(hitA)
  assert.equal(hitA.actualQuality, '128k')
  assert.equal(hitA.totalSize, payloadA.length)
  assert.equal(cache.getCompleteFile(key320), null)

  // 写入超过 1MB 上限的第二个对象触发异步 LRU 淘汰最旧对象
  await new Promise(resolve => setTimeout(resolve, 15))
  const keyB = buildAudioLogicalKey('tx', 'song2', 'flac', 'api_1')
  const writerB = cache.createWriter({
    logicalKey: keyB,
    actualSource: 'tx',
    actualId: 'song2',
    actualQuality: 'flac',
    requestedQuality: 'flac',
    contentType: 'audio/flac',
    apiId: 'api_1',
  })
  writerB.write(payloadB)
  assert.equal(await writerB.commit(payloadB.length), true)
  await new Promise(resolve => setTimeout(resolve, 50))
  const stats = await cache.getStats()
  assert.equal(stats.files, 1)
  assert.equal(stats.bytes, payloadB.length)
  assert.equal(cache.getCompleteFile(key128), null)
  assert.ok(cache.getCompleteFile(keyB))

  const cleared = await cache.clear()
  assert.equal(cleared, payloadB.length)
  assert.deepEqual(await cache.getStats(), { bytes: 0, files: 0 })
})

test('AudioProxy 修复后缀 Range bytes=-4096、流式 24KiB 首包放行共享单连接并落盘 L2，且支持读取空闲超时', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'auralis-proxy-stream-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const diskCache = new AudioDiskCache(dir)
  const payload = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(120_000 - 3)])
  for (let i = 3; i < payload.length; i += 1) payload[i] = i % 251

  const originalFetch = globalThis.fetch
  let upstreamCount = 0
  let releaseSecondHalf
  const secondHalfGate = new Promise(resolve => { releaseSecondHalf = resolve })

  globalThis.fetch = async (input, init = {}) => {
    const url = String(input)
    if (!url.startsWith('https://stream.example.com/')) return originalFetch(input, init)
    if (url.endsWith('/stalled.mp3')) {
      const stalledBody = new ReadableStream({
        start(controller) {
          controller.enqueue(Buffer.concat([Buffer.from('ID3'), Buffer.alloc(4096, 0x11)]))
          // 刻意不再推送后续字节以触发 readIdleTimeoutMs
        },
      })
      return new Response(stalledBody, {
        status: 200,
        headers: { 'content-type': 'audio/mpeg', 'content-length': '120000' },
      })
    }
    upstreamCount += 1
    const body = new ReadableStream({
      async start(controller) {
        controller.enqueue(payload.subarray(0, 32_768))
        await secondHalfGate
        controller.enqueue(payload.subarray(32_768))
        controller.close()
      },
    })
    return new Response(body, {
      status: 200,
      headers: { 'content-type': 'audio/mpeg', 'content-length': String(payload.length) },
    })
  }

  const proxy = new AudioProxy(undefined, diskCache)
  await proxy.start()
  t.after(() => {
    globalThis.fetch = originalFetch
    proxy.close()
  })

  // 1. 验证读取空闲超时拦截慢卡死响应体
  await assert.rejects(
    () => proxy.prefetchAndVerify('https://stream.example.com/stalled.mp3', { mode: 'stream', verifyBytes: 24 * 1024, readIdleTimeoutMs: 500 }),
    /读取空闲超时/,
  )

  // 2. 验证 mode='stream' 在仅收到前 32KiB、后半段尚未到达时即刻放行！
  const rawUrl = 'https://stream.example.com/live-song.mp3'
  const logicalKey = buildAudioLogicalKey('kw', 'live1', '320k', 'api_1')
  const verified = await proxy.prefetchAndVerify(rawUrl, {
    mode: 'stream',
    verifyBytes: 24 * 1024,
    cacheContext: {
      logicalKey,
      actualSource: 'kw',
      actualId: 'live1',
      actualQuality: '320k',
      requestedQuality: '320k',
      apiId: 'api_1',
    },
  })
  assert.equal(verified.cacheHit, false)
  assert.equal(verified.cachedBytes, 32_768)
  assert.equal(upstreamCount, 1)

  // 3. 播放器连接 /audio 直接复用同一条上游连接（不发第 2 次 fetch！）
  const audioPromise = fetch(proxy.wrapAudio(rawUrl), { headers: { range: 'bytes=0-' } })
  releaseSecondHalf()
  const audioResp = await audioPromise
  assert.equal(audioResp.status, 206)
  const received = Buffer.from(await audioResp.arrayBuffer())
  assert.equal(received.length, payload.length)
  assert.deepEqual(received, payload)
  assert.equal(upstreamCount, 1)

  // 4. 流结束后自动原子提交 L2 磁盘缓存，且后缀 Range bytes=-4096 正常返 206
  await new Promise(resolve => setTimeout(resolve, 80))
  const diskHit = diskCache.getCompleteFile(logicalKey)
  assert.ok(diskHit)
  const localUrl = proxy.registerLocalFile(diskHit.filePath)
  const suffixResp = await fetch(localUrl, { headers: { range: 'bytes=-4096' } })
  assert.equal(suffixResp.status, 206)
  assert.equal(suffixResp.headers.get('content-range'), `bytes ${payload.length - 4096}-${payload.length - 1}/${payload.length}`)
  assert.deepEqual(Buffer.from(await suffixResp.arrayBuffer()), payload.subarray(payload.length - 4096))
})

test('MusicService 命中 L2 磁盘缓存零解析秒返、竞速胜出真实 abort 败者、跨平台增量换源不等最慢搜索', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'auralis-service-speed-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const storage = new JsonStorage(dir)
  const diskCache = new AudioDiskCache(join(dir, 'audio'))
  const health = new SourceHealthTracker()
  const proxy = new AudioProxy(undefined, diskCache)
  await proxy.start()
  t.after(() => proxy.close())

  // 场景 A：L2 完整磁盘缓存命中时 0 次调用 requestMusicUrl
  const cachedTrack = normalizeTrack({ id: 'kw_disk_1', songmid: 'disk_1', name: '秒播曲', singer: '歌手A' }, 'kw')
  const logicalKey = buildAudioLogicalKey('kw', 'kw_disk_1', '320k', storage.get().selectedApiId ?? '')
  const diskBuf = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(60_000, 0x44)])
  const writer = diskCache.createWriter({
    logicalKey,
    actualSource: 'kw',
    actualId: 'kw_disk_1',
    actualQuality: '320k',
    requestedQuality: '320k',
    contentType: 'audio/mpeg',
    apiId: 'api_fast',
  })
  writer.write(diskBuf)
  assert.equal(await writer.commit(diskBuf.length), true)

  let apiCalls = 0
  let slowSignalAborted = false
  const manager = {
    getRuntimeList: () => [
      { id: 'api_slow', name: '慢源', enabled: true },
      { id: 'api_fast', name: '快源', enabled: true },
    ],
    ensureLoaded: async record => ({
      ...record,
      runtime: { sources: { kw: { actions: ['musicUrl'], qualitys: ['320k'] }, wy: { actions: ['musicUrl'], qualitys: ['320k'] }, tx: { actions: ['musicUrl'], qualitys: ['320k'] } } },
    }),
    requestMusicUrl: async (id, _source, _track, _quality, opt) => {
      apiCalls += 1
      const signal = typeof opt === 'object' ? opt?.signal : undefined
      if (id === 'api_slow') {
        return await new Promise((resolve, reject) => {
          const timer = setTimeout(() => resolve('https://cdn.example.com/slow.mp3'), 2500)
          signal?.addEventListener('abort', () => {
            slowSignalAborted = true
            clearTimeout(timer)
            const err = new Error('音源请求已取消')
            err.name = 'AbortError'
            reject(err)
          }, { once: true })
        })
      }
      await new Promise(resolve => setTimeout(resolve, 40))
      return 'https://cdn.example.com/fast.mp3'
    },
  }
  proxy.prefetchAndVerify = async () => ({ contentType: 'audio/mpeg', totalSize: 100_000, cachedBytes: 24_576, cacheHit: false, firstByteMs: 12, verifyMs: 20 })

  const service = new MusicService(storage, manager, proxy, undefined, diskCache, health)
  const diskResult = await service.resolve(cachedTrack, { quality: '320k' })
  assert.equal(diskResult.cacheSource, 'disk')
  assert.equal(diskResult.timing.diskHit, true)
  assert.equal(apiCalls, 0)

  // 场景 B：竞速胜出后真实 abort 败者 signal，且慢源不计失败
  storage.patch({ selectedApiId: 'api_slow' })
  const raceTrack = normalizeTrack({ id: 'kw_race_1', songmid: 'race_1', name: '竞速曲', singer: '歌手B' }, 'kw')
  const raceResult = await service.resolve(raceTrack, { quality: '320k' })
  assert.equal(raceResult.rawUrl, 'https://cdn.example.com/fast.mp3')
  assert.equal(raceResult.apiId, 'api_fast')
  assert.equal(slowSignalAborted, true)
  // 竞速败者绝不计失败与冷却，仅温和记录观测慢延迟以优化后续排序
  const slowRec = health.getRecord('api_slow', 'kw')
  assert.equal(slowRec?.failureCount ?? 0, 0)
  assert.equal(slowRec?.consecutiveFailures ?? 0, 0)
  assert.equal(slowRec?.cooldownUntil ?? 0, 0)

  // 场景 C：增量跨平台换源——某平台搜索挂起 2000ms，快平台 20ms 返回后立刻解析胜出
  const crossManager = {
    getRuntimeList: () => [{ id: 'api_fast', name: '快源', enabled: true }],
    ensureLoaded: async record => ({
      ...record,
      runtime: { sources: { wy: { actions: ['musicUrl'], qualitys: ['320k'] }, tx: { actions: ['musicUrl'], qualitys: ['320k'] } } },
    }),
    requestMusicUrl: async (_id, source) => {
      if (source === 'wy') throw new Error('无版权')
      return 'https://cdn.example.com/tx-cross.mp3'
    },
  }
  const crossService = new MusicService(storage, crossManager, proxy, undefined, undefined, new SourceHealthTracker())
  const crossOrigin = normalizeTrack({ id: 'wy_cross_1', songmid: 'cross_1', name: '晴天', singer: '周杰伦', interval: '04:29' }, 'wy')
  const txCandidate = normalizeTrack({ id: 'tx_cross_1', songmid: 'tx_cross_1', name: '晴天', singer: '周杰伦', interval: '04:29' }, 'tx')
  crossService.search = async (_kw, source) => {
    if (source === 'tx') {
      await new Promise(resolve => setTimeout(resolve, 20))
      return { list: [txCandidate], total: 1, page: 1, limit: 30, source: 'tx' }
    }
    await new Promise(resolve => setTimeout(resolve, 2000))
    return { list: [], total: 0, page: 1, limit: 30, source }
  }
  const t0 = performance.now()
  const crossResult = await crossService.resolve(crossOrigin, { quality: '320k' })
  const elapsed = performance.now() - t0
  assert.equal(crossResult.rawUrl, 'https://cdn.example.com/tx-cross.mp3')
  assert.equal(crossResult.switchedFrom, 'wy')
  assert.ok(elapsed < 800, `增量跨源不应等待 2000ms 慢平台，实际耗时 ${elapsed}ms`)
})

test('PrefetchScheduler 优先级抢占、返回 null 仅短冷却 8s、切歌取消低优任务', async () => {
  const { PrefetchScheduler } = await loadTsModule('../src/renderer/ui/prefetchScheduler.ts')
  let now = 10_000
  const calls = []
  const canceled = []
  let failOnce = true
  let releaseLow
  const lowGate = new Promise(resolve => { releaseLow = resolve })
  const scheduler = new PrefetchScheduler(
    {
      prefetch: async (track, options) => {
        calls.push({ id: track.id, depth: options.depth, priority: options.priority })
        if (track.id === 'low_1') {
          await lowGate
          return null
        }
        if (track.id === 'fail_once' && failOnce) {
          failOnce = false
          return null
        }
        return { url: `http://127.0.0.1/audio/${track.id}`, rawUrl: `https://cdn/${track.id}.mp3`, quality: '320k', source: track.source }
      },
      cancelPrefetch: key => { canceled.push(key) },
    },
    { now: () => now, failCooldownMs: 8_000, maxConcurrency: 2 },
  )

  const trackFail = { id: 'fail_once', source: 'kw', name: '失败重试', singer: '歌手' }
  const first = await scheduler.enqueue(trackFail, { quality: '320k', apiId: 'api_1', priority: 'normal', depth: 'full' })
  assert.equal(first, null)
  // 失败后 1 秒内处于 8s 短冷却
  now += 1000
  const blocked = await scheduler.enqueue(trackFail, { quality: '320k', apiId: 'api_1', priority: 'normal', depth: 'full' })
  assert.equal(blocked, null)
  assert.equal(calls.length, 1)
  // 超过 8 秒后恢复允许重试（不会像旧逻辑那样被封锁 12 分钟）
  now += 9000
  const retried = await scheduler.enqueue(trackFail, { quality: '320k', apiId: 'api_1', priority: 'normal', depth: 'full' })
  assert.ok(retried)
  assert.equal(calls.length, 2)

  // 前台点播抢占取消进行中的低优任务
  const lowPromise = scheduler.enqueue({ id: 'low_1', source: 'wy', name: '低优', singer: '歌手' }, { quality: '320k', apiId: 'api_1', priority: 'low', depth: 'light' })
  scheduler.notifyForegroundPlay('kw:active_1:320k:api_1')
  assert.equal(canceled.includes('wy:low_1:320k:api_1'), true)
  releaseLow()
  await lowPromise
})
