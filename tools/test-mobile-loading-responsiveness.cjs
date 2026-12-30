const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const { test } = require('node:test')

const loadModule = (file, mocks = {}) => {
  const absolute = path.resolve(file)
  const cache = new Map()
  const resolveFile = (base, request) => {
    const candidate = path.resolve(path.dirname(base), request)
    for (const next of [candidate, `${candidate}.ts`, `${candidate}.tsx`, `${candidate}.js`, path.join(candidate, 'index.ts'), path.join(candidate, 'index.js')]) {
      if (fs.existsSync(next) && fs.statSync(next).isFile()) return next
    }
    throw new Error(`Unable to resolve ${request} from ${base}`)
  }
  const innerLoad = target => {
    const resolved = path.resolve(target)
    if (cache.has(resolved)) return cache.get(resolved).exports
    const mod = { exports: {} }
    cache.set(resolved, mod)
    const code = ts.transpileModule(fs.readFileSync(resolved, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React, esModuleInterop: true },
      fileName: resolved,
    }).outputText
    const localRequire = id => {
      if (id in mocks) return mocks[id]
      if (id.startsWith('.')) {
        const nextPath = resolveFile(resolved, id)
        const rel = path.relative(process.cwd(), nextPath).replace(/\\/g, '/')
        if (rel in mocks) return mocks[rel]
        return innerLoad(nextPath)
      }
      return require(id)
    }
    // eslint-disable-next-line no-new-func
    new Function('module', 'exports', 'require', code)(mod, mod.exports, localRequire)
    return mod.exports
  }
  return innerLoad(absolute)
}

test('wy crypto generateAesKey16 always produces exact 16-byte ASCII keys and async crypto avoids sync bridge', async() => {
  const calls = { aesSync: 0, rsaSync: 0, aesAsync: 0, rsaAsync: 0 }
  const cryptoMod = loadModule('src/utils/musicSdk/wy/utils/crypto.js', {
    'react-native-quick-base64': { btoa: s => Buffer.from(String(s), 'utf8').toString('base64') },
    '@/utils/nativeModules/crypto': {
      AES_MODE: { CBC_128_PKCS7Padding: 'AES/CBC/PKCS7Padding', ECB_128_NoPadding: 'AES' },
      RSA_PADDING: { NoPadding: 'RSA/ECB/NoPadding' },
      aesEncryptSync: () => { calls.aesSync++; return Buffer.from('sync').toString('base64') },
      aesDecryptSync: () => 'plain',
      rsaEncryptSync: () => { calls.rsaSync++; return Buffer.from('syncrsa').toString('base64') },
      aesEncrypt: async(_data, key) => {
        calls.aesAsync++
        assert.equal(Buffer.from(key, 'base64').length, 16)
        return Buffer.from('asyncaes').toString('base64')
      },
      rsaEncrypt: async() => {
        calls.rsaAsync++
        return Buffer.from('asyncrsa').toString('base64')
      },
    },
    'src/utils/musicSdk/utils.js': { toMD5: () => '0123456789abcdef0123456789abcdef' },
    'src/utils/index.ts': { toMD5: () => '0123456789abcdef0123456789abcdef' },
  })

  for (let i = 0; i < 2000; i++) {
    const key = cryptoMod.generateAesKey16()
    assert.equal(key.length, 16)
    assert.match(key, /^[a-zA-Z0-9]{16}$/)
  }

  const weapiRes = await cryptoMod.weapiAsync({ id: 1 })
  const linuxRes = await cryptoMod.linuxapiAsync({ url: 'x' })
  const eapiRes = await cryptoMod.eapiAsync('/api/test', { a: 1 })
  assert.ok(weapiRes.params && weapiRes.encSecKey)
  assert.ok(linuxRes.eparams)
  assert.ok(eapiRes.params)
  assert.equal(calls.aesSync, 0)
  assert.equal(calls.rsaSync, 0)
  assert.equal(calls.aesAsync, 4)
  assert.equal(calls.rsaAsync, 1)
})

test('wy async request wrappers respect cancelHttp before httpFetch dispatches', async() => {
  let fetchCalled = 0
  let resolveEncrypt
  const wyIndex = loadModule('src/utils/musicSdk/wy/utils/index.js', {
    'src/utils/request.js': {
      httpFetch: () => {
        fetchCalled++
        return { promise: Promise.resolve({ statusCode: 200, body: {} }), cancelHttp() {} }
      },
    },
    'src/utils/musicSdk/wy/utils/crypto.js': {
      eapiAsync: () => new Promise(resolve => { resolveEncrypt = resolve }),
      weapiAsync: async() => ({ params: 'p', encSecKey: 'k' }),
      linuxapiAsync: async() => ({ eparams: 'e' }),
    },
  })

  const req = wyIndex.eapiRequest('/api/test', { q: 1 })
  await Promise.resolve()
  req.cancelHttp()
  resolveEncrypt({ params: 'late' })
  await assert.rejects(req.promise, /Aborted/)
  assert.equal(fetchCalled, 0)
})

test('recommendation chart recall uses valid platform leaderboard IDs instead of invalid wy id 1', () => {
  const sdk = {
    wy: { leaderboard: { list: [{ id: 'wybsb', name: '飙升榜', bangid: '19723756' }, { id: 'wyrgb', name: '热歌榜', bangid: '3778678' }] } },
    tx: { leaderboard: { list: [{ id: 'txlxzsb', name: '流行榜', bangid: 4 }, { id: 'txrgb', name: '热歌榜', bangid: 26 }] } },
  }
  const rec = loadModule('src/core/music/recommendation.ts', {
    '@/utils/musicSdk': { __esModule: true, default: sdk },
    '@/utils': { toNewMusicInfo: item => item },
  })
  assert.equal(rec.getDefaultRecommendationChartId('wy'), '19723756')
  assert.equal(rec.getDefaultRecommendationChartId('tx'), '4')
})

test('wy songList getListDetail forwards explicit track limit and avoids fetching 1000-track details', async() => {
  const payloads = []
  const detailCalls = []
  const songList = loadModule('src/utils/musicSdk/wy/songList.js', {
    'src/utils/request.js': { httpFetch: () => ({ promise: Promise.resolve({ statusCode: 200, body: {} }) }) },
    'src/utils/index.ts': {
      formatPlayTime: () => '03:00',
      sizeFormate: () => '3MB',
      dateFormat: () => '2026-01-01',
      formatPlayCount: String,
    },
    'src/utils/musicSdk/wy/musicDetail.js': {
      __esModule: true,
      default: {
        getList: async ids => {
          detailCalls.push(ids)
          return { list: ids.map(id => ({ songmid: id, name: `S${id}`, singer: 'A', source: 'wy' })) }
        },
      },
    },
    'src/utils/musicSdk/wy/utils/index.js': {
      eapiRequest: () => ({ promise: Promise.resolve({ statusCode: 200, body: { code: 200, result: { playlists: [], playlistCount: 0 } } }) }),
      weapiFetch: () => ({ promise: Promise.resolve({ statusCode: 200, body: { code: 200 } }), cancelHttp() {} }),
      linuxapiFetch: (_url, _opts, payload) => {
        payloads.push(payload)
        const trackIds = Array.from({ length: 500 }, (_, i) => ({ id: i + 1 }))
        return {
          promise: Promise.resolve({
            statusCode: 200,
            body: {
              code: 200,
              playlist: {
                trackIds,
                tracks: [],
                playCount: 10000,
                name: '测试歌单',
                coverImgUrl: '',
                description: '',
                creator: { nickname: '作者' },
              },
              privileges: [],
            },
          }),
        }
      },
    },
    'src/utils/musicSdk/utils.js': { formatSingerName: () => 'A' },
    'src/utils/musicSdk/utils/index.js': { formatSingerName: () => 'A' },
  }).default

  const res = await songList.getListDetail('123456', 1, 0, 60)
  assert.equal(payloads[0].params.n, 60)
  assert.equal(detailCalls[0].length, 60)
  assert.equal(res.list.length, 60)

  const smallRes = await songList.getListDetail('123456', 1, 0, 5)
  assert.equal(detailCalls[1].length, 5)
  assert.equal(smallRes.list.length, 5)
})

test('search sortSearchItems precomputes percentile and relevance equivalently for hot and newest sorts', () => {
  const combined = loadModule('src/core/search/combined.ts', {
    '@/utils/musicSdk': { __esModule: true, default: {} },
    '@/utils': { toNewMusicInfo: x => x },
    '@/core/music/artist': { searchArtist: async() => null },
    '@/core/music/officialInfo': { getOfficialSongInfo: async() => ({}) },
    '@/utils/musicSdk/wy/musicDetail': { __esModule: true, default: { getList: async() => ({ list: [] }) } },
    'src/core/search/ranking.ts': { rankSearchSongs: list => list },
  })
  const items = [
    { id: '1', source: 'wy', text: '晴天 周杰伦', heat: 50, publishedAt: 1000 },
    { id: '2', source: 'wy', text: '七里香 周杰伦', heat: 100, publishedAt: 3000 },
    { id: '3', source: 'tx', text: '晴天 周杰伦', heat: 90, publishedAt: 2000 },
    { id: '4', source: 'tx', text: '夜曲 周杰伦', heat: 10, publishedAt: undefined },
  ]
  const byHot = combined.sortSearchItems(items, 'hot', '晴天', x => x)
  assert.deepEqual(byHot.map(x => x.id), ['3', '2', '1', '4'])
  const byNewest = combined.sortSearchItems(items, 'newest', '晴天', x => x)
  assert.deepEqual(byNewest.map(x => x.id), ['2', '3', '1', '4'])
})

test('ListeningHome consolidates initial loads, virtualizes rails, and isolates playback hooks from top-level tree', () => {
  const src = fs.readFileSync('src/screens/Home/Views/Search/BlankView/ListeningHome.tsx', 'utf8')
  assert.match(src, /Promise\.allSettled\(\[\s*getRecentTracks\(\)/)
  assert.match(src, /if \(!chu_shi_jiu_xu\) return/)
  assert.match(src, /InteractionManager\.runAfterInteractions/)
  assert.match(src, /const PlayIndicatorIcon = memo\(/)
  assert.match(src, /<FlatList/)
  assert.doesNotMatch(src, /key=\{\`song-recommendations-\$\{/)
  // 顶层默认导出组件不应直接调用 usePlayerMusicInfo / usePlaybackState，防止播放态更新重渲染整页
  const exportBody = src.slice(src.indexOf('export default'))
  assert.doesNotMatch(exportBody, /usePlayerMusicInfo\(/)
  assert.doesNotMatch(exportBody, /usePlaybackState\(/)
})

test('Image.optimizeImageUrl downscales NetEase list thumbnails and preserves large or parameterized URLs', () => {
  const imageMod = loadModule('src/components/common/Image.tsx', {
    react: { memo: fn => fn, useCallback: fn => fn, useEffect: () => {}, useMemo: fn => fn(), useState: v => [v, () => {}] },
    'react-native': {
      View: 'View',
      Image: Object.assign(() => null, { resolveAssetSource: () => ({ uri: '' }), getSize: () => {} }),
      PixelRatio: { get: () => 3 },
      StyleSheet: {
        compose: (a, b) => [a, b],
        flatten: s => (Array.isArray(s) ? Object.assign({}, ...s) : s),
      },
    },
    '@/store/theme/hook': { useTheme: () => ({}) },
    '@/theme/design': { getDesignTokens: () => ({}) },
    '@/theme': { BorderRadius: { normal: 4 } },
    '@/utils/tools': { createStyle: s => s },
    '@/utils/hooks': { useLayout: () => ({ onLayout: () => {}, width: 48 }) },
    'src/components/common/Icon.tsx': { Icon: 'Icon' },
  })
  const rawWy = 'https://p2.music.126.net/abc/109951165000000000.jpg'
  assert.equal(imageMod.optimizeImageUrl(rawWy, { width: 48, height: 48 }, 3), `${rawWy}?param=200y200`)
  assert.equal(imageMod.optimizeImageUrl(rawWy, { width: 144, height: 160 }, 3), `${rawWy}?param=480y480`)
  // 已带参数、超大封面与非网易云域名原样透传
  assert.equal(imageMod.optimizeImageUrl(`${rawWy}?param=100y100`, { width: 48, height: 48 }, 3), `${rawWy}?param=100y100`)
  assert.equal(imageMod.optimizeImageUrl(rawWy, { width: 400, height: 400 }, 3), rawWy)
  assert.equal(imageMod.optimizeImageUrl('https://y.gtimg.cn/music/photo_new/T002R300x300M000abc.jpg', { width: 48, height: 48 }, 3), 'https://y.gtimg.cn/music/photo_new/T002R300x300M000abc.jpg')
})

test('CryptoModule offloads async encryption methods off mqt_native_modules onto dedicated bounded executor', () => {
  const javaSrc = fs.readFileSync('android/app/src/main/java/cn/toside/music/mobile/crypto/CryptoModule.java', 'utf8')
  assert.match(javaSrc, /CRYPTO_EXECUTOR\s*=\s*createCryptoExecutor\(\)/)
  assert.match(javaSrc, /new LinkedBlockingQueue<>\(256\)/)
  assert.match(javaSrc, /hasActiveReactInstance\(\)/)
  assert.match(javaSrc, /public void rsaEncrypt[\s\S]*?CRYPTO_EXECUTOR\.execute/)
  assert.match(javaSrc, /public void aesEncrypt[\s\S]*?CRYPTO_EXECUTOR\.execute/)
})
