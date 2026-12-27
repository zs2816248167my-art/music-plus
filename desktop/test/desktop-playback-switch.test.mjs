import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { Script } from 'node:vm'

const require = createRequire(import.meta.url)
const ts = require('typescript')

const source = await readFile(new URL('../src/renderer/ui/playbackSlotGuard.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText
const moduleValue = { exports: {} }
new Script(`(function (require, module, exports) { ${compiled}\n })`)
  .runInThisContext()(require, moduleValue, moduleValue.exports)
const { PlaybackSlotGuard, canReuseAudioSource, canResumeAudioElement } = moduleValue.exports

const utilsSource = await readFile(new URL('../src/renderer/ui/utils.ts', import.meta.url), 'utf8')
const utilsCompiled = ts.transpileModule(utilsSource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText
const utilsModule = { exports: {} }
new Script(`(function (require, module, exports) { ${utilsCompiled}\n })`)
  .runInThisContext()(require, utilsModule, utilsModule.exports)
const { isUnsupportedMediaError, isAbortPlaybackError, formatPlaybackError } = utilsModule.exports

const createAudio = (src = '') => ({
  paused: true,
  src,
  currentTime: 0,
  preload: 'auto',
  pauseCalls: 0,
  loadCalls: 0,
  pause() {
    this.paused = true
    this.pauseCalls += 1
  },
  load() {
    this.loadCalls += 1
  },
})

test('切歌进入 resolve 期间旧槽立刻暂停且旧槽事件被忽略', () => {
  const guard = new PlaybackSlotGuard()
  const oldAudio = createAudio('old.mp3')
  const seq = guard.nextSequence()
  guard.setActiveSlot(0)
  guard.bindSlot(0, seq)

  const nextSeq = guard.nextSequence()
  guard.pauseAll([oldAudio])
  guard.unbindAll()

  assert.equal(oldAudio.paused, true)
  assert.equal(oldAudio.pauseCalls, 1)
  assert.equal(guard.canAcceptSlotEvent(0, seq), false)
  assert.equal(guard.isCurrent(nextSeq), true)
})

test('切歌 resolve 失败时旧歌不会继续播放', async () => {
  const guard = new PlaybackSlotGuard()
  const oldAudio = createAudio('old.mp3')
  oldAudio.paused = false
  const seq = guard.nextSequence()
  guard.setActiveSlot(0)
  guard.bindSlot(0, seq)

  guard.pauseAll([oldAudio])
  guard.unbindAll()
  const errorSeq = guard.seq
  await Promise.reject(new Error('resolve failed')).catch(() => {
    if (guard.isCurrent(errorSeq)) {
      guard.pauseAll([oldAudio])
      guard.unbindAll()
    }
  })

  assert.equal(errorSeq, seq)
  assert.equal(oldAudio.paused, true)
  assert.equal(oldAudio.pauseCalls, 2)
  assert.equal(guard.canAcceptSlotEvent(0, seq), false)
})

test('快速连切 A → B → C 时晚到的 B play 会自动暂停且不能覆盖 C', async () => {
  const guard = new PlaybackSlotGuard()
  const bAudio = createAudio('b.mp3')
  const cAudio = createAudio('c.mp3')
  const seqA = guard.nextSequence()
  guard.bindSlot(0, seqA)
  const seqB = guard.nextSequence()
  guard.bindSlot(0, seqB)
  const lateBPlay = Promise.resolve().then(() => undefined)

  const seqC = guard.nextSequence()
  guard.setActiveSlot(1)
  guard.bindSlot(1, seqC)
  await lateBPlay

  assert.equal(guard.pauseIfStale(bAudio, seqB), true)
  assert.equal(bAudio.paused, true)
  assert.equal(guard.isSlotBound(1, seqC), true)
  assert.equal(guard.canAcceptSlotEvent(1, seqC), true)
  assert.equal(guard.canAcceptSlotEvent(0, seqB), false)
  assert.equal(cAudio.pauseCalls, 0)
})

test('备槽预热 prefetch 晚于切歌返回时不会污染新备槽', () => {
  const guard = new PlaybackSlotGuard()
  const standbyAudio = createAudio()
  const requestSeq = guard.nextSequence()
  let accepted = false
  guard.nextSequence()

  const applied = guard.applyPrefetchToStandby({
    requestSeq,
    key: 'track-b',
    currentKey: 'track-c',
    standbySlot: 1,
    audio: standbyAudio,
    resolved: { url: 'b.mp3' },
    getUrl: (resolved) => resolved.url,
    accept: () => { accepted = true },
  })

  assert.equal(applied, false)
  assert.equal(accepted, false)
  assert.equal(standbyAudio.src, '')
  assert.equal(standbyAudio.loadCalls, 0)
})

test('正常命中备槽秒切时旧槽暂停、新槽绑定当前 seq 并正常上报进度', () => {
  const guard = new PlaybackSlotGuard()
  const oldAudio = createAudio('a.mp3')
  const standbyAudio = createAudio('b.mp3')
  const seqA = guard.nextSequence()
  guard.setActiveSlot(0)
  guard.bindSlot(0, seqA)

  const seqB = guard.nextSequence()
  guard.pauseAll([oldAudio, standbyAudio])
  guard.setActiveSlot(1)
  guard.bindSlot(1, seqB)
  standbyAudio.paused = false

  assert.equal(oldAudio.paused, true)
  assert.equal(guard.canAcceptSlotEvent(0, seqA), false)
  assert.equal(guard.canAcceptSlotEvent(1, seqB), true)
  assert.equal(guard.isSlotBound(1, seqB), true)
})

test('未切歌且下一曲一致时备槽预热正常生效，且不会覆盖活跃槽', () => {
  const guard = new PlaybackSlotGuard()
  const standbyAudio = createAudio()
  const requestSeq = guard.nextSequence()
  guard.setActiveSlot(0)
  guard.bindSlot(0, requestSeq)
  let prepared = null

  const blocked = guard.applyPrefetchToStandby({
    requestSeq,
    key: 'track-next',
    currentKey: 'track-next',
    standbySlot: 0,
    audio: standbyAudio,
    resolved: { url: 'next.mp3' },
    getUrl: (resolved) => resolved.url,
    accept: (value) => { prepared = value },
  })
  assert.equal(blocked, false)
  assert.equal(prepared, null)

  const applied = guard.applyPrefetchToStandby({
    requestSeq,
    key: 'track-next',
    currentKey: 'track-next',
    standbySlot: 1,
    audio: standbyAudio,
    resolved: { url: 'next.mp3' },
    getUrl: (resolved) => resolved.url,
    accept: (value) => { prepared = value },
  })
  assert.equal(applied, true)
  assert.equal(standbyAudio.src, 'next.mp3')
  assert.equal(standbyAudio.loadCalls, 1)
  assert.equal(prepared.slot, 1)
})

test('媒体元素报错、无源或未加载元数据时不复用同源也不允许直接 resume', () => {
  assert.equal(canReuseAudioSource({ src: 'http://127.0.0.1/a', readyState: 2, networkState: 1, error: null }, 'http://127.0.0.1/a'), true)
  assert.equal(canReuseAudioSource({ src: 'http://127.0.0.1/a', readyState: 2, networkState: 1, error: { code: 4 } }, 'http://127.0.0.1/a'), false)
  assert.equal(canReuseAudioSource({ src: 'http://127.0.0.1/a', readyState: 2, networkState: 3, error: null }, 'http://127.0.0.1/a'), false)
  assert.equal(canReuseAudioSource({ src: 'http://127.0.0.1/a', readyState: 0, networkState: 1, error: null }, 'http://127.0.0.1/a'), false)

  assert.equal(canResumeAudioElement({ src: 'http://127.0.0.1/a', readyState: 2, networkState: 1, error: null }), true)
  assert.equal(canResumeAudioElement({ src: '', currentSrc: '', readyState: 2, networkState: 1, error: null }), false)
  assert.equal(canResumeAudioElement({ src: 'http://127.0.0.1/a', readyState: 2, networkState: 3, error: null }), false)
  assert.equal(canResumeAudioElement({ src: 'http://127.0.0.1/a', readyState: 2, networkState: 1, error: { code: 4 } }), false)
})

test('Chromium 媒体不支持与切歌中断错误识别与中文文案转译正确', () => {
  const notSupported = Object.assign(new Error('The element has no supported sources.'), { name: 'NotSupportedError' })
  assert.equal(isUnsupportedMediaError(notSupported), true)
  assert.equal(isAbortPlaybackError(notSupported), false)
  assert.match(formatPlaybackError(notSupported, false), /音频流已失效或格式不受支持/)
  assert.match(formatPlaybackError(notSupported, true), /本地音频文件损坏、缺失或格式不受支持/)

  const aborted = Object.assign(new Error('The play() request was interrupted by a new load request.'), { name: 'AbortError' })
  assert.equal(isAbortPlaybackError(aborted), true)
  assert.equal(isUnsupportedMediaError(aborted), false)
})
