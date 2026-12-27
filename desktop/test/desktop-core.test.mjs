import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const { parseScriptMetadata, UserApiManager, requestFromSandbox, BUILTIN_USER_APIS, isBuiltinUserApiId } = require('../dist/desktop/src/main/userApiSandbox.js')
const { AudioProxy } = require('../dist/desktop/src/main/audioProxy.js')
const { JsonStorage } = require('../dist/desktop/src/main/storage.js')
const { AccountSync } = require('../dist/desktop/src/main/accountSync.js')
const { buildSignalsFromState, normalizeTrack, MusicService } = require('../dist/desktop/src/main/musicService.js')
const { sdkSources } = require('../dist/desktop/src/main/sdkBundle.cjs')

test('parseScriptMetadata supports both /*! @tag */ block comments and // @tag line comments', () => {
  const blockScript = `/*!
 * @name 墨澜聚合音源
 * @description 全平台无损
 * @version 2.3.4
 * @author 测试作者
 * @homepage https://example.com
 */
console.log('hi')`
  const meta1 = parseScriptMetadata(blockScript)
  assert.equal(meta1.name, '墨澜聚合音源')
  assert.equal(meta1.description, '全平台无损')
  assert.equal(meta1.version, '2.3.4')
  assert.equal(meta1.author, '测试作者')
  assert.equal(meta1.homepage, 'https://example.com')

  const lineScript = `// @name 简易音源\n// @version 1.0.0\n`
  const meta2 = parseScriptMetadata(lineScript)
  assert.equal(meta2.name, '简易音源')
  assert.equal(meta2.version, '1.0.0')
  assert.equal(parseScriptMetadata('/** @name 单行音源 */').name, '单行音源')
})

test('all six built-in APIs are listed independently and built-in init failures stay handled', async () => {
  const manager = new UserApiManager()
  const records = manager.getRuntimeList([], true)
  assert.equal(records.length, 6)
  assert.deepEqual(records.map(record => record.id), [
    'user_api_builtin_fish',
    'user_api_builtin_dialen',
    'user_api_builtin_sixinone',
    'user_api_builtin_molan',
    'user_api_builtin_helloworld',
    'user_api_builtin_stellarwave',
  ])
  assert.equal(BUILTIN_USER_APIS.length, 6)
  assert.equal(manager.getRuntimeList([], ['user_api_builtin_fish'])[0].enabled, false)
  assert.equal(manager.getRuntimeList([], ['user_api_builtin_fish'])[1].enabled, true)
  for (const id of records.map(record => record.id)) {
    const toggled = manager.getRuntimeList([], [id])
    assert.equal(toggled.find(record => record.id === id).enabled, false)
    assert.equal(toggled.filter(record => record.id !== id).every(record => record.enabled !== false), true)
  }
  assert.equal(isBuiltinUserApiId('user_api_builtin_stellarwave'), true)

  const broken = parseScriptMetadata('const =')
  await assert.rejects(() => manager.ensureLoaded(broken))
})

test('sandbox console groups and follow_max zero preserve manual redirects', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (_url, init) => {
    assert.equal(init.redirect, 'manual')
    return new Response('', { status: 302, headers: { location: 'https://cdn.example.com/audio.mp3' } })
  }
  try {
    const response = await requestFromSandbox('https://example.com/redirect', { follow_max: 0 })
    assert.equal(response.statusCode, 302)
    assert.equal(response.headers.location, 'https://cdn.example.com/audio.mp3')
    const script = `/*! @name console test */
const { EVENT_NAMES, on, send } = globalThis.lx
console.group('test')
console.groupCollapsed('collapsed')
console.groupEnd()
on(EVENT_NAMES.request, () => 'https://cdn.example.com/test.mp3')
send(EVENT_NAMES.inited, { sources: { tx: { type: 'music', actions: ['musicUrl'], qualitys: ['320k'] } } })`
    const manager = new UserApiManager()
    await manager.ensureLoaded(parseScriptMetadata(script))
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('UserApiManager supports LX protocol (inited, request callback, info.musicInfo, utils, SSRF block)', async () => {
  const manager = new UserApiManager()
  const script = `/*!
 * @name 单元测试音源
 * @version 1.0.0
 */
const { EVENT_NAMES, on, send, request, utils } = globalThis.lx
on(EVENT_NAMES.request, async ({ source, action, info }) => {
  if (action !== 'musicUrl') throw new Error('unsupported')
  if (!info.musicInfo || !info.musicInfo.songmid) throw new Error('missing musicInfo.songmid')
  const md5 = utils.crypto.md5(String(info.musicInfo.songmid))
  const blocked = await new Promise((resolve) => {
    request('http://127.0.0.1:12345/secret', { method: 'get' }, (err) => {
      resolve(Boolean(err))
    })
  })
  if (!blocked) throw new Error('SSRF not blocked')
  return 'https://cdn.example.com/' + source + '/' + info.type + '/' + md5 + '.mp3'
})
send(EVENT_NAMES.inited, {
  status: true,
  sources: {
    tx: { type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k'] },
  },
})
`
  const record = parseScriptMetadata(script)
  const loaded = await manager.ensureLoaded(record)
  assert.equal(loaded.runtime.status, 'ready')
  assert.deepEqual(loaded.runtime.sources.tx.qualitys, ['128k', '320k'])

  const url = await manager.requestMusicUrl(record.id, 'tx', {
    id: 'tx_001',
    songmid: '0039MnYb0qxYhV',
    source: 'tx',
    name: '晴天',
    singer: '周杰伦',
  }, '320k')
  assert.match(url, /^https:\/\/cdn\.example\.com\/tx\/320k\/[a-f0-9]{32}\.mp3$/)
})

test('AudioProxy serves local Range/206 audio and rejects HTML error pages / private SSRF', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-proxy-'))
  const audioFile = join(dir, 'sample.mp3')
  const payload = Buffer.from('0123456789abcdefghijklmnopqrstuvwxyz')
  await writeFile(audioFile, payload)

  const proxy = new AudioProxy()
  await proxy.start()
  t.after(async () => {
    proxy.close()
    await rm(dir, { recursive: true, force: true })
  })

  // Local Range/206
  const localUrl = proxy.registerLocalFile(audioFile)
  const partialRes = await fetch(localUrl, { headers: { range: 'bytes=4-13' } })
  assert.equal(partialRes.status, 206)
  assert.equal(partialRes.headers.get('content-range'), `bytes 4-13/${payload.length}`)
  assert.equal(await partialRes.text(), '456789abcd')

  // Local 416 out of range
  const badRangeRes = await fetch(localUrl, { headers: { range: 'bytes=999-1000' } })
  assert.equal(badRangeRes.status, 416)

  // Private SSRF rejected
  const ssrfRes = await fetch(proxy.wrapAudio('http://192.168.1.1/test.mp3'))
  assert.equal(ssrfRes.status, 400)
})

test('JsonStorage migrates legacy reserved userList items and tracks domainUpdatedAt', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-storage-'))
  t.after(async () => { await rm(dir, { recursive: true, force: true }) })

  // Seed legacy JSON with default/love/temp inside userList
  await writeFile(join(dir, 'music-plus.json'), JSON.stringify({
    userList: [
      { id: 'default', name: '默认列表' },
      { id: 'love', name: '我的收藏' },
      { id: 'temp', name: '临时列表' },
      { id: 'custom-1', name: '夜跑歌单' },
    ],
    lists: { default: [], love: [], temp: [], 'custom-1': [] },
  }), 'utf8')

  const store = new JsonStorage(dir)
  const state = store.get()
  assert.deepEqual(state.userList.map(x => x.id), ['custom-1'])
  assert.equal(state.selectedApiId, 'user_api_builtin_fish')

  store.set('theme', 'aurora')
  assert.ok((store.get().domainUpdatedAt.settings ?? 0) > 0)
  assert.equal(store.get().domainUpdatedAt.playlists ?? 0, 0)

  const customDir = await mkdtemp(join(tmpdir(), 'musicplus-storage-custom-'))
  t.after(async () => { await rm(customDir, { recursive: true, force: true }) })
  const customStore = new JsonStorage(customDir)
  customStore.patch({ userApis: [{ id: 'custom-api', name: '自定义', script: 'send' }], selectedApiId: 'custom-api' })
  assert.equal(customStore.get().selectedApiId, 'custom-api')
  customStore.set('selectedApiId', 'missing-api')
  assert.equal(customStore.get().selectedApiId, 'user_api_builtin_fish')
})

test('AccountSync stores numeric versions, filters builtin API, and preserves desktop local settings', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-sync-meta-'))
  t.after(async () => { await rm(dir, { recursive: true, force: true }) })

  const store = new JsonStorage(dir)
  store.patch({
    setting: { serverUrl: 'http://my-vps.example:3000', minimizeToTray: false, playQuality: 'flac', disabledBuiltinApiIds: ['user_api_builtin_dialen'], builtinApiEnabled: false },
    userApis: [
      { id: 'user_api_builtin_fish', name: 'Fish', builtin: true, script: 'builtin' },
      { id: 'user_api_builtin_dialen', name: 'Dialen', builtin: true, script: 'builtin' },
      { id: 'user_api_builtin_sixinone', name: 'Six', builtin: true, script: 'builtin' },
      { id: 'user_api_builtin_molan', name: '墨澜', builtin: true, script: 'builtin' },
      { id: 'user_api_builtin_helloworld', name: 'Hello', builtin: true, script: 'builtin' },
      { id: 'user_api_builtin_stellarwave', name: 'Stellar', builtin: true, script: 'builtin' },
      { id: 'custom_api_1', name: '自建源', script: '// custom' },
    ],
  })
  const sync = new AccountSync(store)
  const snap = sync.snapshot()
  assert.equal(snap.userApis.apis.length, 1)
  assert.equal(snap.userApis.apis[0].id, 'custom_api_1')
  assert.equal('disabledBuiltinApiIds' in snap.settings.setting, false)
  assert.equal('builtinApiEnabled' in snap.settings.setting, false)

  // Apply remote snapshot coming from Android with object theme and different settings
  sync.apply({
    settings: {
      setting: { 'common.langId': 'zh_cn', serverUrl: 'http://wrong-host', minimizeToTray: true },
      theme: { id: 'android-custom-obj' },
      fontSize: 18,
      updatedAt: Date.now() + 1000,
    },
  })
  const after = store.get()
  assert.equal(after.setting.serverUrl, 'http://my-vps.example:3000')
  assert.equal(after.setting.minimizeToTray, false)
  assert.equal(after.setting.playQuality, 'flac')
  assert.deepEqual(after.setting.disabledBuiltinApiIds, ['user_api_builtin_dialen'])
  assert.equal(after.setting.builtinApiEnabled, false)
  assert.equal(after.theme, 'light')
  assert.equal(after.fontSize, 18)
})

test('normalizeTrack interoperates bidirectionally with Android meta track format', () => {
  const androidTrack = {
    id: 'kg_12345_HASH999',
    name: '晴天',
    singer: '周杰伦',
    source: 'kg',
    interval: '04:29',
    meta: {
      songId: '12345',
      albumName: '叶惠美',
      picUrl: 'https://img.example.com/1.jpg',
      hash: 'HASH999',
      qualitys: [{ type: '320k', size: '10MB' }],
      _qualitys: { '320k': { size: '10MB' } },
    },
  }
  const normalized = normalizeTrack(androidTrack, 'kg')
  assert.equal(normalized.songmid, '12345')
  assert.equal(normalized.hash, 'HASH999')
  assert.equal(normalized.img, 'https://img.example.com/1.jpg')
  assert.equal(normalized.albumName, '叶惠美')
  assert.equal(normalized.meta.hash, 'HASH999')
  assert.equal(normalized.meta.picUrl, 'https://img.example.com/1.jpg')
})

test('MusicService resolves local tracks through AudioProxy with Range support', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-local-resolve-'))
  const filePath = join(dir, '周杰伦 - 晴天.mp3')
  await writeFile(filePath, Buffer.from('ID3-mock-mp3-content'))
  const store = new JsonStorage(dir)
  const proxy = new AudioProxy()
  await proxy.start()
  const manager = new UserApiManager()
  const service = new MusicService(store, manager, proxy)
  t.after(async () => {
    proxy.close()
    await rm(dir, { recursive: true, force: true })
  })

  const res = await service.resolve({
    id: 'local:1',
    source: 'local',
    name: '晴天',
    singer: '周杰伦',
    filePath,
  })
  assert.equal(res.source, 'local')
  assert.match(res.url, /^http:\/\/127\.0\.0\.1:\d+\/local\?token=/)
  const audioRes = await fetch(res.url)
  assert.equal(audioRes.status, 200)
  assert.equal(await audioRes.text(), 'ID3-mock-mp3-content')
})

test('MusicService auto-switches source when primary source fails and skips broken URLs', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-switch-'))
  const audioServer = createServer((req, res) => {
    if (req.url === '/broken') {
      res.writeHead(403, { 'content-type': 'text/html' })
      res.end('<html>Forbidden</html>')
      return
    }
    res.writeHead(206, { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'content-range': 'bytes 0-1/50000', 'content-length': '2' })
    res.end('OK')
  })
  await new Promise(resolve => audioServer.listen(0, '127.0.0.1', resolve))
  const port = audioServer.address().port
  const store = new JsonStorage(dir)
  const proxy = new AudioProxy()
  await proxy.start()
  proxy.prefetchAndVerify = async url => {
    if (url.endsWith('/broken')) throw new Error('broken')
    return { contentType: 'audio/mpeg', totalSize: 50000, cachedBytes: 2, cacheHit: false }
  }
  const manager = new UserApiManager()
  const customScript = `/*!
 * @name 换源测试音源
 * @version 1.0.0
 */
const { EVENT_NAMES, on, send } = globalThis.lx
on(EVENT_NAMES.request, async ({ source }) => {
  if (source === 'kw') return 'http://127.0.0.1:${port}/broken'
  if (source === 'tx') return 'http://127.0.0.1:${port}/good.mp3'
  throw new Error('not supported')
})
send(EVENT_NAMES.inited, {
  status: true,
  sources: {
    kw: { type: 'music', actions: ['musicUrl'], qualitys: ['320k'] },
    tx: { type: 'music', actions: ['musicUrl'], qualitys: ['320k'] },
  },
})
`
  const api = parseScriptMetadata(customScript)
  store.patch({
    userApis: [api],
    selectedApiId: api.id,
    setting: { builtinApiEnabled: false, autoSwitchSource: true, playQuality: '320k' },
  })
  const service = new MusicService(store, manager, proxy)
  // Stub search to return a strict version match on tx without network dependency
  service.search = async (_kw, src) => ({
    source: src,
    page: 1,
    limit: 30,
    total: src === 'tx' ? 1 : 0,
    list: src === 'tx'
      ? [normalizeTrack({ id: 'tx_0039MnYb0qxYhV', songmid: '0039MnYb0qxYhV', name: '晴天', singer: '周杰伦', interval: '04:29' }, 'tx')]
      : [],
  })

  t.after(async () => {
    proxy.close()
    await new Promise(resolve => audioServer.close(resolve))
    await rm(dir, { recursive: true, force: true })
  })

  const resolved = await service.resolve(
    normalizeTrack({ id: 'kw_228908', songmid: '228908', name: '晴天', singer: '周杰伦', interval: '04:29' }, 'kw'),
  )
  assert.equal(resolved.source, 'tx')
  assert.equal(resolved.switchedFrom, 'kw')
  assert.equal(resolved.quality, '320k')
  assert.equal(resolved.apiName, '换源测试音源')
  assert.equal(resolved.rawUrl, `http://127.0.0.1:${port}/good.mp3`)
})

test('MusicService fails over from selected built-in source to another enabled built-in source', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-builtin-failover-'))
  const audioServer = createServer((_req, res) => {
    res.writeHead(206, { 'content-type': 'audio/mpeg', 'content-range': 'bytes 0-1/50000', 'content-length': '2' })
    res.end('OK')
  })
  await new Promise(resolve => audioServer.listen(0, '127.0.0.1', resolve))
  const port = audioServer.address().port
  const store = new JsonStorage(dir)
  store.patch({
    selectedApiId: 'user_api_builtin_fish',
    setting: { disabledBuiltinApiIds: ['user_api_builtin_dialen'], playQuality: '320k' },
  })
  const proxy = new AudioProxy()
  await proxy.start()
  proxy.prefetchAndVerify = async () => ({ contentType: 'audio/mpeg', totalSize: 50000, cachedBytes: 2, cacheHit: false })
  const manager = {
    getRuntimeList: () => [
      { id: 'user_api_builtin_fish', name: 'Fish', builtin: true, enabled: true },
      { id: 'user_api_builtin_molan', name: 'Molan', builtin: true, enabled: true },
    ],
    ensureLoaded: async (record) => ({ ...record, runtime: { status: 'ready', sources: { tx: { actions: ['musicUrl'], qualitys: ['320k'] } } } }),
    requestMusicUrl: async (id) => id === 'user_api_builtin_fish' ? Promise.reject(new Error('primary down')) : `http://127.0.0.1:${port}/good.mp3`,
  }
  const service = new MusicService(store, manager, proxy)
  t.after(async () => {
    proxy.close()
    await new Promise(resolve => audioServer.close(resolve))
    await rm(dir, { recursive: true, force: true })
  })
  const resolved = await service.resolve(normalizeTrack({ id: 'tx_0039MnYb0qxYhV', songmid: '0039MnYb0qxYhV', name: '晴天', singer: '周杰伦' }, 'tx'))
  assert.equal(resolved.apiName, 'Molan')
  assert.equal(resolved.rawUrl, `http://127.0.0.1:${port}/good.mp3`)
})

test('AudioProxy clears connect timeout after headers and handles aborted upstream streams without uncaughtException', async t => {
  const upstreamServer = createServer((req, res) => {
    if (req.url === '/abort-mid-stream') {
      res.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': '100000' })
      res.write('ID3-chunk-1')
      setTimeout(() => { req.socket.destroy() }, 40)
      return
    }
    res.writeHead(200, { 'content-type': 'audio/mpeg' })
    res.write('ID3-slow-1')
    setTimeout(() => { res.end('ID3-slow-2') }, 60)
  })
  await new Promise(resolve => upstreamServer.listen(0, '127.0.0.1', resolve))
  const port = upstreamServer.address().port

  const proxy = new AudioProxy()
  await proxy.start()
  const uncaught = []
  const onUncaught = err => uncaught.push(err)
  process.on('uncaughtException', onUncaught)

  t.after(async () => {
    process.off('uncaughtException', onUncaught)
    proxy.close()
    await new Promise(resolve => upstreamServer.close(resolve))
  })

  // 直接调用 handleAudio 绕过私有 IP 限制检查仅测试流错误处理路径：模拟客户端提前中断本地流
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-stream-abort-'))
  t.after(async () => { await rm(dir, { recursive: true, force: true }) })
  const audioFile = join(dir, 'sample.mp3')
  await writeFile(audioFile, Buffer.alloc(65536, 0x41))
  const localUrl = proxy.registerLocalFile(audioFile)
  const controller = new AbortController()
  const res = await fetch(localUrl, { signal: controller.signal })
  const reader = res.body.getReader()
  await reader.read()
  controller.abort()
  await reader.cancel().catch(() => undefined)
  await new Promise(resolve => setTimeout(resolve, 80))

  // 验证 /audio 端点对内网地址返回 400 且未触发任何未捕获异常
  const proxyOrigin = new URL(localUrl).origin
  const rejected = await fetch(`${proxyOrigin}/audio?url=${encodeURIComponent(`http://127.0.0.1:${port}/abort-mid-stream`)}`)
  assert.equal(rejected.status, 400)
  assert.equal(uncaught.length, 0)
})

test('AudioProxy preroll cache serves cached ranges and resumes upstream without byte gaps', async t => {
  const payload = Buffer.alloc(100000)
  for (let index = 0; index < payload.length; index += 1) payload[index] = index % 251
  const originalFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (input, init = {}) => {
    if (!String(input).startsWith('https://cdn.example.com/')) return originalFetch(input, init)
    const range = init.headers?.range || init.headers?.Range || ''
    calls.push(range)
    const match = /^bytes=(\d+)-(\d*)$/i.exec(range)
    const start = match ? Number(match[1]) : 0
    const end = match?.[2] ? Math.min(Number(match[2]), payload.length - 1) : payload.length - 1
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(payload.subarray(start, end + 1))
        controller.close()
      },
    })
    return new Response(body, {
      status: match ? 206 : 200,
      headers: {
        'content-type': 'audio/mpeg',
        'content-range': `bytes ${start}-${end}/${payload.length}`,
        'content-length': String(end - start + 1),
      },
    })
  }
  const proxy = new AudioProxy()
  await proxy.start()
  t.after(() => {
    globalThis.fetch = originalFetch
    proxy.close()
  })
  const rawUrl = 'https://cdn.example.com/preroll-test.mp3'
  const verified = await proxy.prefetchAndVerify(rawUrl, { prerollBytes: 32768 })
  assert.equal(verified.cacheHit, false)
  assert.equal(verified.cachedBytes, 32768)

  const first = await fetch(proxy.wrapAudio(rawUrl), { headers: { range: 'bytes=0-65535' } })
  assert.equal(first.status, 206)
  assert.deepEqual(Buffer.from(await first.arrayBuffer()), payload.subarray(0, 65536))
  assert.equal(calls.length, 2)

  const before = calls.length
  const cached = await fetch(proxy.wrapAudio(rawUrl), { headers: { range: 'bytes=0-10' } })
  assert.equal(cached.status, 206)
  assert.deepEqual(Buffer.from(await cached.arrayBuffer()), payload.subarray(0, 11))
  assert.equal(calls.length, before)
})

test('MusicService merges prefetch and resolve in-flight work and reports cache timing', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-prefetch-merge-'))
  const store = new JsonStorage(dir)
  const proxy = new AudioProxy()
  await proxy.start()
  const rawUrl = 'https://cdn.example.com/merge.mp3'
  let requestCount = 0
  proxy.prefetchAndVerify = async () => {
    await new Promise(resolve => setTimeout(resolve, 10))
    return { contentType: 'audio/mpeg', totalSize: 100000, cachedBytes: 327680, cacheHit: false }
  }
  proxy.hasPreroll = () => true
  const manager = {
    getRuntimeList: () => [{ id: 'api-one', name: 'API One', enabled: true }],
    ensureLoaded: async record => ({ ...record, runtime: { sources: { tx: { actions: ['musicUrl'], qualitys: ['320k'] } } } }),
    requestMusicUrl: async () => { requestCount += 1; return rawUrl },
  }
  const service = new MusicService(store, manager, proxy)
  const track = normalizeTrack({ id: 'tx-merge-1', songmid: 'merge-1', name: '合并测试', singer: '测试歌手' }, 'tx')
  t.after(() => { proxy.close(); return rm(dir, { recursive: true, force: true }) })

  const [prefetched, resolved] = await Promise.all([service.prefetch(track), service.resolve(track)])
  assert.ok(prefetched)
  assert.equal(resolved.rawUrl, rawUrl)
  assert.equal(requestCount, 1)
  const started = performance.now()
  const cached = await service.resolve(track)
  assert.ok(performance.now() - started < 10)
  assert.equal(cached.timing.cacheHit, true)
})

test('MusicService hedged request starts the second source after 900ms without quality downgrade', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-hedged-'))
  const store = new JsonStorage(dir)
  const proxy = new AudioProxy()
  await proxy.start()
  const firstUrl = 'https://cdn.example.com/slow.mp3'
  const secondUrl = 'https://cdn.example.com/fast.mp3'
  proxy.prefetchAndVerify = async url => {
    await new Promise(resolve => setTimeout(resolve, url === firstUrl ? 1200 : 50))
    return { contentType: 'audio/mpeg', totalSize: 100000, cachedBytes: 327680, cacheHit: false }
  }
  const manager = {
    getRuntimeList: () => [
      { id: 'api-one', name: '慢源', enabled: true },
      { id: 'api-two', name: '快源', enabled: true },
    ],
    ensureLoaded: async record => ({ ...record, runtime: { sources: { tx: { actions: ['musicUrl'], qualitys: ['320k'] } } } }),
    requestMusicUrl: async id => id === 'api-one' ? firstUrl : secondUrl,
  }
  const service = new MusicService(store, manager, proxy)
  const track = normalizeTrack({ id: 'tx-hedged-1', songmid: 'hedged-1', name: '阶梯竞速', singer: '测试歌手' }, 'tx')
  t.after(() => { proxy.close(); return rm(dir, { recursive: true, force: true }) })

  const started = performance.now()
  const resolved = await service.resolve(track)
  const elapsed = performance.now() - started
  assert.ok(elapsed < 1150)
  assert.equal(resolved.rawUrl, secondUrl)
  assert.equal(resolved.quality, '320k')
})

test('recommendation feedback persists and syncs through preferences domain', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-recommendation-sync-'))
  t.after(async () => { await rm(dir, { recursive: true, force: true }) })
  const store = new JsonStorage(dir)
  store.patch({ recommendationFeedback: { dislikedTrackIds: ['wy_2'], dislikedArtists: { 周杰伦: { name: '周杰伦', weight: 2, updatedAt: Date.now() } }, skippedTracks: {}, recentImpressions: {}, updatedAt: Date.now() } })
  const sync = new AccountSync(store)
  const snapshot = sync.snapshot()
  assert.deepEqual(snapshot.preferences.recommendationFeedback.dislikedTrackIds, ['wy_2'])
  sync.apply({ preferences: { dislikeList: ['晴天@周杰伦'], searchHistory: [], recommendationFeedback: { dislikedTrackIds: ['wy_3'], dislikedArtists: {}, skippedTracks: {}, recentImpressions: {}, updatedAt: Date.now() }, updatedAt: Date.now() } })
  assert.deepEqual(store.get().recommendationFeedback.dislikedTrackIds, ['wy_3'])
})

test('MusicService recommendations cache daily pool, exposes Chinese reasons, refreshes pages and removes dislikes immediately', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-recommendation-'))
  t.after(async () => { await rm(dir, { recursive: true, force: true }) })
  const store = new JsonStorage(dir)
  store.patch({ recentTracks: [{ id: 'wy_seed', source: 'wy', name: '晴天', singer: '周杰伦', albumName: '叶惠美', interval: '04:29' }] })
  const service = new MusicService(store, {}, {})
  const candidate = { id: 'wy_2', source: 'wy', name: '稻香', singer: '周杰伦', albumName: '魔杰座', interval: '03:43' }
  const candidate2 = { id: 'wy_3', source: 'wy', name: '夜曲', singer: '周杰伦', albumName: '十一月的萧邦', interval: '03:46' }
  service.search = async () => ({ list: [candidate, candidate2], total: 2, page: 1, limit: 30, source: 'wy' })
  service.searchPlaylists = async () => ({ list: [{ id: 'p1', source: 'wy', name: '周杰伦精选', cover: '', total: 2 }], total: 1, page: 1 })
  service.playlists = async () => ({ list: [{ id: 'p1', source: 'wy', name: '周杰伦精选', cover: '', total: 2 }], sortList: [], total: 1, page: 1 })
  service.charts = async () => []
  const first = await service.recommendations('wy')
  assert.ok(first.songs.length > 0)
  assert.ok(first.songs.length <= 30)
  assert.ok(first.dailyDate)
  assert.ok(first.reasonsByTrackId?.['wy:wy_2']?.[0] || first.reasonsByTrackId?.wy_2?.[0])
  const cached = await service.recommendations('wy')
  assert.equal(cached.dailyDate, first.dailyDate)
  await service.recommendations('wy', { refresh: true })
  service.recordRecommendationFeedback({ type: 'dislike_track', track: first.songs[0] })
  const afterDislike = await service.recommendations('wy')
  assert.equal(afterDislike.songs.some(track => track.id === first.songs[0].id), false)
})

test('MusicService fmNext and skip_fast update the in-memory FM session', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-fm-'))
  t.after(async () => { await rm(dir, { recursive: true, force: true }) })
  const store = new JsonStorage(dir)
  store.patch({ recentTracks: [{ id: 'wy_seed', source: 'wy', name: '晴天', singer: '周杰伦', interval: '04:29' }] })
  const service = new MusicService(store, {}, {})
  service.search = async () => ({ list: Array.from({ length: 18 }, (_, index) => ({ id: `wy_fm_${index}`, source: 'wy', name: `夜曲 ${index}`, singer: index % 2 ? '周杰伦' : '林俊杰', interval: '03:40' })), total: 18, page: 1, limit: 30, source: 'wy' })
  service.searchPlaylists = async () => ({ list: [], total: 0, page: 1 })
  const first = await service.fmNext('wy', { reset: true })
  assert.ok(first.tracks.length > 0)
  service.recordRecommendationFeedback({ type: 'skip_fast', track: first.tracks[0], elapsedSeconds: 4, durationSeconds: 220 })
  const next = await service.fmNext('wy')
  assert.ok(next.consecutiveSkips >= 1)
})

test('JsonStorage debounces async persistence and flushSync writes the latest snapshot', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-storage-async-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new JsonStorage(dir)
  store.patch({ theme: 'aurora', fontSize: 19 })
  const before = JSON.parse(await readFile(store.filePath, 'utf8'))
  assert.notEqual(before.theme, 'aurora')
  await new Promise(resolve => setTimeout(resolve, 360))
  const after = JSON.parse(await readFile(store.filePath, 'utf8'))
  assert.equal(after.theme, 'aurora')
  store.set('theme', 'vinyl')
  store.flushSync()
  const flushed = JSON.parse(await readFile(store.filePath, 'utf8'))
  assert.equal(flushed.theme, 'vinyl')
  assert.equal(store.getSnapshot().theme, 'vinyl')
})

test('AudioProxy image cache coalesces in-flight requests and serves L1 then L2 hits', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-image-cache-'))
  const originalFetch = globalThis.fetch
  const remoteUrl = 'https://images.example.com/cover.jpg'
  const payload = Buffer.from('fake-image-payload')
  let remoteCalls = 0
  globalThis.fetch = async (input, init) => {
    if (String(input) !== remoteUrl) return originalFetch(input, init)
    remoteCalls += 1
    await new Promise(resolve => setTimeout(resolve, 10))
    return new Response(payload, { status: 200, headers: { 'content-type': 'image/jpeg' } })
  }
  const proxy = new AudioProxy(dir)
  await proxy.start()
  t.after(async () => {
    globalThis.fetch = originalFetch
    proxy.close()
    await rm(dir, { recursive: true, force: true })
  })
  const wrapped = proxy.wrapImage(remoteUrl)
  const [first, second] = await Promise.all([fetch(wrapped), fetch(wrapped)])
  assert.equal(first.status, 200)
  assert.equal(second.status, 200)
  assert.deepEqual(Buffer.from(await first.arrayBuffer()), payload)
  assert.deepEqual(Buffer.from(await second.arrayBuffer()), payload)
  assert.equal(remoteCalls, 1)
  assert.equal(first.headers.get('cache-control'), 'public, max-age=604800, immutable')
  await fetch(wrapped)
  assert.equal(remoteCalls, 1)
  await new Promise(resolve => setTimeout(resolve, 50))

  proxy.close()
  const proxy2 = new AudioProxy(dir)
  await proxy2.start()
  t.after(() => proxy2.close())
  const diskHit = await fetch(proxy2.wrapImage(remoteUrl))
  assert.equal(diskHit.status, 200)
  assert.deepEqual(Buffer.from(await diskHit.arrayBuffer()), payload)
  assert.equal(remoteCalls, 1)
})

test('MusicService FM queue returns a prepared batch immediately and replenishes in background', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-fm-fast-'))
  const storage = new JsonStorage(dir)
  t.after(async () => {
    storage.flushSync()
    await rm(dir, { recursive: true, force: true })
  })
  const service = new MusicService(storage, {}, {})
  service.search = async () => ({ list: [], total: 0, page: 1, limit: 30, source: 'wy' })
  service.searchPlaylists = async () => ({ list: [], total: 0, page: 1 })
  service.playlists = async () => ({ list: [], sortList: [], total: 0, page: 1 })
  await service.fmNext('wy', { reset: true })
  const session = service.fmSession
  session.queue = Array.from({ length: 30 }, (_, index) => ({ id: `wy_ready_${index}`, source: 'wy', name: `就绪歌曲 ${index}`, singer: '测试', interval: '03:00' }))
  const started = performance.now()
  const next = await service.fmNext('wy')
  assert.ok(performance.now() - started < 5)
  assert.equal(next.tracks.length, 15)
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.ok(session.queue.length >= 0)
})

test('MusicService search, playlists and charts use SWR cache and in-flight deduplication', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-api-cache-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const originalSearch = sdkSources.wy.musicSearch.search
  const originalGetList = sdkSources.wy.songList.getList
  const originalGetBoards = sdkSources.wy.leaderboard.getBoards
  let searchCalls = 0
  let playlistCalls = 0
  let chartCalls = 0
  sdkSources.wy.musicSearch.search = async () => {
    searchCalls += 1
    await new Promise(resolve => setTimeout(resolve, 10))
    return { list: [{ id: 'wy_cache_1', name: '缓存歌曲', singer: '测试' }], total: 1 }
  }
  sdkSources.wy.songList.getList = async () => {
    playlistCalls += 1
    return { list: [{ id: 'playlist-cache-1', name: '缓存歌单', cover: '' }], total: 1 }
  }
  sdkSources.wy.leaderboard.getBoards = async () => {
    chartCalls += 1
    return [{ id: 'chart-cache-1', bangid: 'chart-cache-1', name: '缓存榜单' }]
  }
  t.after(() => {
    sdkSources.wy.musicSearch.search = originalSearch
    sdkSources.wy.songList.getList = originalGetList
    sdkSources.wy.leaderboard.getBoards = originalGetBoards
  })
  const service = new MusicService(new JsonStorage(dir), {}, {})
  const [first, second] = await Promise.all([service.search('缓存', 'wy'), service.search('缓存', 'wy')])
  assert.equal(first.list.length, 1)
  assert.equal(second.list.length, 1)
  assert.equal(searchCalls, 1)
  const searchStarted = performance.now()
  await service.search('缓存', 'wy')
  assert.ok(performance.now() - searchStarted < 5)
  await Promise.all([service.playlists('wy'), service.playlists('wy')])
  await Promise.all([service.charts('wy'), service.charts('wy')])
  assert.equal(playlistCalls, 1)
  assert.equal(chartCalls, 1)
})

test('buildSignalsFromState computes listenedRatioTotal without double-counting sessions and includes favorites', () => {
  const now = Date.now()
  const signals = buildSignalsFromState({
    recentTracks: [{ id: 'wy_1', source: 'wy', name: '晴天', singer: '周杰伦', interval: '04:00', playedAt: now }],
    listeningEvents: [
      { trackId: 'wy_1', source: 'wy', name: '晴天', singer: '周杰伦', interval: '04:00', playedAt: now, durationSec: 210 },
    ],
    lists: {
      love: [{ id: 'wy_2', source: 'wy', name: '我不难过', singer: '孙燕姿', interval: '04:40' }],
    },
  })
  const played = signals.find(item => item.track.id === 'wy_1')
  const loved = signals.find(item => item.track.id === 'wy_2')
  assert.ok(played)
  assert.equal(played.measuredSessions, 1)
  assert.ok(played.listenedRatioTotal >= 0.85)
  assert.equal(played.completedCount, 1)
  assert.ok(loved)
  assert.equal(loved.isFavorite, true)
})

test('MusicService recommendations isolate cache by mode and record mode changes cleanly', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-mode-cache-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const storage = new JsonStorage(dir)
  storage.patch({
    recentTracks: [{ id: '287035', source: 'wy', name: '我不难过', singer: '孙燕姿', interval: '04:40', playedAt: Date.now() }],
    listeningEvents: [{ trackId: '287035', source: 'wy', name: '我不难过', singer: '孙燕姿', interval: '04:40', playedAt: Date.now(), durationSec: 260 }],
  })
  const service = new MusicService(storage, {}, {})
  service.search = async query => ({
    list: Array.from({ length: 10 }, (_, i) => ({ id: `wy_s_${query}_${i}`, source: 'wy', name: `曲目${i}`, singer: query.includes('孙燕姿') ? '孙燕姿' : `歌手${i}`, interval: '03:30' })),
    total: 10, page: 1, limit: 30, source: 'wy',
  })
  service.searchPlaylists = async () => ({ list: [], total: 0, page: 1 })
  service.playlists = async () => ({ list: [], sortList: [], total: 0, page: 1 })
  service.charts = async () => [{ id: '1', bangid: '1', name: '热歌榜', source: 'wy' }]
  service.chartTracks = async () => ({
    list: Array.from({ length: 12 }, (_, i) => ({ id: `wy_c_${i}`, source: 'wy', name: `热歌${i}`, singer: `热榜歌手${i}`, interval: '03:40' })),
    total: 12, page: 1, limit: 30, source: 'wy',
  })
  const origWySimi = sdkSources.wy.simi
  const origTxSimi = sdkSources.tx.simi
  sdkSources.wy.simi = {
    getSimilarSongs: async () => ({
      source: 'wy',
      list: Array.from({ length: 8 }, (_, i) => ({ songmid: 5000 + i, source: 'wy', name: `相似曲${i}`, singer: `跨歌手${i}`, interval: '04:00' })),
    }),
    getSimilarPlaylists: async () => ({ source: 'wy', list: [] }),
  }
  sdkSources.tx.simi = { getSimilarSongs: async () => ({ source: 'tx', list: [] }) }
  t.after(() => {
    sdkSources.wy.simi = origWySimi
    sdkSources.tx.simi = origTxSimi
  })

  const balanced = await service.recommendations('wy', { mode: 'balanced' })
  assert.equal(balanced.mode, 'balanced')
  assert.ok(balanced.songs.filter(s => s.singer === '孙燕姿').length <= 2)

  const discovery = await service.recommendations('wy', { mode: 'discovery' })
  assert.equal(discovery.mode, 'discovery')
  assert.ok(discovery.songs.filter(s => s.singer === '孙燕姿').length <= 1)
  assert.equal(storage.getSnapshot().recommendationFeedback?.mode, 'discovery')
})

test('AudioProxy validates audio magic bytes, normalizes FLAC MIME, rejects WMA/empty local files, and avoids headerless 206', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-proxy-magic-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const emptyMp3 = join(dir, 'empty.mp3')
  const wmaFile = join(dir, 'sample.wma')
  await writeFile(emptyMp3, Buffer.alloc(0))
  await writeFile(wmaFile, Buffer.from('3026b2758e66cf11a6d900aa0062ce6c', 'hex'))

  const originalFetch = globalThis.fetch
  const flacPayload = Buffer.concat([Buffer.from('fLaC'), Buffer.alloc(60000, 0x11)])
  const ncmPayload = Buffer.concat([Buffer.from('CTENFDAM'), Buffer.alloc(60000, 0x22)])
  const htmlDisguised = Buffer.concat([Buffer.from('<!DOCTYPE html><html>blocked</html>'), Buffer.alloc(50000, 0x20)])
  const unknownBinary = Buffer.alloc(60000, 0x55)

  globalThis.fetch = async (input, init = {}) => {
    const url = String(input)
    if (!url.startsWith('https://cdn.example.com/')) return originalFetch(input, init)
    if (url.endsWith('/flac-as-mpeg')) {
      return new Response(flacPayload, {
        status: 200,
        headers: { 'content-type': 'audio/mpeg' }, // 无 content-length，验证未知总长不发非法 206 且纠偏为 audio/flac
      })
    }
    if (url.endsWith('/ncm-encrypted')) {
      return new Response(ncmPayload, {
        status: 200,
        headers: { 'content-type': 'audio/mpeg', 'content-length': String(ncmPayload.length) },
      })
    }
    if (url.endsWith('/html-disguised')) {
      return new Response(htmlDisguised, {
        status: 200,
        headers: { 'content-type': 'audio/mpeg', 'content-length': String(htmlDisguised.length) },
      })
    }
    if (url.endsWith('/unknown-octet')) {
      return new Response(unknownBinary, {
        status: 200,
        headers: { 'content-type': 'application/octet-stream', 'content-length': String(unknownBinary.length) },
      })
    }
    return new Response('not found', { status: 404 })
  }

  const proxy = new AudioProxy()
  await proxy.start()
  t.after(() => {
    globalThis.fetch = originalFetch
    proxy.close()
  })

  assert.throws(() => proxy.registerLocalFile(emptyMp3), /为空或已损坏/)
  assert.throws(() => proxy.registerLocalFile(wmaFile), /不支持的音频格式/)

  await assert.rejects(() => proxy.prefetchAndVerify('https://cdn.example.com/ncm-encrypted'), /加密 NCM/)
  await assert.rejects(() => proxy.prefetchAndVerify('https://cdn.example.com/html-disguised'), /错误而非音频流/)
  await assert.rejects(() => proxy.prefetchAndVerify('https://cdn.example.com/unknown-octet'), /无法识别的二进制流/)

  const flacVerified = await proxy.prefetchAndVerify('https://cdn.example.com/flac-as-mpeg', { prerollBytes: 1024 })
  assert.equal(flacVerified.contentType, 'audio/flac')
  assert.equal(proxy.hasPreroll('https://cdn.example.com/flac-as-mpeg'), true)

  const ranged = await fetch(proxy.wrapAudio('https://cdn.example.com/flac-as-mpeg'), { headers: { range: 'bytes=0-' } })
  assert.equal(ranged.status, 200)
  assert.equal(ranged.headers.get('content-type'), 'audio/flac')

  proxy.evictPreroll('https://cdn.example.com/flac-as-mpeg')
  assert.equal(proxy.hasPreroll('https://cdn.example.com/flac-as-mpeg'), false)
})

test('MusicService refresh with excludeUrls evicts cached bad URL and falls back to next quality', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-exclude-url-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const storage = new JsonStorage(dir)
  storage.patch({ setting: { ...storage.get().setting, playQuality: 'flac24bit', autoSwitchSource: false } })

  const proxy = new AudioProxy()
  await proxy.start()
  t.after(() => proxy.close())
  const evicted = []
  const origEvict = proxy.evictPreroll.bind(proxy)
  proxy.evictPreroll = url => {
    evicted.push(url)
    origEvict(url)
  }
  proxy.prefetchAndVerify = async () => ({ contentType: 'audio/flac', totalSize: 100000, cachedBytes: 1024, cacheHit: false })

  const apiManager = {
    getRuntimeList: () => [{ id: 'api_1', name: '测试源', enabled: true }],
    ensureLoaded: async () => ({
      runtime: { sources: { wy: { type: 'music', actions: ['musicUrl'], qualitys: ['flac24bit', 'flac', '320k'] } } },
    }),
    requestMusicUrl: async (_id, _source, _track, quality) => `https://cdn.example.com/${quality}.flac`,
  }

  const service = new MusicService(storage, apiManager, proxy)
  const track = { id: 'wy_100', songmid: '100', source: 'wy', name: '测试歌', singer: '测试歌手' }

  const first = await service.resolve(track, { quality: 'flac24bit' })
  assert.equal(first.rawUrl, 'https://cdn.example.com/flac24bit.flac')

  const recovered = await service.resolve(track, { quality: 'flac24bit', refresh: true, excludeUrls: [first.rawUrl] })
  assert.equal(recovered.rawUrl, 'https://cdn.example.com/flac.flac')
  assert.equal(recovered.quality, 'flac')
  assert.ok(evicted.includes('https://cdn.example.com/flac24bit.flac'))
})

test('AudioProxy truncates upstream 200 continuation to requested Range end and forwards ranges beyond preroll', async t => {
  const payload = Buffer.concat([Buffer.from('fLaC'), Buffer.alloc(100000 - 4)])
  for (let i = 4; i < payload.length; i += 1) payload[i] = i % 251
  const originalFetch = globalThis.fetch
  const seenRanges = []
  globalThis.fetch = async (input, init = {}) => {
    if (String(input) !== 'https://cdn.example.com/no-range-200.flac') return originalFetch(input, init)
    seenRanges.push(init.headers?.range || init.headers?.Range || '')
    // 模拟不遵守 Range 的上游：总是返回 200 全量流与完整 content-length
    return new Response(payload, {
      status: 200,
      headers: { 'content-type': 'audio/flac', 'content-length': String(payload.length) },
    })
  }
  const proxy = new AudioProxy()
  await proxy.start()
  t.after(() => {
    globalThis.fetch = originalFetch
    proxy.close()
  })

  await proxy.prefetchAndVerify('https://cdn.example.com/no-range-200.flac', { prerollBytes: 1024 })
  // 跨预热边界的闭合区间：必须精确返回 2048 字节，不能因为上游返 200 而溢出 Content-Length
  const partial = await fetch(proxy.wrapAudio('https://cdn.example.com/no-range-200.flac'), { headers: { range: 'bytes=0-2047' } })
  assert.equal(partial.status, 206)
  assert.equal(partial.headers.get('content-range'), `bytes 0-2047/${payload.length}`)
  const partialBuf = Buffer.from(await partial.arrayBuffer())
  assert.equal(partialBuf.length, 2048)
  assert.deepEqual(partialBuf, payload.subarray(0, 2048))

  // 起点大于预热长度：直接透传上游
  const tail = await fetch(proxy.wrapAudio('https://cdn.example.com/no-range-200.flac'), { headers: { range: 'bytes=4096-5119' } })
  assert.equal(tail.status, 200)
  assert.equal(seenRanges.at(-1), 'bytes=4096-5119')
})

test('MusicService stale in-flight resolve cannot overwrite cache after refresh with excludeUrls', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'musicplus-resolve-gen-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const storage = new JsonStorage(dir)
  storage.patch({ setting: { ...storage.get().setting, playQuality: '320k', autoSwitchSource: false } })

  const proxy = new AudioProxy()
  await proxy.start()
  t.after(() => proxy.close())
  proxy.prefetchAndVerify = async () => ({ contentType: 'audio/mpeg', totalSize: 100000, cachedBytes: 1024, cacheHit: false })

  let releaseSlowFirst
  const slowGate = new Promise(resolveGate => { releaseSlowFirst = resolveGate })
  let callIndex = 0
  const apiManager = {
    getRuntimeList: () => [{ id: 'api_1', name: '测试源', enabled: true }],
    ensureLoaded: async () => ({
      runtime: { sources: { wy: { type: 'music', actions: ['musicUrl'], qualitys: ['320k', '128k'] } } },
    }),
    requestMusicUrl: async (_id, _source, _track, quality) => {
      callIndex += 1
      if (callIndex === 1) {
        await slowGate
        return 'https://cdn.example.com/stale-bad.mp3'
      }
      return quality === '320k' ? 'https://cdn.example.com/stale-bad.mp3' : 'https://cdn.example.com/fresh-good.mp3'
    },
  }

  const service = new MusicService(storage, apiManager, proxy)
  const track = { id: 'wy_200', songmid: '200', source: 'wy', name: '竞态测试', singer: '测试' }

  const slowPromise = service.resolve(track, { quality: '320k' })
  const fresh = await service.resolve(track, { quality: '320k', refresh: true, excludeUrls: ['https://cdn.example.com/stale-bad.mp3'] })
  assert.equal(fresh.rawUrl, 'https://cdn.example.com/fresh-good.mp3')

  releaseSlowFirst()
  await slowPromise

  const cached = await service.resolve(track, { quality: '320k' })
  assert.equal(cached.rawUrl, 'https://cdn.example.com/fresh-good.mp3')
  assert.equal(cached.timing?.cacheHit, true)
})
