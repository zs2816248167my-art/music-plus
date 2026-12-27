const assert = require('node:assert/strict')
const { test } = require('node:test')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { EventEmitter } = require('node:events')
const ts = require('typescript')

function jia_zai(lu_jing, yi_lai = {}, huan_jing = {}, ding_shi_qi) {
  const yuan_ma = readFileSync(join(__dirname, '..', lu_jing), 'utf8')
  const { outputText: dai_ma } = ts.transpileModule(yuan_ma, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  })
  const dao_chu = {}
  const zhi_xing = new Function('exports', 'require', 'global', 'setTimeout', dai_ma) // eslint-disable-line no-new-func
  zhi_xing(dao_chu, ming_cheng => yi_lai[ming_cheng] ?? {}, huan_jing, ding_shi_qi)
  return dao_chu
}

const chang_liang = jia_zai('src/config/constant.ts')
const jian = chang_liang.storageDataPrefix

function chu_shi_hua() {
  const cun_chu = new Map()
  const pi_ci = []
  const ding_shi = []
  const shi_jian = new EventEmitter()
  shi_jian.accountSyncUpdated = () => {}
  const guan_li = jia_zai('src/utils/listManage.ts', { '@/config/constant': chang_liang })
  const zhuang_tai = { userList: [] }
  const du_qu = {
    getData: async ming_cheng => cun_chu.get(ming_cheng) ?? null,
    getAllKeys: async() => [...cun_chu.keys()],
    saveData: async(ming_cheng, zhi) => { cun_chu.set(ming_cheng, zhi) },
    removeData: async ming_cheng => { cun_chu.delete(ming_cheng) },
    saveDataMultiple: async tiao_mu => {
      pi_ci.push(tiao_mu.length)
      for (const [ming_cheng, zhi] of tiao_mu) cun_chu.set(ming_cheng, zhi)
    },
  }
  const ge_dan = {
    overwriteList: async xin_xi => {
      guan_li.setMusicList(xin_xi.id, xin_xi.list)
      cun_chu.set(jian.userList, guan_li.userLists)
    },
  }
  const she_zhi = {}
  const tong_bu = jia_zai('src/core/accountSync.ts', {
    '../../shared/sync': { ALL_SYNC_DOMAINS: ['playlists', 'recentTracks', 'userApis', 'settings'], sanitizeSettingsForSync: zhi => zhi },
    '@/store/setting/state': { default: { setting: {} } },
    '@/config/constant': chang_liang,
    '@/plugins/storage': du_qu,
    '@/utils/listManage': guan_li,
    '@/core/list': ge_dan,
    '@/store/list/state': { default: zhuang_tai },
    '@/store/list/action': { default: { setUserLists: lie_biao => { zhuang_tai.userList = lie_biao } } },
    '@/store/account/state': { default: {} },
    '@/core/common': she_zhi,
    '@/config/builtinUserApi': { isBuiltinUserApiId: biao_shi => biao_shi === 'builtin' },
    '@/store/userApi/action': { setUserApiList: () => {} },
    '@/utils/data': { getUserApiList: async() => cun_chu.get(jian.userApi) },
    '@/core/apiSource': { setApiSource: () => {} },
  }, { state_event: shi_jian, list_event: shi_jian }, (hui_diao, yan_chi) => ding_shi.push(yan_chi))
  return { tong_bu, cun_chu, pi_ci, ding_shi, shi_jian, guan_li, zhuang_tai, du_qu, ge_dan, she_zhi }
}

// 同一轮请求逆序完成，串行实现也能结束并报告并发数不符。
function ni_xu_du_qu() {
  const pi_ci = []
  let deng_dai = []
  const du_qu = zhi => new Promise(wan_cheng => {
    if (!deng_dai.length) {
      setImmediate(() => {
        pi_ci.push(deng_dai.length)
        for (const hui_diao of deng_dai.reverse()) hui_diao()
        deng_dai = []
      })
    }
    deng_dai.push(() => wan_cheng(zhi))
  })
  return { du_qu, pi_ci }
}

test('歌单与每日记录每批最多并发八项，逆序完成不改变顺序和内容', async() => {
  const { tong_bu, cun_chu, zhuang_tai, du_qu, ge_dan } = chu_shi_hua()
  const qu_mu = ni_xu_du_qu()
  const ji_lu = ni_xu_du_qu()
  const ri_qi = Array.from({ length: 19 }, (_, xu_hao) => 'day-' + (19 - xu_hao))
  zhuang_tai.userList = ri_qi.slice(0, 14).map(id => ({ id }))
  const biao_shi = ['default', 'love', 'temp', ...ri_qi.slice(0, 14)]
  cun_chu.set('unrelated', 1)
  for (const tian of ri_qi) cun_chu.set(jian.listeningDay + tian, { tian })
  ge_dan.getListMusics = id => qu_mu.du_qu([{ id }])
  du_qu.getData = async ming_cheng => ming_cheng.startsWith(jian.listeningDay) ? ji_lu.du_qu(cun_chu.get(ming_cheng)) : null
  const jie_guo = await tong_bu.collectLocalSnapshot(['playlists', 'recentTracks'])
  assert.deepEqual(qu_mu.pi_ci, [8, 8, 1])
  assert.deepEqual(ji_lu.pi_ci, [8, 8, 3])
  assert.deepEqual(Object.keys(jie_guo.playlists.lists), biao_shi)
  assert.deepEqual(Object.values(jie_guo.playlists.lists), biao_shi.map(id => [{ id }]))
  assert.deepEqual(jie_guo.recentTracks.listeningDays, ri_qi)
  assert.deepEqual(Object.entries(jie_guo.recentTracks.listeningDayData), ri_qi.map(tian => [tian, { tian }]))
})

test('清除内存、旧目录和仅存曲目键中的孤儿歌单，保护系统列表及保留项', async() => {
  const { tong_bu, cun_chu, guan_li, zhuang_tai } = chu_shi_hua()
  const bao_liu = ['default', 'love', 'temp', 'download', 'keep']
  zhuang_tai.userList = guan_li.setUserLists([{ id: 'memory' }, { id: 'keep' }])
  cun_chu.set(jian.userList, [{ id: 'disk' }, { id: 'love' }])
  for (const id of [...bao_liu, 'memory', 'disk', 'orphan']) {
    guan_li.setMusicList(id, [{ id }])
    if (id !== 'memory' && id !== 'disk') cun_chu.set(jian.list + id, [{ id }])
  }
  cun_chu.set(jian.listScrollPosition, 7)
  const xin_mu_lu = [{ id: 'keep' }, { id: 'new' }]
  const kuai_zhao = { playlists: { userList: xin_mu_lu, lists: { new: [], orphan: [] }, playlistCovers: {} } }
  await tong_bu.applyMergedSnapshot(kuai_zhao, ['settings'])
  assert.equal(cun_chu.has(jian.list + 'orphan'), true)
  await tong_bu.applyMergedSnapshot(kuai_zhao)
  assert.deepEqual(cun_chu.get(jian.userList), xin_mu_lu)
  assert.deepEqual(zhuang_tai.userList, xin_mu_lu)
  assert.deepEqual([...guan_li.allMusicList.keys()], [...bao_liu, 'new'])
  assert.equal(cun_chu.has(jian.list + 'orphan'), false)
  for (const id of bao_liu) assert.deepEqual(cun_chu.get(jian.list + id), [{ id }])
  assert.equal(cun_chu.get(jian.listScrollPosition), 7)
})

test('每日数据与脚本分批保存，跳过空记录和内置音源', async() => {
  const { tong_bu, cun_chu, pi_ci } = chu_shi_hua()
  const ri_qi = Array.from({ length: 10 }, (_, xu_hao) => 'day-' + xu_hao)
  await tong_bu.applyMergedSnapshot({
    recentTracks: { recentTracks: [], listeningDays: [...ri_qi, 'missing'], listeningDayData: Object.fromEntries(ri_qi.map((tian, xu_hao) => [tian, xu_hao])) },
    userApis: { apis: [...ri_qi, 'builtin'].map(id => ({ id, script: id })), selectedApiId: null },
  })
  assert.deepEqual(pi_ci, [8, 2, 8, 2])
  assert.equal(cun_chu.has(jian.listeningDay + 'missing'), false)
  assert.equal(cun_chu.has(jian.userApi + 'builtin'), false)
  assert.deepEqual(cun_chu.get(jian.userApi), ri_qi.map(id => ({ id })))
  for (const [xu_hao, tian] of ri_qi.entries()) {
    assert.equal(cun_chu.get(jian.listeningDay + tian), xu_hao)
    assert.equal(cun_chu.get(jian.userApi + tian), tian)
  }
})

for (const shi_bai of [false, true]) {
  test('回写' + (shi_bai ? '失败' : '成功') + '时抑制微任务重入，之后正常调度', async() => {
    const { tong_bu, cun_chu, shi_jian, she_zhi, ding_shi } = chu_shi_hua()
    cun_chu.set(jian.accountSession, { user: {} })
    cun_chu.set(jian.accountSyncState, { autoSync: false })
    await tong_bu.initAccountSync()
    await tong_bu.updateAccountSyncConfig({ autoSync: true })
    she_zhi.updateSetting = () => {
      queueMicrotask(() => shi_jian.emit('mylistUpdated'))
      if (shi_bai) throw new Error('模拟回写失败')
    }
    const ren_wu = tong_bu.applyMergedSnapshot({ settings: { setting: {} } })
    if (shi_bai) await assert.rejects(ren_wu, /模拟回写失败/)
    else await ren_wu
    assert.deepEqual(ding_shi, [])
    shi_jian.emit('list_update', [], true)
    assert.deepEqual(ding_shi, [])
    shi_jian.emit('mylistUpdated')
    assert.deepEqual(ding_shi, [5000])
  })
}

test('Android 快照使用真实分域时间戳（未改设置时为 0）并在删歌单时写入 deletedPlaylistIds 墓碑', async() => {
  const { tong_bu, cun_chu, shi_jian, ge_dan } = chu_shi_hua()
  ge_dan.getListMusics = async() => []
  cun_chu.set(jian.accountSyncState, { autoSync: false })
  await tong_bu.initAccountSync()

  const chu_shi = await tong_bu.collectLocalSnapshot(['settings', 'playlists'])
  assert.equal(chu_shi.settings.updatedAt, 0)
  assert.equal(chu_shi.playlists.updatedAt, 0)
  assert.equal(chu_shi.playlists.deletedPlaylistIds, undefined)

  shi_jian.emit('configUpdated', ['theme.id'], {})
  shi_jian.emit('list_remove', ['userlist_deleted_1'])

  const geng_xin = await tong_bu.collectLocalSnapshot(['settings', 'playlists'])
  assert.ok(geng_xin.settings.updatedAt > 0)
  assert.ok(geng_xin.playlists.updatedAt > 0)
  assert.ok(geng_xin.playlists.deletedPlaylistIds.userlist_deleted_1 > 0)
})

test('Android 快照回写期间发生用户删歌单不丢失墓碑，且回写结束后自动补调度同步', async() => {
  const { tong_bu, cun_chu, shi_jian, she_zhi, ding_shi, ge_dan } = chu_shi_hua()
  ge_dan.getListMusics = async() => []
  cun_chu.set(jian.accountSession, { user: {} })
  cun_chu.set(jian.accountSyncState, { autoSync: false })
  await tong_bu.initAccountSync()
  await tong_bu.updateAccountSyncConfig({ autoSync: true })
  she_zhi.updateSetting = () => {
    shi_jian.emit('list_remove', ['userlist_removed_mid_apply'])
  }
  await tong_bu.applyMergedSnapshot({ settings: { setting: {} } })
  const kuai_zhao = await tong_bu.collectLocalSnapshot(['playlists'])
  assert.ok(kuai_zhao.playlists.deletedPlaylistIds.userlist_removed_mid_apply > 0)
  assert.deepEqual(ding_shi, [1500])
})
