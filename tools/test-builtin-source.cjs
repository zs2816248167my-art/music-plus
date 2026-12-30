const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { test } = require('node:test')
const ts = require('typescript')

const root = path.resolve(__dirname, '..')

// Run project storage/init code with a clean in-memory store. The third-party
// script is data throughout these tests; it is never executed in Node.
function fixture() {
  const values = new Map()
  const cache = new Map()
  const setting = { 'common.apiSource': '' }
  const updates = []
  let available = []
  const noop = () => {}
  const storage = {
    getData: async key => values.get(key) ?? null,
    saveData: async (key, value) => { values.set(key, value) },
    getAllKeys: async () => [...values.keys()],
    saveDataMultiple: async entries => { entries.forEach(([key, value]) => values.set(key, value)) },
    removeData: async key => { values.delete(key) },
    removeDataMultiple: async keys => { keys.forEach(key => values.delete(key)) },
    getDataMultiple: async keys => keys.map(key => [key, values.get(key)]),
  }
  const stubs = {
    '@/plugins/storage': storage,
    '@/utils': { toOldMusicInfo: noop },
    '@/utils/common': { throttle: callback => callback },
    '@/utils/nativeModules/userApi': { onScriptAction: noop, sendAction: noop },
    '@/core/userApi': { log: {}, setUserApiList: list => { available = list }, setUserApiStatus: noop },
    '@/store/setting/state': { default: { setting } },
    'react-native-background-timer': { default: {} },
    '@/utils/tools': { confirmDialog: noop, openUrl: noop, tipDialog: noop },
    '@/core/common': { updateSetting: patch => { updates.push(patch); Object.assign(setting, patch) } },
    '@/utils/musicSdk/api-source-info': [
      { id: 'kw', disabled: false },
      { id: 'kg', disabled: false },
      { id: 'tx', disabled: false },
      { id: 'wy', disabled: false },
      { id: 'mg', disabled: false },
    ],
  }
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename).exports
    if (filename.endsWith('.json')) return JSON.parse(fs.readFileSync(filename, 'utf8'))
    const module = { exports: {} }
    cache.set(filename, module)
    const source = fs.readFileSync(filename, 'utf8')
    const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, resolveJsonModule: true } }).outputText
    function projectRequire(id) {
      const alias = id.startsWith('.') ? '@/' + path.relative(path.join(root, 'src'), path.resolve(path.dirname(filename), id)).replaceAll('\\', '/') : id
      if (Object.hasOwn(stubs, alias)) return stubs[alias]
      if (alias.endsWith('/request')) return { fetchData: noop }
      let target = alias.startsWith('@/') ? path.join(root, 'src', alias.slice(2)) : null
      assert.ok(target, `Unexpected dependency: ${id}`)
      if (!path.extname(target)) {
        target = fs.existsSync(target + '.ts') ? target + '.ts' : path.join(target, 'index.ts')
      }
      return load(target)
    }
    new Function('module', 'exports', 'require', output)(module, module.exports, projectRequire)
    return module.exports
  }
  return { load, values, setting, updates, getAvailable: () => available }
}

test('fresh storage exposes the pinned script without storing/downloading it', async () => {
  const f = fixture()
  const data = f.load(path.join(root, 'src/utils/data.ts'))
  const defaults = f.load(path.join(root, 'src/config/defaultSetting.ts')).default
  const builtin = f.load(path.join(root, 'src/config/builtinUserApi.ts'))
  const list = await data.getUserApiList()
  assert.equal(list.length, 6)
  assert.deepEqual(list.map(item => item.id), [
    'user_api_builtin_fish',
    'user_api_builtin_dialen',
    'user_api_builtin_sixinone',
    'user_api_builtin_molan',
    'user_api_builtin_helloworld',
    'user_api_builtin_stellarwave',
  ])
  assert.equal(defaults['common.apiSource'], 'user_api_builtin_fish')
  const expectedHashes = {
    user_api_builtin_fish: 'a711e152c4f28c32fd46b38839a70f476e0b669905773a90e2ce63246136af47',
    user_api_builtin_dialen: '8f5ff54dbe6f0627a1a16b90d2853431768b95aa84fc46443a7dbc57c26bb496',
    user_api_builtin_sixinone: '57718d45ea8a9358f23df6339281d1ed0846348e95658b494de22d01120f7061',
    user_api_builtin_molan: '0caf26e8d20b6546c0487c7f69701926b52140f3c0be5138580d7ceddfc8cc2e',
    user_api_builtin_helloworld: '32ff5f7b44c1d7d038cb548cb6fac0349befb538bdae26fb658684115e823427',
    user_api_builtin_stellarwave: 'd186346cec8f813dc447bebcc4d5a29a5ad41f62c90102edb196d67cc870eaf2',
  }
  for (const item of list) {
    const script = await data.getUserApiScript(item.id)
    const digest = createHash('sha256').update(script).digest('hex')
    assert.equal(digest, expectedHashes[item.id])
    assert.equal(digest, createHash('sha256').update(builtin.getBuiltinUserApiScript(item.id)).digest('hex'))
  }
  assert.equal(f.values.size, 0)
})

test('import, export and removal preserve imported scripts and the built-in entry', async () => {
  const f = fixture()
  const data = f.load(path.join(root, 'src/utils/data.ts'))
  const builtins = await data.getUserApiList()
  const builtin = builtins[0]
  const script = '/*!\n * @name Local contract fixture\n * @version 1.0.0\n */\n'
  const imported = await data.addUserApi(script)
  assert.equal((await data.getUserApiList()).length, 7)
  assert.equal(await data.getUserApiScript(imported.id), script)
  assert.equal((await data.getUserApiList()).filter(item => item.id === builtin.id).length, 1)
  const afterRemoval = await data.removeUserApi([imported.id])
  assert.deepEqual(afterRemoval.map(item => item.id), builtins.map(item => item.id))
  const afterBuiltinRemoval = await data.removeUserApi([builtin.id])
  assert.deepEqual(afterBuiltinRemoval.map(item => item.id), builtins.map(item => item.id))
  assert.equal(await data.getUserApiScript(imported.id), '')
  assert.ok((await data.getUserApiScript(builtin.id)).length > 100000)
})

test('startup seeds an unset source and preserves an existing selection', async () => {
  const fresh = fixture()
  const init = fresh.load(path.join(root, 'src/core/init/userApi/index.ts')).default
  await init(fresh.setting)
  assert.equal(fresh.setting['common.apiSource'], 'user_api_builtin_fish')
  assert.equal(fresh.getAvailable()[0].id, 'user_api_builtin_fish')
  assert.equal(fresh.updates.length, 1)
  const existing = fixture()
  existing.setting['common.apiSource'] = 'kw'
  await existing.load(path.join(root, 'src/core/init/userApi/index.ts')).default(existing.setting)
  assert.equal(existing.setting['common.apiSource'], 'kw')
  assert.equal(existing.updates.length, 0)
  const invalid = fixture()
  invalid.setting['common.apiSource'] = 'user_api_missing'
  await invalid.load(path.join(root, 'src/core/init/userApi/index.ts')).default(invalid.setting)
  assert.equal(invalid.setting['common.apiSource'], 'user_api_builtin_fish')
  assert.equal(invalid.updates.length, 1)
})
