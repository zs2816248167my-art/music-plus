import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { Script } from 'node:vm'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const componentUrl = new URL('../src/renderer/ui/components/SongInfoModal.tsx', import.meta.url)
const require = createRequire(componentUrl)
const ts = require('typescript')
const compiled = ts.transpileModule(await readFile(componentUrl, 'utf8'), {
  fileName: 'SongInfoModal.tsx',
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText
const moduleValue = { exports: {} }
new Script(`(function (require, module, exports) { ${compiled}\n })`, { filename: 'SongInfoModal.tsx' })
  .runInThisContext()(require, moduleValue, moduleValue.exports)
const SongInfoModal = moduleValue.exports.default

const track = {
  id: 'imported-1',
  name: '导入歌曲',
  singer: '导入歌手',
  albumName: '导入专辑',
  source: 'wy',
  interval: '03:20',
  types: [{ type: '128k' }, { type: '320k' }],
  url: 'https://music.example.test/audio',
}
const info = {
  name: '平台歌曲',
  singer: '平台歌手',
  albumName: '平台专辑',
  source: 'tx',
  interval: '04:00',
  qualities: ['flac'],
  webUrl: 'https://music.example.test/song',
}

function renderModal(props = {}) {
  return renderToStaticMarkup(createElement(SongInfoModal, {
    open: true,
    track: null,
    onClose: () => {},
    onOpenExternal: () => {},
    ...props,
  }))
}

test('SongInfoModal falls back to the imported track when the IPC album name is an object', () => {
  const html = renderModal({ track, info: { ...info, albumName: { name: '非字符串专辑' } } })
  assert.match(html, /<strong>平台歌曲<\/strong>/)
  assert.match(html, /平台歌手 · 导入专辑/)
})

test('SongInfoModal falls back to track qualities when IPC qualities are not an array', () => {
  const html = renderModal({ track, info: { ...info, qualities: { type: 'flac' } } })
  assert.match(html, /可用音质：128k \/ 320k<\/p>/)
})

test('SongInfoModal keeps only non-blank string entries in IPC qualities', () => {
  const html = renderModal({ track, info: { ...info, qualities: [' flac ', null, { type: '320k' }, '', 24, ['128k'], 'flac24bit'] } })
  assert.match(html, /可用音质：flac \/ flac24bit<\/p>/)
})

test('SongInfoModal renders local metadata when IPC info is absent', () => {
  const html = renderModal({
    info: null,
    track: {
      ...track,
      albumName: undefined,
      types: [null, { type: {} }],
      meta: { albumName: track.albumName, qualitys: [null, { type: 'flac' }, { type: {} }] },
    },
  })
  assert.match(html, /<strong>导入歌曲<\/strong>/)
  assert.match(html, /导入歌手 · 导入专辑/)
  assert.match(html, /来源：wy　时长：03:20/)
  assert.match(html, /可用音质：flac<\/p>/)
  assert.doesNotMatch(html, /原页链接/)
})

test('SongInfoModal uses placeholders when neither info nor track has valid fields', () => {
  const badFields = { name: {}, singer: ['非字符串歌手'], albumName: {}, source: true, interval: 123 }
  const html = renderModal({
    track: { ...track, ...badFields, types: { type: '128k' }, meta: { albumName: [] } },
    info: { ...badFields, qualities: [{ type: 'flac' }, '  '] },
  })
  assert.match(html, /<strong>未知歌曲<\/strong>/)
  assert.match(html, /未知歌手 · 未知专辑/)
  assert.match(html, /来源：未知　时长：未知/)
  assert.match(html, /可用音质：未声明<\/p>/)
})

test('SongInfoModal hides invalid or non-HTTP(S) original links', () => {
  const invalidUrls = [{ url: info.webUrl }, ' ', '/song', 'https://', 'http:music.example.test/song', 'file:///song', 'javascript:void(0)']
  for (const webUrl of invalidUrls) {
    assert.doesNotMatch(renderModal({ track, info: { ...info, webUrl } }), /原页链接/, JSON.stringify(webUrl))
  }
})

test('SongInfoModal preserves valid official metadata and absolute HTTP(S) links', () => {
  for (const webUrl of [info.webUrl, 'http://music.example.test/song']) {
    const html = renderModal({ track, info: { ...info, webUrl } })
    assert.match(html, /<strong>平台歌曲<\/strong>/)
    assert.match(html, /平台歌手 · 平台专辑/)
    assert.match(html, /来源：tx　时长：04:00/)
    assert.match(html, /可用音质：flac<\/p>/)
    assert.match(html, /原页链接/)
  }
})

test('SongInfoModal keeps closed, loading, and empty states', () => {
  assert.equal(renderModal({ open: false, track, info }), '')
  const loading = renderModal({ loading: true, track, info })
  assert.match(loading, /加载资料中…/)
  assert.doesNotMatch(loading, /平台歌曲|导入歌曲/)
  assert.match(renderModal(), /暂无歌曲资料/)
})
