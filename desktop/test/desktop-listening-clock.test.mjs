import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { Script } from 'node:vm'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const source = await readFile(new URL('../src/renderer/ui/listeningClock.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText
const moduleValue = { exports: {} }
new Script(`(function (require, module, exports) { ${compiled}\n })`)
  .runInThisContext()(require, moduleValue, moduleValue.exports)
const { createListeningClock, getHeardSeconds, resetListeningClock, sampleListeningClock } = moduleValue.exports

test('只累计确认播放推进的时长，并按倍速折算真实经过时间', () => {
  let clock = createListeningClock(0, 1000)
  clock = sampleListeningClock(clock, 4, 5000, 1, true)
  assert.equal(clock.listenedSeconds, 4)
  clock = sampleListeningClock(clock, 10, 8000, 2, true)
  assert.equal(clock.listenedSeconds, 7)
  assert.equal(getHeardSeconds(clock), 10)
})

test('暂停或缓冲期间没有播放位置推进时不累计时长', () => {
  let clock = createListeningClock(8, 1000)
  clock = sampleListeningClock(clock, 8, 31_000, 1, false)
  assert.equal(clock.listenedSeconds, 0)
  clock = sampleListeningClock(clock, 10, 33_000, 1, true)
  assert.equal(clock.listenedSeconds, 2)
})

test('seek 跳变重设采样基线，不计入跳过的时间', () => {
  let clock = createListeningClock(5, 1000)
  clock = resetListeningClock(clock, Number.NaN, Number.NaN)
  clock = sampleListeningClock(clock, 175, 2000, 1, true)
  assert.equal(clock.listenedSeconds, 0)
  clock = sampleListeningClock(clock, 177, 4000, 1, true)
  assert.equal(clock.listenedSeconds, 2)
  assert.equal(getHeardSeconds(clock), 2)
})

test('重复播放重叠片段不会重复计入歌曲覆盖范围', () => {
  let clock = createListeningClock(0, 1000)
  clock = sampleListeningClock(clock, 10, 11_000, 1, true)
  clock = resetListeningClock(clock, 5, 12_000)
  clock = sampleListeningClock(clock, 12, 19_000, 1, true)
  assert.equal(getHeardSeconds(clock), 12)
})
