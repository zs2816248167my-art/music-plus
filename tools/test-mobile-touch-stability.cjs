const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const { test } = require('node:test')

const root = path.resolve(__dirname, '..')

function readText(relPath) {
  return fs.readFileSync(path.join(root, relPath), 'utf8')
}

function loadTsModule(relPath, dependencies) {
  const code = ts.transpileModule(readText(relPath), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText
  const moduleRecord = { exports: {} }
  new Function('module', 'exports', 'require', code)(moduleRecord, moduleRecord.exports, id => { // eslint-disable-line no-new-func
    if (!Object.hasOwn(dependencies, id)) {
      throw new Error(`Unexpected dependency in ${relPath}: ${id}`)
    }
    return dependencies[id]
  })
  return moduleRecord.exports
}

test('player store actions keep playedList and tempPlayList as arrays', () => {
  const emitted = { played: [], temp: [] }
  const state = {
    musicInfo: { id: null, pic: null, lrc: null, tlrc: null, rlrc: null, lxlrc: null, rmlrc: null, name: '', singer: '', album: '' },
    playInfo: { playIndex: -1, playerListId: null, playerPlayIndex: -1 },
    playMusicInfo: { listId: null, musicInfo: null, isTempPlay: false },
    isPlay: false,
    statusText: '',
    progress: { nowPlayTime: 0, maxPlayTime: 0, progress: 0, nowPlayTimeStr: '00:00', maxPlayTimeStr: '00:00' },
    playedList: [],
    tempPlayList: [],
    loadErrorPicUrl: '',
    lastLyric: undefined,
  }
  const prevStateEvent = global.state_event
  global.state_event = {
    playPlayedListChanged(list) { emitted.played.push(list) },
    playTempPlayListChanged(list) { emitted.temp.push(list) },
  }
  try {
    const action = loadTsModule('src/store/player/action.ts', {
      '@/utils': {
        arrPush(arr, items) { arr.push(...items) },
        arrUnshift(arr, items) { arr.unshift(...items) },
        formatPlayTime2: () => '00:00',
      },
      './state': { default: state },
    }).default

    action.addPlayedList({ listId: 'default', musicInfo: { id: 's1' }, isTempPlay: false })
    action.addTempPlayList([
      { listId: 'default', musicInfo: { id: 't1' }, isTop: false },
      { listId: 'default', musicInfo: { id: 't2' }, isTop: true },
    ])
    action.removeTempPlayList(0)
    action.removePlayedList(0)

    assert.ok(emitted.played.every(Array.isArray), 'playPlayedListChanged 必须始终派发数组')
    assert.ok(emitted.temp.every(Array.isArray), 'playTempPlayListChanged 必须始终派发数组')
    assert.deepEqual(emitted.temp[0].map(item => item.musicInfo.id), ['t2', 't1'])
    assert.deepEqual(emitted.temp[1].map(item => item.musicInfo.id), ['t1'])
    assert.deepEqual(emitted.played[1], [])
  } finally {
    global.state_event = prevStateEvent
  }
})

test('navigation push deduplicates rapid double taps and omits risky sharedElementTransitions', async() => {
  const pushCalls = []
  const commonState = { componentIds: { home: 'home_1' } }
  const themeState = { theme: { isDark: false, 'c-content-background': '#ffffff' } }
  const nav = loadTsModule('src/navigation/navigation.ts', {
    'react-native': { Dimensions: { get: () => ({ width: 390, height: 844 }) } },
    'react-native-navigation': {
      Navigation: {
        push: async(componentId, layout) => {
          pushCalls.push({ componentId, layout })
          return 'pushed'
        },
        setRoot: async() => 'root',
      },
    },
    './screenNames': {
      HOME_SCREEN: 'lxm.HomeScreen',
      PLAY_DETAIL_SCREEN: 'lxm.PlayDetailScreen',
      SONGLIST_DETAIL_SCREEN: 'lxm.SonglistDetailScreen',
      COMMENT_SCREEN: 'lxm.CommentScreen',
      ARTIST_SCREEN: 'lxm.ArtistScreen',
      ALBUM_SCREEN: 'lxm.AlbumScreen',
      ARTIST_SONGS_SCREEN: 'lxm.ArtistSongsScreen',
    },
    '@/store/theme/state': { default: themeState },
    '@/store/common/state': { default: commonState },
    './utils': { getStatusBarStyle: () => 'dark' },
    '@/utils/windowSizeTools': { windowSizeTools: { getSize: () => ({ width: 390, height: 844 }) } },
  })

  // 快速双击进入播放详情只允许压栈一次
  nav.pushPlayDetailScreen('home_1')
  nav.pushPlayDetailScreen('home_1')
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(pushCalls.length, 1)
  const playPushAnimations = pushCalls[0].layout.component.options.animations.push
  assert.equal(playPushAnimations.sharedElementTransitions, undefined)
  assert.equal(playPushAnimations.elementTransitions, undefined)

  // 已在播放详情页时不再叠栈
  commonState.componentIds.playDetail = 'pd_1'
  await new Promise(resolve => setTimeout(resolve, 470))
  nav.pushPlayDetailScreen('home_1')
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(pushCalls.length, 1)

  // Activity 重建触发 pushHomeScreen 后，残留 playDetail ID 与冷却锁应一并清空，不能永久阻塞入口
  await nav.pushHomeScreen()
  assert.equal(commonState.componentIds.playDetail, undefined)
  nav.pushPlayDetailScreen('home_2')
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(pushCalls.length, 2)

  // 歌单详情同样不使用高危 sharedElementTransitions
  nav.pushSonglistDetailScreen('home_2', { id: 'list_1', source: 'wy', name: 'Test', img: 'https://example.com/a.jpg' })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(pushCalls.length, 3)
  const songlistPushAnimations = pushCalls[2].layout.component.options.animations.push
  assert.equal(songlistPushAnimations.sharedElementTransitions, undefined)
  assert.equal(songlistPushAnimations.elementTransitions, undefined)
})

test('navigation utils deduplicate concurrent pop and tolerate dismissOverlay errors', async() => {
  let popCount = 0
  let overlayArg = null
  const utils = loadTsModule('src/navigation/utils.ts', {
    'react-native-navigation': {
      Navigation: {
        pop: async() => {
          popCount += 1
          await new Promise(resolve => setTimeout(resolve, 25))
          return 'ok'
        },
        popToRoot: async() => { throw new Error('already root') },
        popTo: async() => { throw new Error('missing') },
        dismissOverlay: async() => { throw new Error('not found') },
        showOverlay: async(layout) => {
          overlayArg = layout
          return layout.component.id ?? 'overlay'
        },
      },
    },
    './screenNames': { VERSION_MODAL: 'lxm.VersionModal', SYNC_MODE_MODAL: 'lxm.SyncModeModal' },
    '@/store/theme/state': { default: { theme: { isDark: false, 'c-content-background': '#ffffff' } } },
  })

  const [r1, r2] = await Promise.all([utils.pop('comp_1'), utils.pop('comp_1')])
  assert.equal(popCount, 1)
  assert.equal(r1, 'ok')
  assert.equal(r2, '')
  assert.equal(await utils.dismissOverlay('missing_overlay'), '')
  assert.equal(await utils.popToRoot('comp_1'), '')

  await utils.showSyncModeModal('sync_mode_modal_99')
  assert.equal(overlayArg.component.id, 'sync_mode_modal_99')
})

test('sync mode modal closes cleanly even if cancelled before native mount finishes', async() => {
  const dismissedIds = []
  let resolveShowOverlay = null
  let shownId = ''
  const syncState = { syncModeComponentId: '' }
  const listeners = new Map()
  const prevAppEvent = global.app_event
  global.app_event = {
    on(name, fn) { listeners.set(name, fn) },
    off(name) { listeners.delete(name) },
  }
  try {
    const syncCore = loadTsModule('src/core/sync.ts', {
      '@/navigation': {
        dismissOverlay: async(id) => { dismissedIds.push(id); return id },
        onModalDismissed: () => () => {},
        showSyncModeModal: async(id) => {
          shownId = id
          return new Promise(resolve => { resolveShowOverlay = () => resolve(id) })
        },
      },
      '@/store/sync/state': { default: syncState },
      '@/store/sync/action': {
        default: {
          setStatus() {},
          setMessage() {},
          setServerInfo() {},
          setSyncModeComponentId(id) { syncState.syncModeComponentId = id },
        },
      },
    })

    const selectionPromise = syncCore.selectSyncMode('TestServer', 'list')
    assert.ok(shownId.startsWith('sync_mode_modal_'))
    assert.equal(syncState.syncModeComponentId, shownId)

    // 模拟在 showOverlay 完成前连接即断开
    syncCore.removeSyncModeEvent()
    await assert.rejects(selectionPromise, /cancel/)
    assert.equal(syncState.syncModeComponentId, '')

    // 原生挂载后完成 showOverlay，应再次补发 dismissOverlay 确保无残留遮罩
    resolveShowOverlay()
    await new Promise(resolve => setTimeout(resolve, 10))
    assert.ok(dismissedIds.filter(id => id === shownId).length >= 2)
  } finally {
    global.app_event = prevAppEvent
  }
})

test('sync mode modal rejects instead of hanging when showOverlay fails', async() => {
  const syncState = { syncModeComponentId: '' }
  const listeners = new Map()
  const prevAppEvent = global.app_event
  global.app_event = {
    on(name, fn) { listeners.set(name, fn) },
    off(name) { listeners.delete(name) },
  }
  try {
    const syncCore = loadTsModule('src/core/sync.ts', {
      '@/navigation': {
        dismissOverlay: async() => '',
        onModalDismissed: () => () => {},
        showSyncModeModal: async() => '',
      },
      '@/store/sync/state': { default: syncState },
      '@/store/sync/action': {
        default: {
          setStatus() {},
          setMessage() {},
          setServerInfo() {},
          setSyncModeComponentId(id) { syncState.syncModeComponentId = id },
        },
      },
    })

    await assert.rejects(syncCore.selectSyncMode('BrokenHost', 'list'), /cancel/)
    assert.equal(syncState.syncModeComponentId, '')
    assert.equal(listeners.size, 0)
  } finally {
    global.app_event = prevAppEvent
  }
})

test('desktop lyric defaults to locked so floating overlay cannot trap touches', () => {
  const defaultSetting = loadTsModule('src/config/defaultSetting.ts', {
    './builtinUserApi': { BUILTIN_USER_API_ID: 'builtin_api' },
  }).default
  assert.equal(defaultSetting['desktopLyric.isLock'], true)
})

test('pager-view patch is applied and preserves gesture pairing and userInputEnabled restoration', () => {
  const patchScript = readText('dependencies-patch.js')
  const nestedHost = readText('node_modules/react-native-pager-view/android/src/main/java/com/reactnativepagerview/NestedScrollableHost.kt')
  const managerImpl = readText('node_modules/react-native-pager-view/android/src/main/java/com/reactnativepagerview/PagerViewViewManagerImpl.kt')

  assert.match(patchScript, /Verified Android touch and input patches: react-native-pager-view/)
  assert.match(nestedHost, /var userInputEnabled = true/)
  assert.match(nestedHost, /private fun finishGesture\(event: MotionEvent\)/)
  assert.match(nestedHost, /MotionEvent\.ACTION_CANCEL/)
  assert.match(nestedHost, /MotionEvent\.ACTION_POINTER_UP/)
  assert.match(nestedHost, /activePointerId/)
  assert.match(nestedHost, /SCROLL_STATE_DRAGGING/)
  assert.match(nestedHost, /canScrollAt\(/)
  assert.match(managerImpl, /parent\.isUserInputEnabled = host\.userInputEnabled/)
})

test('touch deadlock safeguards remain intact across sheets, masks, pager idle, and PlaybackCache', () => {
  const moreSheet = readText('src/screens/PlayDetail/components/PlayerMoreSheet.tsx')
  const artistPicker = readText('src/screens/PlayDetail/components/ArtistPicker.tsx')
  const modal = readText('src/components/common/Modal.tsx')
  const loadingMask = readText('src/components/common/LoadingMask.tsx')
  const searchTipList = readText('src/components/SearchTipList/index.tsx')
  const wallpaper = readText('src/components/common/WallpaperBackground.tsx')
  const versionModal = readText('src/navigation/components/VersionModal.tsx')
  const verticalMain = readText('src/screens/Home/Vertical/Main.tsx')
  const horizontalMain = readText('src/screens/Home/Horizontal/Main.tsx')
  const playerHook = readText('src/plugins/player/hook.ts')
  const playbackCache = readText('android/player-patches/PlaybackCache.java')

  assert.doesNotMatch(moreSheet, /if \(!finished\) return/)
  assert.doesNotMatch(artistPicker, /if \(!finished\) return/)
  assert.match(modal, /ke_jian_yin_yong/)
  assert.match(loadingMask, /pointerEvents=\{/)
  assert.match(loadingMask, /\{\s*finished\b/)
  assert.match(searchTipList, /pointerEvents=\{/)
  assert.match(searchTipList, /\{\s*finished\b/)
  assert.match(wallpaper, /<NativeWallpaperView[\s\S]*pointerEvents="none"/)
  assert.match(versionModal, /BackHandler/)
  assert.match(verticalMain, /KONG_XIAN_HUI_FU_CHAO_SHI_SETTLING_MS/)
  assert.match(horizontalMain, /global\.lx\.homePagerIdle = true/)
  assert.match(playerHook, /yi_xie_zai/)
  assert.doesNotMatch(playbackCache, /awaitTermination\(Long\.MAX_VALUE/)
  assert.match(playbackCache, /queryExecutor/)
})
