import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { MusicService } from '../dist/desktop/src/main/musicService.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function createStubService() {
  const store = { get: () => ({ settings: { quality: '320k' }, lists: { love: [] }, recentTracks: [], listeningEvents: [] }), patch: (v) => v }
  const apiManager = { list: () => [], resolve: async () => null }
  const audioProxy = { registerRemote: (u) => u, prefetchAndVerify: async () => ({ ok: true }) }
  return new MusicService(store, apiManager, audioProxy)
}

test('desktop comments loose cross-platform matching handles subtitle/duration mismatch and QQ H5 normalization', async () => {
  const service = createStubService()
  const matched = service.pi_pei_ping_lun_qu_mu(
    { id: 'kw_1', source: 'kw', name: '晴天 (经典版)', singer: '周杰伦', interval: '04:39' },
    [
      { id: 'tx_cover', source: 'tx', name: '晴天 (翻唱)', singer: '路人甲', interval: '04:29' },
      { id: 'tx_real', source: 'tx', name: '晴天', singer: '周杰伦', songmid: '0039MnYb0qxYhV', songId: 97773, interval: '04:29' },
    ],
  )
  assert.equal(matched?.id, 'tx_real')

  const h5Item = service.gui_fan_ping_lun({
    rootcommentid: '100',
    commentid: '100',
    rootcommentcontent: '很好听\\n支持',
    rootcommentnick: '@听友A',
    avatarurl: 'https://example.com/a.jpg',
    praisenum: 12,
    time: 1700000000,
    middlecommentcontent: [
      { subcommentid: '101', subcommentcontent: '同感', replynick: '@听友B', praisenum: 3 },
    ],
  })
  assert.equal(h5Item.userName, '听友A')
  assert.equal(h5Item.text, '很好听\n支持')
  assert.equal(h5Item.likedCount, 12)
  assert.equal(h5Item.reply?.length, 1)
  assert.equal(h5Item.reply?.[0].userName, '听友B')
})

test('desktop zhuan_sdk_qu_mu preserves numeric QQ songId when meta.songId is songmid', () => {
  const service = createStubService()
  const converted = service.zhuan_sdk_qu_mu({
    id: 'tx_0039MnYb0qxYhV',
    source: 'tx',
    name: '晴天',
    singer: '周杰伦',
    songmid: '0039MnYb0qxYhV',
    meta: { songId: '0039MnYb0qxYhV', id: 97773 },
  })
  assert.equal(converted.songmid, '0039MnYb0qxYhV')
  assert.equal(converted.songId, 97773)
})

test('desktop CommentsDrawer does not depend on unstable onLoad prop in effect', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/renderer/ui/components/CommentsDrawer.tsx'), 'utf8')
  const appSrc = fs.readFileSync(path.join(__dirname, '../src/renderer/ui/App.tsx'), 'utf8')
  assert.match(src, /jia_zai_hui_diao_yin_yong\.current/)
  assert.match(appSrc, /onLoad=\{chu_fa_jia_zai_ping_lun\}/)
})
