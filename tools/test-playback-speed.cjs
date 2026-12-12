const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const { test } = require('node:test')

const root = path.resolve(__dirname, '..')
const read = file => fs.readFileSync(path.join(root, file), 'utf8')

function loadCommonJs(file, dependencies = {}) {
  const source = ts.transpileModule(read(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  }).outputText
  const moduleRecord = { exports: {} }
  const requireStub = id => dependencies[id] ?? {}
  new Function('module', 'exports', 'require', source)(moduleRecord, moduleRecord.exports, requireStub) // eslint-disable-line no-new-func
  return moduleRecord.exports
}

test('playback hot path no longer contains artificial debounce delays', () => {
  const player = read('src/core/player/player.ts')
  const utils = read('src/plugins/player/utils.ts')
  assert.doesNotMatch(player, /debounceBackgroundTimer/)
  assert.doesNotMatch(player, /\},\s*200\)/)
  assert.match(player, /prepareSwitch\(\)/)
  assert.doesNotMatch(utils, /const playMusic = \(\(fn:/)
  assert.match(utils, /handlePlayMusic\(musicInfo, url, time\)/)
})

test('player initialization uses low startup buffering and shared promise', async() => {
  const source = read('src/plugins/player/index.ts')
  assert.match(source, /playBuffer:\s*0\.25/)
  assert.match(source, /minBuffer:\s*3/)
  assert.match(source, /maxBuffer:\s*1000/)
  assert.match(source, /waitForBuffer:\s*false/)
  assert.match(source, /let initPromise: Promise<void> \| null = null/)

  const setupCalls = []
  const player = loadCommonJs('src/plugins/player/index.ts', {
    'react-native-track-player': { default: { setupPlayer: async options => { setupCalls.push(options) } } },
    './utils': {
      updateOptions: async() => {},
      setVolume: async() => {},
      setPlaybackRate: async() => {},
      migratePlayerCache: async() => {},
      clearPlayerCacheFiles: async() => {},
      clearCache: async() => {},
      getCacheSize: async() => 0,
    },
    './cache': { normalizePlayerCacheSize: value => value },
  })
  global.lx = { playerStatus: { isIniting: false, isInitialized: false } }
  const options = { volume: 1, playRate: 1, cacheSize: 0, isHandleAudioFocus: true, isEnableAudioOffload: true }
  await Promise.all([player.initial(options), player.initial(options)])
  assert.equal(setupCalls.length, 1)
  assert.equal(setupCalls[0].playBuffer, 0.25)
  assert.equal(setupCalls[0].minBuffer >= setupCalls[0].playBuffer * 2, true)
  assert.equal(setupCalls[0].waitForBuffer, false)
})

test('TTFS emits one first-sound sample per playback session', () => {
  const logs = []
  const originalInfo = console.info
  console.info = value => logs.push(value)
  try {
    const ttfs = loadCommonJs('src/core/player/ttfs.ts')
    const musicInfo = { id: 'ttfs-test', source: 'tx', name: 'TTFS Test', meta: {} }
    ttfs.clearTtfs()
    ttfs.markPlayStart(musicInfo, 'test')
    ttfs.markUrlResolved(musicInfo, { cache: 'hit' })
    ttfs.markFirstSound(musicInfo)
    ttfs.markFirstSound(musicInfo)
    assert.equal(logs.length, 1)
    assert.match(logs[0], /^\[TTFS\] TTFS Test \| total=\d+ms \(url=\d+ms, native=\d+ms, cache=hit\)$/)
    assert.equal(ttfs.getTtfsStats().length, 1)
  } finally {
    console.info = originalInfo
  }
})

test('L1 music URL cache provides TTL, LRU and cleanup behavior', () => {
  const storageDataPrefix = new Proxy({}, { get: (_, key) => String(key) })
  const data = loadCommonJs('src/utils/data.ts', {
    '@/plugins/storage': {},
    '@/config/constant': { DEFAULT_SETTING: {}, LIST_IDS: {}, storageDataPrefix },
    './common': { throttle: fn => fn },
    '@/config/builtinUserApi': { BUILTIN_USER_APIS: [], getBuiltinUserApiScript: () => '', isBuiltinUserApiId: () => false },
  })
  let now = 0
  const cache = data.createMusicUrlMemoryCache(2, 100, () => now)
  cache.set('a', 'A')
  cache.set('b', 'B')
  assert.equal(cache.get('a'), 'A')
  cache.set('c', 'C')
  assert.equal(cache.get('b'), undefined)
  assert.equal(cache.get('a'), 'A')
  now = 101
  assert.equal(cache.get('a'), undefined)
  cache.set('music_1_128k', '1')
  cache.set('music_2_128k', '2')
  cache.removeByPrefix('music_')
  assert.equal(cache.size, 0)
})
