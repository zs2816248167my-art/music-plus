const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { test } = require('node:test')
const ts = require('typescript')

const file = path.join(__dirname, '../src/screens/Home/Views/SongList/ImportPlaylist.tsx')
const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
}).outputText
const flush = () => new Promise(resolve => setImmediate(resolve))
const detail = id => ({ name: `歌单 ${id}`, songs: [{ id: `wy_${id}` }] })
const toMD5 = value => createHash('md5').update(value).digest('hex')
const jsx = (type, props) => ({ type, props })

function nodes(root) {
  if (Array.isArray(root)) return root.flatMap(nodes)
  if (!root || typeof root != 'object') return []
  return [root, ...nodes(root.props.children)]
}

function mount(t, {
  resolve = async(input, source) => ({ source, id: input }),
  load = async(_source, id) => detail(id),
  save = async() => {},
} = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const env = { visible: true, userList: [], resolves: [], loads: [], saves: [], toasts: [], closes: 0, dismisses: 0, timeouts: 0, lateUpdates: 0 }
  const slots = []
  const commits = []
  let cursor
  let mounted = true
  const dependencies = {
    react: {
      useRef: initial => (slots[cursor++] ??= { current: initial }),
      useState: initial => {
        const state = (slots[cursor++] ??= { value: initial })
        return [state.value, value => { if (mounted) state.value = value; else env.lateUpdates++ }]
      },
      useLayoutEffect: (effect, deps) => {
        const index = cursor++
        const previous = slots[index]
        if (previous && deps.every((dep, i) => Object.is(dep, previous.deps[i]))) return
        commits.push(() => {
          previous?.cleanup?.()
          slots[index] = { deps, cleanup: effect() }
        })
      },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'react-native': { Keyboard: { dismiss: () => { env.dismisses++ } }, Modal: 'Modal', TouchableOpacity: 'Button', View: 'View' },
    '@/components/common/InlineOptions': { default: 'Platforms', OFFICIAL_PLATFORMS: [] },
    '@/components/common/Input': { default: 'Input' },
    '@/components/common/Text': { default: 'Text' },
    '@/store/theme/hook': { useTheme: () => ({}) },
    '@/store/list/state': { default: { userList: env.userList } },
    '@/core/songlistImport': {
      resolvePlaylistImport: (...args) => { env.resolves.push(args); return resolve(...args) },
      loadPlaylistImport: (...args) => { env.loads.push(args); return load(...args) },
    },
    '@/core/list': { createList: params => { env.saves.push(params); return save(params) } },
    '@/utils/tools': { toMD5, toast: message => { env.toasts.push(message) } },
  }
  const module = { exports: {} }
  // eslint-disable-next-line no-new-func
  new Function('exports', 'require', 'setTimeout', code)(module.exports, id => {
    assert.ok(Object.hasOwn(dependencies, id), `Unexpected dependency: ${id}`)
    return dependencies[id]
  }, (callback, delay) => setTimeout(() => { env.timeouts++; callback() }, delay))
  const onClose = () => { env.closes++; env.visible = false }
  const renderComponent = () => {
    cursor = 0
    return module.exports.default({ visible: env.visible, onClose })
  }
  env.render = () => {
    let root = renderComponent()
    // 在提交时运行可见性清理，并读取 layout effect 更新后的 UI。
    if (commits.length) {
      for (const commit of commits.splice(0)) commit()
      root = renderComponent()
    }
    const tree = nodes(root)
    const [dismiss, submit] = tree.filter(node => node.type == 'Button').map(node => node.props)
    return {
      modal: root.props,
      dismiss,
      submit,
      input: tree.find(node => node.type == 'Input').props,
      platforms: tree.find(node => node.type == 'Platforms').props,
      text: tree.filter(node => node.type == 'Text').map(node => node.props.children).join('\n'),
    }
  }
  env.fill = value => env.render().input.onChangeText(value)
  env.import = () => env.render().submit.onPress()
  env.reopen = () => { env.render(); env.visible = true; env.render() }
  env.unmount = () => {
    mounted = false
    for (const slot of slots) slot.cleanup?.()
  }
  return env
}

test('收起键盘后只发一个请求，保留来源与 ID，保存完成后才提示成功', async(t) => {
  const network = Promise.withResolvers()
  const disk = Promise.withResolvers()
  const env = mount(t, {
    resolve: async() => {
      assert.equal(env.dismisses, 1)
      return { source: 'wy', id: '41' }
    },
    load: () => network.promise,
    save: () => disk.promise,
  })
  assert.equal(env.render().submit.disabled, true)
  env.import()
  env.render().platforms.onChange('tx')
  const input = '分享 https://music.163.com/playlist?id=41'
  env.fill(` ${input} `)
  const { onPress } = env.render().submit
  onPress()
  onPress()
  await flush()
  const signal = env.resolves[0][2]
  assert.equal(env.resolves.length, 1)
  assert.deepEqual(env.resolves[0], [input, 'tx', signal])
  assert.deepEqual(env.loads, [['wy', '41', signal]])
  const reading = env.render()
  assert.equal(reading.submit.disabled, true)
  assert.equal(reading.input.editable, false)
  assert.ok(!reading.dismiss.disabled)
  assert.equal(reading.dismiss.children.props.children, '取消')

  const { name, songs } = detail('41')
  network.resolve({ name, songs })
  await flush()
  const writing = env.render()
  assert.deepEqual(env.saves, [{ id: `wy_${toMD5('wy__41')}`, name, list: songs, source: 'wy', sourceListId: '41' }])
  assert.ok(!writing.dismiss.disabled)
  assert.equal(writing.dismiss.children.props.children, '关闭')
  assert.match(writing.text, /关闭后仍会继续保存/)
  t.mock.timers.tick(30_000)
  assert.equal(signal.aborted, false)
  assert.equal(env.timeouts, 0)
  assert.equal(env.closes, 0)
  assert.deepEqual(env.toasts, [])
  disk.resolve()
  await flush()
  assert.equal(env.closes, 1)
  assert.deepEqual(env.toasts, ['已导入 1 首歌曲'])
  assert.equal(env.render().input.value, '')
})

async function pendingSave(t) {
  const disk = Promise.withResolvers()
  const env = mount(t, { save: () => disk.promise })
  env.fill('41')
  env.import()
  await flush()
  assert.equal(env.saves.length, 1)
  return { env, disk }
}

test('保存中可关闭；再次打开仍显示保存中且不重复提交', async(t) => {
  const { env, disk } = await pendingSave(t)
  env.render().dismiss.onPress()
  assert.equal(env.visible, false)
  assert.equal(env.closes, 1)
  assert.equal(env.loads[0][2].aborted, false)

  env.reopen()
  const savedInProgress = env.render()
  assert.match(savedInProgress.text, /正在保存歌单/)
  assert.equal(savedInProgress.input.editable, false)
  assert.equal(savedInProgress.submit.disabled, true)
  savedInProgress.submit.onPress()
  assert.equal(env.resolves.length, 1)
  assert.equal(env.saves.length, 1)
  disk.resolve()
  await flush()
  assert.equal(env.closes, 2)
  assert.equal(env.visible, false)
  assert.deepEqual(env.toasts, ['已导入 1 首歌曲'])
})

for (const outcome of ['成功', '失败']) {
  test(`保存中系统返回只隐藏弹窗，后台保存${outcome}只提示一次`, async(t) => {
    const { env, disk } = await pendingSave(t)
    env.render().modal.onRequestClose()
    assert.equal(env.visible, false)
    assert.equal(env.closes, 1)
    assert.equal(env.loads[0][2].aborted, false)
    if (outcome == '成功') {
      // 可见性更新前就保存完成，也不重复关闭。
      disk.resolve()
    } else {
      env.render()
      disk.reject(new Error('Disk storage failed'))
    }
    await flush()
    assert.equal(env.closes, 1)
    assert.equal(env.saves.length, 1)
    assert.deepEqual(env.toasts, [outcome == '成功' ? '已导入 1 首歌曲' : '未能完成保存，歌单可能已创建，请先到「我的歌单」查看'])
    env.reopen()
    assert.equal(env.render().input.value, outcome == '成功' ? '' : '41')
    assert.equal(env.render().input.editable, true)
    assert.doesNotMatch(env.render().text, /正在保存|未能完成保存/)
  })
}

test('保存期间卸载时等后台保存完成，不更新已卸载的弹窗', async(t) => {
  const { env, disk } = await pendingSave(t)
  env.unmount()
  assert.equal(env.loads[0][2].aborted, false)
  disk.resolve()
  await flush()
  assert.equal(env.closes, 0)
  assert.equal(env.lateUpdates, 0)
  assert.deepEqual(env.toasts, ['已导入 1 首歌曲'])
})

test('取消按钮立即中止链接解析，旧解析结果不能开始读取曲目', async(t) => {
  const old = Promise.withResolvers()
  const next = Promise.withResolvers()
  const env = mount(t, { resolve: input => (input == '41' ? old : next).promise })
  env.fill('41')
  env.import()
  const reading = env.render()
  assert.ok(!reading.dismiss.disabled)
  assert.equal(reading.dismiss.children.props.children, '取消')
  reading.dismiss.onPress()
  assert.equal(env.closes, 1)
  assert.equal(env.resolves[0][2].aborted, true)
  reading.submit.onPress() // visible 尚未更新时，迟到的点击也不能启动任务。
  assert.equal(env.resolves.length, 1)
  env.reopen()
  env.fill('42')
  env.import()
  old.resolve({ source: 'wy', id: '41' })
  await flush()
  assert.deepEqual(env.loads, [])
  assert.equal(env.render().submit.disabled, true)
  next.resolve({ source: 'wy', id: '42' })
  await flush()
  assert.deepEqual(env.saves.map(item => item.sourceListId), ['42'])
})

for (const outcome of ['成功', '失败']) {
  test(`系统返回取消读取后，旧读取${outcome}不影响新请求`, async(t) => {
    const old = Promise.withResolvers()
    const next = Promise.withResolvers()
    const env = mount(t, { load: (_source, id) => (id == '41' ? old : next).promise })
    env.fill('41')
    env.import()
    await flush()
    env.render().modal.onRequestClose()
    assert.equal(env.closes, 1)
    assert.equal(env.loads[0][2].aborted, true)
    env.reopen()
    env.fill('42')
    env.import()
    await flush()
    if (outcome == '成功') old.resolve(detail('41'))
    else old.reject(new Error('旧请求失败'))
    await flush()
    assert.equal(env.loads[1][2].aborted, false)
    assert.equal(env.render().submit.disabled, true)
    assert.match(env.render().text, /正在读取歌单/)
    assert.doesNotMatch(env.render().text, /旧请求失败/)
    assert.deepEqual(env.saves, [])
    assert.deepEqual(env.toasts, [])
    assert.equal(env.closes, 1)
    next.resolve(detail('42'))
    await flush()
    assert.deepEqual(env.saves.map(item => item.sourceListId), ['42'])
  })
}

for (const phase of ['解析链接', '读取曲目']) {
  test(`${phase}超过整个网络操作的 30 秒预算后可立即重试`, async(t) => {
    const resolving = Promise.withResolvers()
    const loading = Promise.withResolvers()
    const env = mount(t, {
      resolve: async(input, source) => env.resolves.length == 1 ? resolving.promise : { source, id: input },
      load: async(_source, id, signal) => signal === env.resolves[0][2] ? loading.promise : detail(id),
    })
    env.fill('41')
    env.import()
    t.mock.timers.tick(20_000)
    if (phase == '读取曲目') {
      resolving.resolve({ source: 'wy', id: '41' })
      await flush()
      assert.equal(env.loads.length, 1)
    }
    t.mock.timers.tick(9_999)
    assert.equal(env.render().submit.disabled, true)
    t.mock.timers.tick(1)
    assert.equal(env.resolves[0][2].aborted, true)
    assert.equal(env.render().submit.disabled, false)
    assert.match(env.render().text, /读取歌单超时/)
    assert.equal(env.closes, 0)
    env.import()
    if (phase == '解析链接') resolving.resolve({ source: 'wy', id: '41' })
    else loading.resolve({ ...detail('41'), name: '旧超时歌单' })
    await flush()
    assert.equal(env.resolves.length, 2)
    assert.equal(env.resolves[1][2].aborted, false)
    assert.equal(env.loads.length, phase == '解析链接' ? 1 : 2)
    assert.deepEqual(env.saves.map(item => [item.sourceListId, item.name]), [['41', '歌单 41']])
    assert.deepEqual(env.toasts, ['已导入 1 首歌曲'])
  })
}

test('兼容原始与带前缀的重复 ID，并在保存前再检查一次', async(t) => {
  const waiting = Promise.withResolvers()
  const env = mount(t, { load: () => waiting.promise })
  env.fill('41')
  for (const sourceListId of ['41', 'wy__41']) {
    env.userList.push({ source: 'wy', sourceListId })
    env.import()
    await flush()
    assert.match(env.render().text, /该歌单已在我的歌单中，无需重复导入/)
    assert.deepEqual(env.loads, [])
    env.userList.pop()
  }
  env.import()
  await flush()
  assert.equal(env.loads.length, 1)
  env.userList.push({ source: 'wy', sourceListId: '41' })
  waiting.resolve(detail('41'))
  await flush()
  assert.match(env.render().text, /该歌单已在我的歌单中，无需重复导入/)
  assert.deepEqual(env.saves, [])
})

test('展示核心中文错误；保存异常提醒检查可能已写入的歌单', async(t) => {
  const env = mount(t, {
    load: async(_source, id) => {
      if (id == '41') throw new Error('该歌单可能未公开，请检查分享链接')
      return detail(id)
    },
    save: async() => { throw new Error('Disk storage failed') },
  })
  env.fill('41')
  env.import()
  await flush()
  assert.match(env.render().text, /该歌单可能未公开，请检查分享链接/)
  assert.equal(env.render().submit.disabled, false)
  env.fill('42')
  env.import()
  await flush()
  assert.match(env.render().text, /歌单可能已创建，请先到「我的歌单」查看/)
  assert.doesNotMatch(env.render().text, /Disk storage failed/)
  assert.ok(!env.render().dismiss.disabled)
  assert.equal(env.closes, 0)
  assert.deepEqual(env.toasts, [])
})

test('外部隐藏和卸载都会作废旧请求，不留超时或 UI 更新', async(t) => {
  const older = Promise.withResolvers()
  const newer = Promise.withResolvers()
  const env = mount(t, { load: (_source, id) => (id == '41' ? older : newer).promise })
  env.fill('41')
  env.import()
  await flush()
  env.visible = false
  env.render()
  assert.equal(env.loads[0][2].aborted, true)
  env.reopen()
  env.fill('42')
  env.import()
  await flush()
  env.unmount()
  assert.equal(env.loads[1][2].aborted, true)
  older.reject(new Error('旧请求失败'))
  newer.resolve(detail('42'))
  t.mock.timers.tick(30_000)
  await flush()
  assert.deepEqual(env.saves, [])
  assert.deepEqual(env.toasts, [])
  assert.equal(env.closes, 0)
  assert.equal(env.timeouts, 0)
  assert.equal(env.lateUpdates, 0)
})
