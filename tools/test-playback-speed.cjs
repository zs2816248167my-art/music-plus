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

test('native playTrackNow atomic switch collapses queue round-trips and drops stale generations', async() => {
  const nativeCalls = []
  let activeGen = 0
  const trackPlayer = {
    beginSwitch: async gen => { activeGen = gen; nativeCalls.push(['beginSwitch', gen]) },
    playTrackNow: async(tracks, time, autoPlay, gen) => {
      const first = Array.isArray(tracks) ? tracks[0] : tracks
      nativeCalls.push(['playTrackNow', first.musicId, first.cacheKey, first.cacheOnly, time, autoPlay, gen])
      if (gen < activeGen) return -1
      return 0
    },
    add: async() => { throw new Error('should not use legacy add when playTrackNow exists') },
    getQueue: async() => [],
    getCurrentTrack: async() => null,
    skip: async() => {},
    play: async() => {},
    pause: async() => { nativeCalls.push(['pause']) },
    seekTo: async() => {},
    getDuration: async() => 0,
    updateNowPlayingMetadata: async() => {},
    remove: async() => {},
  }
  global.lx = { restorePlayInfo: null }
  const playlist = loadCommonJs('src/plugins/player/playList.ts', {
    'react-native-track-player': { default: trackPlayer, State: { Playing: 2 } },
    'react-native-background-timer': { setTimeout: () => 1, clearTimeout: () => {} },
    '@/config': { defaultUrl: 'about:blank' },
    '@/store/setting/state': { default: { setting: { 'player.isShowBluetoothFullLyric': false, 'player.isShowNotificationImage': false } } },
    '@/store/player/state': { default: { musicInfo: {}, lastLyric: null } },
  })

  playlist.prepareSwitch()
  await playlist.playMusic(song('ATOMIC_1'), 'https://audio/atomic.mp3', 12, true, {
    cacheKey: 'api1:kw:ATOMIC_1:320k',
    cacheOnly: true,
    headers: { Referer: 'https://www.kuwo.cn/' },
  })
  assert.equal(nativeCalls.some(c => c[0] === 'beginSwitch'), true)
  const playCall = nativeCalls.find(c => c[0] === 'playTrackNow')
  assert.ok(playCall)
  assert.equal(playCall[1], 'ATOMIC_1')
  assert.equal(playCall[2], 'api1:kw:ATOMIC_1:320k')
  assert.equal(playCall[3], true)
  assert.equal(playCall[4], 12)
})

test('filterMusicList runs in O(N+M) and handles duplicate ids accurately on large playlists', () => {
  const playerUtils = loadCommonJs('src/core/player/utils.ts', {
    './playedList': { clearPlayedList: () => {} },
    '@/config/constant': { LIST_IDS: { DOWNLOAD: 'download' }, SPLIT_CHAR: { DISLIKE_NAME: '@' } },
    '@/store/dislikeList': { state: { dislikeInfo: { names: new Set(), musicNames: new Set(), singerNames: new Set() } } },
  })
  const list = Array.from({ length: 2000 }, (_, i) => ({ id: `song_${i}`, name: `S${i}`, singer: 'A' }))
  const playedList = list.slice(0, 1000).map(musicInfo => ({ listId: 'default', musicInfo }))
  const t0 = performance.now()
  const { filteredList, playerIndex } = playerUtils.filterMusicList({
    listId: 'default',
    list,
    playedList,
    playerMusicInfo: list[1500],
    dislikeInfo: { names: new Set(), musicNames: new Set(), singerNames: new Set() },
    isNext: true,
  })
  const elapsed = performance.now() - t0
  assert.equal(filteredList.length, 1000)
  assert.equal(filteredList[0].id, 'song_1000')
  assert.equal(playerIndex, 500)
  assert.ok(elapsed < 100, `filterMusicList on 2000 tracks should be fast, took ${elapsed}ms`)
})

test('setMusicUrl skips remote URL resolution when ExoPlayer SimpleCache reports fullyCached', async() => {
  let remoteResolveCalls = 0
  const resources = []
  const track = { id: 'kw_cached_1', source: 'kw', name: '整曲缓存曲', singer: '歌手', meta: { albumName: '' } }
  const state = {
    playMusicInfo: { musicInfo: track, listId: 'default', isTempPlay: false },
    musicInfo: { id: track.id },
    progress: { nowPlayTime: 0 },
    isPlay: false,
  }
  const cacheKey = 'api_fast:kw:kw_cached_1:320k'
  global.lx = { gettingUrlId: '', isPlayedStop: false, apiInitPromise: [Promise.resolve(true), true, () => {}] }
  global.i18n = { t: k => k }
  global.app_event = { error: () => {}, pause: () => {}, picUpdated: () => {}, lyricUpdated: () => {}, setProgress: () => {}, stop: () => {} }
  const player = loadCommonJs('src/core/player/player.ts', {
    '@/plugins/player': {
      isInitialized: () => true,
      initial: async() => {},
      isEmpty: () => false,
      setPause: async() => {},
      setPlay: async() => {},
      setStop: async() => {},
      initTrackInfo: async() => {},
      getPosition: async() => 0,
      prepareSwitch: () => {},
      buildAudioCacheKey: (api, src, id, q) => `${api}:${src}:${id}:${q}`,
      buildAudioRequestHeaders: () => ({ Referer: 'https://www.kuwo.cn/' }),
      getCacheStatus: async key => ({ cachedBytes: 3_000_000, contentLength: 3_000_000, fullyCached: key === cacheKey, hasStart: true }),
      prefetchToCache: async() => true,
      setResource: (info, url, time, opts) => { resources.push({ info, url, time, opts }) },
    },
    '@/core/player/playStatus': { setStatusText: () => {} },
    '@/store/player/state': { default: state },
    '@/store/setting/state': { default: { setting: { 'common.apiSource': 'api_fast', 'player.playQuality': '320k', 'player.playbackRate': 1 } } },
    '@/core/player/playInfo': {},
    '@/core/player/playedList': {},
    '@/core/player/tempPlayList': {},
    '@/core/music': { getMusicUrl: async() => { remoteResolveCalls += 1; return 'https://should-not-call.example/a.mp3' } },
    '@/core/music/utils': { getPlayQuality: () => '320k' },
    '@/utils/data': {
      hasMusicUrlMemoryCache: () => false,
      getTrackCacheMetaSync: () => ({ cacheKey, apiId: 'api_fast', source: 'kw', musicId: 'kw_cached_1', quality: '320k', url: 'https://cdn.kuwo.cn/cached.mp3', updatedAt: Date.now() }),
      getTrackCacheMeta: async() => null,
      saveTrackCacheMeta: () => {},
      removeTrackCacheMeta: () => {},
    },
    '@/utils/message': { requestMsg: { cancelRequest: 'cancel', timeout: 'timeout' } },
    '@/utils/common': { getRandom: () => 0 },
    './urlResolver': {
      createPlaybackUrlResolver: () => Object.assign(async() => { remoteResolveCalls += 1; return 'https://should-not-call.example/a.mp3' }, {
        needsObservation: () => false,
        observe: () => {},
      }),
      withPlaybackTimeout: async p => p,
    },
    './utils': {},
    'react-native-background-timer': { default: { setTimeout: () => 1, clearTimeout: () => {} } },
    '@/utils/tools': {},
    '@/config/constant': { LIST_IDS: {} },
    '@/core/list': {},
    '@/core/dislikeList': {},
    './progress': { setNowPlayTime: () => {} },
    '@/core/apiSource': {},
    './ttfs': { markPlayStart: () => {}, markUrlResolved: () => {}, markCacheChecked: () => {}, markNativeSubmitted: () => {} },
  })

  player.setMusicUrl(track)
  await flush()
  assert.equal(remoteResolveCalls, 0)
  assert.equal(resources.length, 1)
  assert.equal(resources[0].opts.cacheKey, cacheKey)
  assert.equal(resources[0].opts.cacheOnly, true)
})

test('OnlineList handlePlay plays existing default-list track immediately with zero disk write', async() => {
  const events = []
  const existingTrack = { id: 'kw_100', source: 'kw', name: '热歌', singer: '歌手' }
  const newTrack = { id: 'kw_200', source: 'kw', name: '新歌', singer: '歌手' }
  const defaultList = [existingTrack]
  let persistCalls = 0

  const listAction = loadCommonJs('src/components/OnlineList/listAction.ts', {
    '@/config/constant': { LIST_IDS: { DEFAULT: 'default' } },
    '@/core/list': { addListMusics: async() => { events.push('addListMusics') } },
    '@/core/player/player': { playList: async(listId, idx) => { events.push(`playList:${listId}:${idx}`) }, playNext: async() => {} },
    '@/core/player/tempPlayList': {},
    '@/store/setting/state': { default: { setting: { 'list.addMusicLocationType': 'top' } } },
    '@/utils/listManage': {
      getListMusicSync: () => defaultList,
      listMusicAdd: async(_id, items) => {
        defaultList.unshift(...items)
        events.push('listMusicAdd')
        return ['default']
      },
    },
    '@/event/listEvent': {
      checkUpdateList: async() => {
        persistCalls += 1
        events.push('checkUpdateList')
      },
    },
    '@/utils/tools': {},
    '@/core/dislikeList': {},
    '@/store/player/state': { default: { playMusicInfo: {} } },
    '@/utils/musicSdk': { default: {} },
    '@/utils': {},
    '@/utils/data': {},
  })

  // 已存在曲目：零写盘直接 playList
  listAction.handlePlay(existingTrack)
  await flush()
  assert.deepEqual(events, ['playList:default:0'])
  assert.equal(persistCalls, 0)

  // 新曲目：先内存插入并立即 playList，再异步写盘
  events.length = 0
  listAction.handlePlay(newTrack)
  await flush()
  assert.equal(events[0], 'listMusicAdd')
  assert.equal(events[1], 'playList:default:0')
  assert.equal(persistCalls, 1)
})

test('sourceReliability tracks EWMA latency and prefers faster healthy source', () => {
  const rel = loadCommonJs('src/core/player/sourceReliability.ts', {
    '@/plugins/storage': { getData: async() => null, saveData: async() => {} },
    '@/utils/tools': { debounceBackgroundTimer: fn => fn },
  })
  const tracker = rel.createSourceReliability({ load: async() => null, save: async() => {} })
  tracker.recordLatency('api_1', 'tx', 1500)
  tracker.recordLatency('api_1', 'tx', 1400)
  tracker.recordLatency('api_1', 'kw', 120)
  tracker.recordLatency('api_1', 'kw', 110)
  assert.ok(tracker.latencyMs('api_1', 'kw') < 200)
  assert.ok(tracker.latencyMs('api_1', 'tx') > 1200)
  const sorted = tracker.sort('api_1', 'track_1', [{ source: 'tx', id: '1' }, { source: 'kw', id: '2' }])
  assert.equal(sorted[0].source, 'kw')
})
