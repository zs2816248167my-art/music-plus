const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const { test } = require('node:test')

function load(file, dependencies) {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  new Function('module', 'exports', 'require', code)(module, module.exports, id => { // eslint-disable-line no-new-func
    assert.ok(Object.hasOwn(dependencies, id), `Unexpected dependency: ${id}`)
    return dependencies[id]
  })
  return module.exports
}

test('MemoryLru coalesces in-flight loads, serves fresh cache hits, and refreshes stale entries via SWR', async() => {
  const { MemoryLru } = load('src/utils/memoryLru.ts', {})
  const cache = new MemoryLru(4, 30)
  let calls = 0
  const loader = async() => {
    calls += 1
    await new Promise(resolve => setTimeout(resolve, 15))
    return `value-${calls}`
  }

  const [first, second] = await Promise.all([
    cache.getOrLoad('k1', loader, { ttlMs: 40, staleWhileRevalidateMs: 120 }),
    cache.getOrLoad('k1', loader, { ttlMs: 40, staleWhileRevalidateMs: 120 }),
  ])
  assert.equal(first, 'value-1')
  assert.equal(second, 'value-1')
  assert.equal(calls, 1)

  const cached = await cache.getOrLoad('k1', loader, { ttlMs: 40, staleWhileRevalidateMs: 120 })
  assert.equal(cached, 'value-1')
  assert.equal(calls, 1)

  await new Promise(resolve => setTimeout(resolve, 55))
  const stale = await cache.getOrLoad('k1', loader, { ttlMs: 40, staleWhileRevalidateMs: 120 })
  assert.equal(stale, 'value-1')
  await new Promise(resolve => setTimeout(resolve, 35))
  const refreshed = await cache.getOrLoad('k1', loader, { ttlMs: 40, staleWhileRevalidateMs: 120 })
  assert.equal(refreshed, 'value-2')
  assert.equal(calls, 2)
})

test('Android aggregate search streams fast sources first, caps slow sources with soft timeout, and caches repeated queries', async() => {
  const memoryLru = load('src/utils/memoryLru.ts', {})
  const listUpdates = []
  let wyCalls = 0
  let txCalls = 0
  const state = {
    sources: ['all', 'wy', 'tx'],
    listInfos: {
      all: { key: '', list: [], limit: 30 },
      wy: { key: '', list: [], limit: 30 },
      tx: { key: '', list: [], limit: 30 },
    },
  }
  const actions = {
    setSource: () => {},
    setSearchText: () => {},
    setListInfo: (results) => {
      const merged = Array.isArray(results) ? results.flatMap(item => item.list ?? []) : (results.list ?? [])
      listUpdates.push(merged.map(item => item.id))
      state.listInfos.all.list = merged
      return merged
    },
    clearListInfo: () => {},
  }
  const sdk = {
    wy: {
      musicSearch: {
        search: async() => {
          wyCalls += 1
          await new Promise(resolve => setTimeout(resolve, 15))
          return { allPage: 1, limit: 30, source: 'wy', total: 1, list: [{ id: 'wy_1', name: 'Fast Song' }] }
        },
      },
    },
    tx: {
      musicSearch: {
        search: async() => {
          txCalls += 1
          await new Promise(resolve => setTimeout(resolve, 80))
          return { allPage: 1, limit: 30, source: 'tx', total: 1, list: [{ id: 'tx_1', name: 'Slower Song' }] }
        },
      },
    },
  }

  const core = load('src/core/search/music.ts', {
    '@/store/search/music/state': { default: state },
    '@/store/search/music/action': { default: actions },
    '@/utils/musicSdk': { default: sdk },
    '@/utils/memoryLru': memoryLru,
  })

  const first = await core.search('晴天', 1, 'all')
  assert.deepEqual(first.map(item => item.id), ['wy_1', 'tx_1'])
  // Fast source streamed to UI before slow source completed
  assert.ok(listUpdates.some(ids => ids.length === 1 && ids[0] === 'wy_1'))
  assert.equal(wyCalls, 1)
  assert.equal(txCalls, 1)

  // Reset listInfo key to verify MemoryLru serves cached results without hitting SDK again
  state.listInfos.all.key = ''
  state.listInfos.all.list = []
  const startedAt = performance.now()
  const second = await core.search('晴天', 1, 'all')
  const elapsedMs = performance.now() - startedAt
  assert.deepEqual(second.map(item => item.id), ['wy_1', 'tx_1'])
  assert.equal(wyCalls, 1)
  assert.equal(txCalls, 1)
  assert.ok(elapsedMs < 20, `Expected cached search < 20ms, got ${elapsedMs}ms`)
})
