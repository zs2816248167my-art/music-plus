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

const deferred = () => {
  let resolve
  let reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const flush = async() => {
  for (let i = 0; i < 20; i++) await Promise.resolve()
}

const song = id => ({
  id,
  name: id,
  singer: 'Singer',
  meta: { albumName: '', picUrl: '' },
})

function playlistFixture(options = {}) {
  const queue = []
  const calls = { add: [], skip: [], play: [], pause: [], remove: [] }
  let currentIndex = null
  let addCount = 0
  const addGate = options.addGate
  const removeGate = options.removeGate
  const trackPlayer = {
    add: async tracks => {
      calls.add.push(tracks.map(track => track.musicId))
      addCount++
      if (addGate && addCount === 1) await addGate.promise
      const index = queue.length
      queue.push(...tracks)
      return index
    },
    getCurrentTrack: async() => currentIndex,
    getQueue: async() => [...queue],
    skip: async index => {
      calls.skip.push({ index, musicId: queue[index]?.musicId })
      currentIndex = index
    },
    play: async() => { calls.play.push(queue[currentIndex]?.musicId) },
    pause: async() => { calls.pause.push(currentIndex) },
    seekTo: async() => {},
    getDuration: async() => 0,
    updateNowPlayingMetadata: async() => {},
    remove: async indexes => {
      calls.remove.push([...indexes])
      if (removeGate) await removeGate.promise
      const currentId = currentIndex == null ? undefined : queue[currentIndex]?.id
      const removeSet = new Set(indexes)
      const nextQueue = queue.filter((_, index) => !removeSet.has(index) || index === currentIndex)
      queue.splice(0, queue.length, ...nextQueue)
      currentIndex = currentId == null ? currentIndex : queue.findIndex(track => track.id === currentId)
    },
  }
  global.lx = { restorePlayInfo: null }
  const playlist = loadCommonJs('src/plugins/player/playList.ts', {
    'react-native-track-player': { default: trackPlayer, State: { Playing: 2 } },
    'react-native-background-timer': { setTimeout: () => 1, clearTimeout: () => {} },
    '@/config': { defaultUrl: 'about:blank' },
    '@/store/setting/state': { default: { setting: { 'player.isShowBluetoothFullLyric': false, 'player.isShowNotificationImage': false } } },
    '@/store/player/state': { default: { musicInfo: {}, lastLyric: null } },
  })
  return { playlist, queue, calls, addGate, removeGate }
}

test('playback hot path no longer contains artificial debounce delays', () => {
  const player = read('src/core/player/player.ts')
  const utils = read('src/plugins/player/utils.ts')
  assert.doesNotMatch(player, /debounceBackgroundTimer/)
  assert.doesNotMatch(player, /\},\s*200\)/)
  assert.match(player, /(?:prepareSwitch|zhun_bei_qie_huan)\(\)/)
  assert.doesNotMatch(utils, /const playMusic = \(\(fn:/)
  assert.match(utils, /handlePlayMusic\([^,]+,\s*[^,]+,\s*[^)]+\)/)
})

test('player initialization uses low startup buffering and shared promise', async() => {
  const source = read('src/plugins/player/index.ts')
  assert.match(source, /playBuffer:\s*0\.25/)
  assert.match(source, /minBuffer:\s*3/)
  assert.match(source, /maxBuffer:\s*1000/)
  assert.match(source, /waitForBuffer:\s*false/)
  assert.match(source, /let (?:initPromise|chu_shi_hua_cheng_nuo): Promise<void> \| null = null/)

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

test('delayed cleanup is serialized so rapid switches play the newest track', async() => {
  const removeGate = deferred()
  const f = playlistFixture({ removeGate })
  await f.playlist.playMusic(song('A'), 'https://audio/A.mp3', 0)
  await f.playlist.playMusic(song('B'), 'https://audio/B.mp3', 0)
  const newest = f.playlist.playMusic(song('C'), 'https://audio/C.mp3', 0)
  await flush()
  assert.equal(f.calls.add.length, 2)
  removeGate.resolve()
  await newest
  assert.equal(f.calls.skip.at(-1).musicId, 'C')
  assert.equal(f.calls.play.at(-1), 'C')
})

test('cleanup excludes the native current index and resynchronizes the queue', async() => {
  const f = playlistFixture()
  await f.playlist.playMusic(song('A'), 'https://audio/A.mp3', 0)
  await f.playlist.playMusic(song('B'), 'https://audio/B.mp3', 0)
  await flush()
  assert.deepEqual(f.calls.remove.at(-1), [0, 1])
  assert.deepEqual(f.queue.map(track => track.musicId), ['B', 'B'])
  await f.playlist.playMusic(song('C'), 'https://audio/C.mp3', 0)
  assert.equal(f.calls.skip.at(-1).musicId, 'C')
  assert.equal(f.calls.play.at(-1), 'C')
})

test('prepareSwitch pauses immediately even before the debounced playing state updates', async() => {
  const f = playlistFixture()
  assert.equal(f.playlist.state.isPlaying, false)
  f.playlist.prepareSwitch()
  await flush()
  assert.equal(f.calls.pause.length, 1)
})

test('an obsolete switch cannot play after its add resolves', async() => {
  const addGate = deferred()
  const f = playlistFixture({ addGate })
  const old = f.playlist.playMusic(song('A'), 'https://audio/A.mp3', 0)
  await flush()
  f.playlist.prepareSwitch()
  const current = f.playlist.playMusic(song('B'), 'https://audio/B.mp3', 0)
  addGate.resolve()
  await Promise.all([old, current])
  assert.equal(f.calls.play.includes('A'), false)
  assert.equal(f.calls.play.at(-1), 'B')
})
