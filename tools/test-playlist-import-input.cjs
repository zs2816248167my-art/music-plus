const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const { compileFunction } = require('node:vm')
const ts = require('typescript')
const { AbortController } = require(require.resolve('abort-controller/dist/abort-controller', {
  paths: [require.resolve('react-native/package.json')],
}))

const fileName = join(__dirname, '../src/core/songlistImportInput.ts')
const { outputText } = ts.transpileModule(readFileSync(fileName, 'utf8'), {
  fileName,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
})
const load = compileFunction(outputText, ['exports', 'fetch', 'URL', 'URLSearchParams'])

function environment(respond = async() => assert.fail('不应发起网络请求')) {
  const exports = {}
  const calls = []
  class UnsupportedUrlApi {
    constructor() { assert.fail('不能依赖 RN 0.73 缺失的 URL 解析 API') }
  }
  load(exports, (url, options) => {
    calls.push({ url, options })
    return respond(url, options)
  }, UnsupportedUrlApi, UnsupportedUrlApi)
  const controller = new AbortController()
  const resolve = (input, fallback = 'wy') => exports.resolvePlaylistImport(input, fallback, controller.signal)
  return { resolve, calls, controller }
}

const mockWyShort = 'https://163cn.tv/mock-share'
const mockTxShort = 'https://c6.y.qq.com/base/fcgi-bin/u?__=mock-share'
const wyPlaylist = 'https://music.163.com/#/playlist?id=24381616'
const txPlaylist = 'https://y.qq.com/n/ryqq/playlist/7217720898'

test('数字 ID 按所选平台解析，保留前导零和长整数精度', async() => {
  const { resolve, calls } = environment()
  assert.deepEqual(await resolve('  00090071992547409933\n', 'tx'), { source: 'tx', id: '00090071992547409933' })
  assert.deepEqual(await resolve('42'), { source: 'wy', id: '42' })
  assert.equal(calls.length, 0)
})

test('网易云分享说明、老版路径和 query/hash 直链均不联网', async() => {
  const { resolve, calls } = environment()
  for (const input of [
    `分享歌单：\n【${wyPlaylist}】（来自网易云音乐）`,
    '分享（http://y.music.163.com/g/m/playlist?app=1&amp;id=%32%34%33%38%31%36%31%36）。',
    'HTTP://MUSIC.163.COM.:80/playlist/24381616.',
    'https://music.163.com/playlist/24381616/123/share',
    'https://music.163.com/playlist#?playlistId=24381616',
    'https://music.163.com/?id=24381616#!/playlist',
  ]) {
    assert.deepEqual(await resolve(input, 'tx'), { source: 'wy', id: '24381616' }, input)
  }
  assert.equal(calls.length, 0)
})

test('QQ 音乐新版、旧版和移动端直链优先按实际平台解析，不联网', async() => {
  const { resolve, calls } = environment()
  for (const input of [
    `「公开歌单」(${txPlaylist})点击查看`,
    'https://y.qq.com/n/yqq/playlist/7217720898.html',
    'https://y.qq.com/n/yqq/playsquare/7217720898.html?from=share',
    'http://i.y.qq.com/n2/m/share/details/taoge.html?platform=11&appshare=android_qq&id=7217720898&ADTAG=qfshare',
    'https://i.y.qq.com/n/m/detail/taoge/index.html?listid=7217720898',
    'https://y.qq.com/w/taoge.html?listid=7217720898',
    'https://c.y.qq.com/qzone/fcg-bin/fcg_ucc_getcdinfo_byids_cp.fcg?disstid=7217720898',
    'https://y.qq.com/#/n/ryqq/playlist?playlistId=7217720898',
  ]) {
    assert.deepEqual(await resolve(input), { source: 'tx', id: '7217720898' }, input)
  }
  assert.equal(calls.length, 0)
})

test('外域、域名后缀伪装、用户信息与反斜线无权发起请求', async() => {
  const { resolve, calls } = environment()
  for (const input of [
    'https://music.163.com.example.org/playlist?id=1',
    'https://noty.qq.com/n/ryqq/playlist/1',
    'https://163cn.tv.example.org/mock-share',
    'https://example.org/https://music.163.com/playlist?id=1',
    'https://example.org/?url=https://y.qq.com/n/ryqq/playlist/1',
    'http://[::1]/?url=https://music.163.com/playlist?id=1',
    'https://music.163.com@example.org/playlist?id=1',
    'https://example.org@music.163.com/playlist?id=1',
    'https://163cn.tv\\@example.org/mock-share',
    'https://music%2e163%2ecom/playlist?id=1',
  ]) {
    await assert.rejects(resolve(input), /网易云音乐或 QQ 音乐/, input)
  }
  assert.equal(calls.length, 0)
})

test('有数字参数的歌曲和专辑也不能当作歌单', async() => {
  const { resolve, calls } = environment()
  for (const input of [
    'https://music.163.com/#/song?id=1',
    'https://music.163.com/m/album?id=1#/playlist?id=2',
    'https://y.qq.com/n/ryqq/songDetail/7217720898',
    'https://i.y.qq.com/n2/m/share/details/album.html?listid=1',
  ]) {
    await assert.rejects(resolve(input), /歌曲或专辑/, input)
  }
  assert.equal(calls.length, 0)
})

test('空值、未知路由、无效 ID 和非短链端点给出中文提示，不联网', async() => {
  const { resolve, calls } = environment()
  for (const input of ['', '普通文本 123', '17.5', 'ftp://music.163.com/playlist?id=1', 'https:/example.org/?url=https://music.163.com/playlist?id=1']) {
    await assert.rejects(resolve(input), /请输入歌单分享链接或歌单 ID/, input)
  }
  for (const input of [
    'https://music.163.com/user/home?id=1',
    'https://music.163.com/?id=1',
    'https://music.163.com/playlist?userid=7217720898',
    'https://music.163.com/playlist?id=17=foo',
    'https://music.163.com/playlist?id=%E0%A4%A',
    'https://y.qq.com/n/ryqq/playlist/123tail',
    'https://music.163.com/unknown#/playlist?id=1',
    'https://i.y.qq.com/n2/m/share/details/taoge.html?appshare=1',
    'https://c6.y.qq.com/base/fcgi-bin/u?__=',
    'https://c6.y.qq.com:444/base/fcgi-bin/u?__=mock-share',
    'https://163cn.tv/',
  ]) {
    await assert.rejects(resolve(input), /无法识别歌单/, input)
  }
  assert.equal(calls.length, 0)
})

test('仅请求必要的短链，省略凭据并传入 RN 的原始 signal', async() => {
  for (const [input, final, expected] of [
    [mockWyShort, wyPlaylist, { source: 'wy', id: '24381616' }],
    ['http://163cn.com/mock-share', wyPlaylist, { source: 'wy', id: '24381616' }],
    [mockTxShort, txPlaylist, { source: 'tx', id: '7217720898' }],
    ['https://c.y.qq.com/base/fcgi-bin/u?__=mock-share&app=1', wyPlaylist, { source: 'wy', id: '24381616' }],
  ]) {
    const { resolve, calls, controller } = environment(async() => ({ url: final, ok: true }))
    assert.deepEqual(await resolve(`分享歌单：${input}。`), expected)
    assert.deepEqual(calls, [{ url: input, options: { signal: controller.signal, credentials: 'omit', redirect: 'follow' } }])
  }
})

test('不把短链输入中的 fragment 发送给网络层或拿来兜底', async() => {
  const { resolve, calls } = environment(async() => ({ ok: true, url: 'https://music.163.com/' }))
  await assert.rejects(resolve(`${mockWyShort}#/playlist?id=1`), /无法识别歌单/)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, mockWyShort)
})

test('跳转终点须是可信平台的歌单页，不再循环请求', async() => {
  for (const [url, error] of [
    ['https://example.org/playlist?id=1', /网易云音乐或 QQ 音乐/],
    ['https://y.qq.com/n/ryqq/albumDetail/001', /歌曲或专辑/],
    ['https://music.163.com/user/home?id=1', /无法识别歌单/],
    [mockTxShort, /无法识别歌单/],
    ['https://163cn.tv/playlist?id=1', /无法识别歌单/],
  ]) {
    const { resolve, calls } = environment(async() => ({ url, ok: true }))
    await assert.rejects(resolve(mockWyShort), error)
    assert.equal(calls.length, 1)
  }
})

test('短链网络异常或无最终地址时，只返回脱敏的中文错误', async() => {
  for (const respond of [
    async url => { throw new TypeError(`请求失败：${url}`) },
    async() => ({ url: '', ok: false }),
    async() => ({ url: mockWyShort, ok: false }),
  ]) {
    const { resolve, calls } = environment(respond)
    await assert.rejects(resolve(mockWyShort), { message: '无法解析歌单短链接，请检查网络，或粘贴展开后的歌单链接' })
    assert.equal(calls.length, 1)
  }
})

test('已经取消时，数字 ID、直链和短链都以 AbortError 拒绝', async() => {
  const { resolve, calls, controller } = environment()
  controller.abort()
  for (const input of ['42', wyPlaylist, mockWyShort]) {
    await assert.rejects(resolve(input), { name: 'AbortError' })
  }
  assert.equal(calls.length, 0)
})

test('短链请求中途可以取消，取消不被改写为网络异常', async() => {
  const { resolve, calls, controller } = environment(async(url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => { reject(new Error(`请求被取消：${url}`)) }, { once: true })
  }))
  const pending = resolve(mockWyShort)
  assert.equal(calls.length, 1)
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError', message: '已取消导入歌单' })
})

test('取消后即使收到有效的迟到响应也不返回歌单', async() => {
  let finish
  const { resolve, controller } = environment(async() => new Promise(resolve => { finish = resolve }))
  const pending = resolve(mockTxShort)
  controller.abort()
  finish({ url: txPlaylist, ok: true })
  await assert.rejects(pending, { name: 'AbortError' })
})
