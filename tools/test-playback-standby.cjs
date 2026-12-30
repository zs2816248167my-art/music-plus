const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const { test } = require('node:test')

function loadCommonJs(file, dependencies = {}) {
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  }).outputText
  const exports = {}
  new Function('exports', 'require', source)(exports, id => dependencies[id] ?? {}) // eslint-disable-line no-new-func
  return exports
}

test('platform defaults rank builtins without mutating input', () => {
  const rel = loadCommonJs('src/core/player/sourceReliability.ts', {
    '@/plugins/storage': { saveData: async() => {} },
  })
  const expected = {
    wy: 'stellarwave molan fish sixinone helloworld dialen',
    tx: 'sixinone fish molan stellarwave dialen helloworld',
    kw: 'helloworld molan dialen sixinone fish stellarwave',
    kg: 'fish molan sixinone dialen helloworld stellarwave',
    mg: 'molan fish sixinone dialen helloworld stellarwave',
  }
  for (const [source, names] of Object.entries(expected)) {
    const ids = names.split(' ').map(name => 'user_api_builtin_' + name)
    assert.deepEqual(rel.getPreferredBuiltinApiOrder(source), ids)
    assert.deepEqual(rel.rankBuiltinApiIds(source, Object.freeze([...ids].reverse())), ids)
  }
  rel.playbackSources.recordLatency('user_api_builtin_dialen', 'wy', 100)
  assert.equal(rel.rankBuiltinApiIds('wy', rel.getPreferredBuiltinApiOrder('wy'))[0], 'user_api_builtin_dialen')
})

test('encrypted audio detection uses only the pathname suffix', () => {
  const { isEncryptedAudioUrl } = loadCommonJs('src/core/player/urlResolver.ts')
  for (const ext of 'mgg mflac mflac0 mflac1 qmc qmc0 qmc3 qmcflac kgm kgma vpr ncm tm0 tm2 tm3 tm6 kwm'.split(' ')) {
    assert.equal(isEncryptedAudioUrl('https://cdn.test/a.' + ext.toUpperCase() + '?x=.mp3#part'), true)
  }
  for (const url of ['https://a.mgg', 'https://cdn.test/a.mgg.mp3', 'https://cdn.test/a.flac?x=.mgg', 'https://cdn.test/a.mp3#x.qmc']) {
    assert.equal(isEncryptedAudioUrl(url), false)
  }
})

test('standbys send legacy metadata and cancel only their own HTTP generation', async() => {
  const apis = ['fish', 'sixinone', 'stellarwave'].map(name => ({ id: 'user_api_builtin_' + name }))
  const setting = { 'common.apiSource': apis[0].id }
  const loaded = []
  const sent = []
  const aborted = []
  let emit
  global.lx = { apiInitPromise: [null, true] }
  global.state_event = { apiSourceUpdated() {} }
  const api = loadCommonJs('src/core/init/userApi/index.ts', {
    '@/utils': loadCommonJs('src/utils/index.ts'),
    '@/core/userApi': { setUserApiList() {}, setUserApiStatus() {} },
    '@/store/setting/state': { default: { setting } },
    '@/utils/data': { getUserApiList: async() => apis, getUserApiScript: async() => 'script' },
    '@/config/builtinUserApi': { BUILTIN_USER_APIS: apis, isBuiltinUserApiId: () => true },
    'react-native-background-timer': { default: { setTimeout: () => 1, clearTimeout() {} } },
    './request': { fetchData: url => ({ request: Promise.withResolvers().promise, abort: () => aborted.push(url) }) },
    '@/utils/nativeModules/userApi': {
      onScriptAction: fn => { emit = fn },
      hasMultiRuntimeSupport: () => true,
      loadScript: (info, runtimeId) => loaded.push([info.id, runtimeId]),
      sendAction: (_, data, runtimeId) => sent.push([runtimeId, data.data.info.musicInfo]),
    },
  })
  await api.default(setting)
  const init = (id, runtimeId) => emit({
    action: 'init', runtimeId, data: { status: true, info: { id, sources: { kg: { type: 'music', actions: ['musicUrl'], qualitys: ['128k'] } } } },
  })
  init(apis[0].id, 'default')
  await Promise.resolve()
  assert.deepEqual(loaded, [[apis[2].id, 'standby'], [apis[1].id, 'standby2']])
  for (const args of loaded) init(...args)
  const [first, second] = global.lx.standbyUserApis
  assert.equal(first, global.lx.standbyUserApi)
  const start = (adapter, key, runtimeId) => {
    const task = adapter.requestMusicUrl('kg', { source: 'kg', meta: { songId: key, hash: 'hash' } }, '128k')
    emit({ action: 'request', runtimeId, data: { requestKey: key, url: key, options: {} } })
    return task
  }
  const old = start(first, 'old', 'standby')
  const current = start(first, 'new', 'standby')
  const other = start(second, 'other', 'standby2')
  assert.deepEqual(sent.map(([runtime, info]) => [runtime, info.songmid, info.hash]), [
    ['standby', 'old', 'hash'], ['standby', 'new', 'hash'], ['standby2', 'other', 'hash'],
  ])
  old.cancel()
  assert.deepEqual(aborted, ['old'])
  current.cancel()
  other.cancel()
  await Promise.all([old, current, other].map(async task => assert.rejects(task.promise, /canceled/)))
})
