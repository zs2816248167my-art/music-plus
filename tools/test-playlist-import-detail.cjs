const assert = require('node:assert/strict')
const fs = require('node:fs')
const { test } = require('node:test')
const ts = require('typescript')

function load(file, dependencies = {}, fetch = globalThis.fetch) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  })
  const module = { exports: {} }
  new Function('module', 'exports', 'require', 'fetch', outputText)(module, module.exports, id => {
    assert.ok(id in dependencies, `Unexpected dependency ${id}`)
    return dependencies[id]
  }, fetch)
  return module.exports
}

const utils = load('src/utils/index.ts', {
  './common': load('src/utils/common.ts'),
  he: { default: require('he') },
  '@/utils/simplify-chinese-main': {},
})
const sdkUtils = { formatSingerName: singers => (singers ?? []).map(singer => singer.name).join('、') }
const song = id => ({ id, name: `曲目 ${id}`, ar: [{ name: '歌手' }], al: { id: 17, name: '专辑', picUrl: 'https://example.com/cover.jpg' }, dt: 242000, h: { size: 1000 } })
const privilege = id => ({ id, maxbr: 320000 })
const json = (data, status = 200) => new Response(JSON.stringify(data), { status })

function setup(fetch, httpFetch = () => { throw new Error('Unexpected legacy request') }) {
  const wy = load('src/utils/musicSdk/wy/songList.js', {
    '../../index': utils, '../utils': sdkUtils, '../../request': { httpFetch },
    './utils/crypto': {}, './utils/index': {}, './musicDetail': {},
  }).default
  const tx = load('src/utils/musicSdk/tx/songList.js', {
    '../../index': utils, '../utils': sdkUtils, '../../request': { httpFetch },
  }).default
  return load('src/core/songlistImport.ts', {
    '@/utils': utils,
    '@/utils/musicSdk': { default: { wy: { songList: wy }, tx: { songList: tx } } },
    './songlistImportInput': {},
  }, fetch).loadPlaylistImport
}

test('网易云直接从可用的歌单详情接口读取完整曲目，保留歌手、时长、专辑和音质', async () => {
  const signal = new AbortController().signal
  const calls = []
  const loadPlaylist = setup(async (url, options) => {
    calls.push(url)
    assert.equal(options.signal, signal)
    assert.match(url, /^https:\/\/music\.163\.com\/api\/v6\/playlist\/detail\?id=42&n=\d+$/)
    const tracks = Array.from({ length: 42 }, (_, i) => song(i + 1))
    return json({ code: 200, playlist: { name: '公开歌单', trackCount: 42, trackIds: tracks, tracks }, privileges: tracks.map(item => privilege(item.id)).reverse() })
  })
  const { songs, name } = await loadPlaylist('wy', '42', signal)
  assert.equal(calls.length, 1)
  assert.equal(name, '公开歌单')
  assert.equal(songs.length, 42)
  assert.equal(songs[0].id, 'wy_1')
  assert.equal(songs[0].singer, '歌手')
  assert.equal(songs[0].interval, '04:02')
  assert.equal(songs[0].meta.albumName, '专辑')
  assert.equal(songs[0].meta.albumId, 17)
  assert.ok(songs[0].meta.qualitys.some(quality => quality.type === '320k'))
})

test('网易云长歌单分批补齐缺少的曲目并按原顺序去重，不丢失没有音质资料的歌曲', async () => {
  const ids = Array.from({ length: 206 }, (_, i) => i + 1)
  const calls = []
  const loadPlaylist = setup(async url => {
    const parsed = new URL(url)
    if (parsed.pathname === '/api/v6/playlist/detail') {
      return json({ code: 200, playlist: { trackIds: [...ids.map(id => ({ id })), { id: 3 }], tracks: [song(205), song(1)] } })
    }
    assert.equal(parsed.pathname, '/api/v3/song/detail')
    const batch = JSON.parse(parsed.searchParams.get('c')).map(item => Number(item.id))
    calls.push(batch)
    return json({ code: 200, songs: batch.filter(id => id !== 77).reverse().map(song), privileges: [privilege(batch[0])] })
  })
  const { songs } = await loadPlaylist('wy', '42', new AbortController().signal)
  assert.deepEqual(calls.map(batch => batch.length), [100, 100, 4])
  assert.deepEqual(calls.flat(), ids.filter(id => ![1, 205].includes(id)))
  assert.deepEqual(songs.map(item => item.id), ids.filter(id => id !== 77).map(id => `wy_${id}`))
  assert.deepEqual(songs[0].meta.qualitys, [])
})

test('网易云不存在、空歌单和非 JSON 响应有可读错误且不会反复打旧接口', async () => {
  for (const [response, expected] of [
    [json({ code: 404 }), /不存在.*未公开/],
    [json({ code: 200, playlist: { trackIds: [], tracks: [] } }), /歌单为空/],
    [new Response('<html>blocked</html>'), /暂时无法读取网易云歌单/],
  ]) {
    let calls = 0
    const loadPlaylist = setup(async () => { calls++; return response })
    await assert.rejects(loadPlaylist('wy', '42', new AbortController().signal), expected)
    assert.equal(calls, 1)
  }
})

test('网易云补曲请求失败不把部分歌曲当成成功', async () => {
  const loadPlaylist = setup(async url => url.includes('/playlist/detail')
    ? json({ code: 200, playlist: { trackIds: [{ id: 1 }, { id: 2 }], tracks: [song(1)] } })
    : json({ code: 503 }, 503))
  await assert.rejects(loadPlaylist('wy', '42', new AbortController().signal), /暂时无法读取网易云歌单/)
})

test('取消网易云导入后，即便详情迟到也不再补曲', async () => {
  const controller = new AbortController()
  let requests = 0
  const loadPlaylist = setup(async () => {
    requests++
    controller.abort()
    return json({ code: 200, playlist: { trackIds: [{ id: 1 }, { id: 2 }], tracks: [song(1)] } })
  })
  await assert.rejects(loadPlaylist('wy', '42', controller.signal), /取消/)
  assert.equal(requests, 1)
})

const qqTrack = { id: 100, mid: 'trackmid', title: 'QQ 曲目', singer: [{ name: '歌手' }], album: { mid: 'albummid', name: '专辑' }, interval: 201,
  file: { media_mid: 'mediamid', size_128mp3: 1000, size_320mp3: 0, size_flac: 0, size_hires: 0 } }

test('QQ 音乐使用原有 SDK 并保留用于播放的字段', async () => {
  let requests = 0
  const loadPlaylist = setup(undefined, (url, options) => {
    requests++
    assert.match(url, /^https:\/\/c\.y\.qq\.com\/.*disstid=42&/)
    assert.equal(options.headers.Origin, 'https://y.qq.com')
    return { promise: Promise.resolve({ body: { code: 0, subcode: 0, cdlist: [{ dissname: 'QQ 歌单', desc: '歌单介绍&lt;br&gt;正文', songlist: [qqTrack] }] } }), cancelHttp() {} }
  })
  const { name, songs } = await loadPlaylist('tx', '42', new AbortController().signal)
  assert.equal(requests, 1)
  assert.equal(name, 'QQ 歌单')
  assert.equal(songs[0].id, 'tx_trackmid')
  assert.equal(songs[0].meta.strMediaMid, 'mediamid')
  assert.equal(songs[0].meta.id, 100)
})

test('取消 QQ 导入会停止正在请求的歌单且不重试', async () => {
  const controller = new AbortController()
  let requests = 0
  let cancelled = 0
  let started
  const inFlight = new Promise(resolve => { started = resolve })
  const loadPlaylist = setup(undefined, () => {
    requests++
    let reject
    const promise = new Promise((_, fail) => { reject = fail })
    started()
    return { promise, cancelHttp() { cancelled++; reject(new Error('Aborted')) } }
  })
  const result = loadPlaylist('tx', '42', controller.signal)
  await inFlight
  controller.abort()
  await assert.rejects(result, /取消/)
  assert.equal(cancelled, 1)
  assert.equal(requests, 1)
})
