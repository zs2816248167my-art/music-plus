import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import ts from 'typescript'

import { AudioProxy, isPrivateHost, platformHeaders } from '../dist/desktop/src/main/audioProxy.js'
import { DownloadService } from '../dist/desktop/src/main/downloadService.js'
import { AccountSync } from '../dist/desktop/src/main/accountSync.js'
import { JsonStorage } from '../dist/desktop/src/main/storage.js'

test('isPrivateHost 全面拦截 IPv4、IPv6 私网/链路本地/未指定与 IPv4-mapped SSRF 地址', () => {
  for (const si_wang_zhu_ji of [
    'localhost',
    'api.localhost',
    'nas.local',
    '127.0.0.1',
    '0.0.0.0',
    '10.1.2.3',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.1.100',
    '169.254.169.254',
    '::',
    '::1',
    '[::1]',
    '0:0:0:0:0:0:0:0',
    '0:0:0:0:0:0:0:1',
    'fe80::1',
    '[fe80::1%eth0]',
    'febf::abcd',
    'fc00::1',
    'fd12:3456:789a::1',
    '::ffff:127.0.0.1',
    '::ffff:192.168.0.1',
    '::ffff:7f00:1',
    '0:0:0:0:0:ffff:0a00:0001',
  ]) {
    assert.equal(isPrivateHost(si_wang_zhu_ji), true, `应当拦截私网地址: ${si_wang_zhu_ji}`)
  }

  for (const gong_wang_zhu_ji of [
    'music.163.com',
    'y.qq.com',
    '8.8.8.8',
    '172.32.0.1',
    '2606:4700:4700::1111',
    '::ffff:8.8.8.8',
  ]) {
    assert.equal(isPrivateHost(gong_wang_zhu_ji), false, `不应误拦公网地址: ${gong_wang_zhu_ji}`)
  }
})

test('AudioProxy 本地文件注册复用相同路径 token，并在图片代理处拦截私网 IPv6 地址', async () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-proxy-test-'))
  const yin_pin_dai_li = new AudioProxy(join(lin_shi_mu_lu, 'images'))
  await yin_pin_dai_li.start()
  try {
    const yin_pin_lu_jing_a = join(lin_shi_mu_lu, 'demo-a.mp3')
    const yin_pin_lu_jing_b = join(lin_shi_mu_lu, 'demo-b.mp3')
    writeFileSync(yin_pin_lu_jing_a, Buffer.alloc(128, 1))
    writeFileSync(yin_pin_lu_jing_b, Buffer.alloc(128, 2))

    const di_yi_ci_di_zhi = yin_pin_dai_li.registerLocalFile(yin_pin_lu_jing_a)
    const di_er_ci_di_zhi = yin_pin_dai_li.registerLocalFile(yin_pin_lu_jing_a)
    const ling_yi_wen_jian_di_zhi = yin_pin_dai_li.registerLocalFile(yin_pin_lu_jing_b)
    assert.equal(di_yi_ci_di_zhi, di_er_ci_di_zhi)
    assert.notEqual(di_yi_ci_di_zhi, ling_yi_wen_jian_di_zhi)

    const tu_pian_si_wang_di_zhi = yin_pin_dai_li.wrapImage('http://[::ffff:127.0.0.1]:8080/cover.jpg')
    const xiang_ying = await fetch(tu_pian_si_wang_di_zhi)
    assert.equal(xiang_ying.status, 400)
  } finally {
    yin_pin_dai_li.close()
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})

test('DownloadService 携带防盗链头、自动避让同名冲突、取消清理残损文件并准确推送最新完成态', async () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-dl-test-'))
  const xia_zai_mu_lu = join(lin_shi_mu_lu, 'downloads')
  const shou_dao_qing_qiu_tou = []
  let yan_chi_xiang_ying_jie_suo = null

  const ce_shi_fu_wu = createServer((qing_qiu, xiang_ying) => {
    shou_dao_qing_qiu_tou.push(qing_qiu.headers)
    if (qing_qiu.url === '/slow.mp3') {
      xiang_ying.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': '65536' })
      xiang_ying.write(Buffer.alloc(4096, 7))
      yan_chi_xiang_ying_jie_suo = () => xiang_ying.end()
      return
    }
    const nei_rong = Buffer.alloc(8192, 5)
    xiang_ying.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': String(nei_rong.length) })
    xiang_ying.end(nei_rong)
  })
  await new Promise((wan_cheng) => ce_shi_fu_wu.listen(0, '127.0.0.1', wan_cheng))
  const duan_kou = ce_shi_fu_wu.address().port

  // 使用不命中私网规则的自定义 host 头不走真实 DNS，这里测试真实防盗链生成函数 + 私网拦截 + 本地公网模拟
  assert.equal(platformHeaders('sycdn.kuwo.cn').referer, 'https://www.kuwo.cn/')
  assert.equal(platformHeaders('dl.stream.qqmusic.qq.com').referer, 'https://y.qq.com/')

  const cun_chu = new JsonStorage(join(lin_shi_mu_lu, 'store'))
  cun_chu.set('setting', { ...cun_chu.get().setting, downloadDir: xia_zai_mu_lu })

  try {
    // 1. 验证私网下载地址会被 DownloadService 安全拦截并标记 failed
    const si_wang_yin_yue_fu_wu = {
      resolve: async () => ({ rawUrl: `http://127.0.0.1:${duan_kou}/fast.mp3`, url: '', source: 'wy', quality: '320k' }),
    }
    const tui_song_kuai_zhao = []
    const xia_zai_qi = new DownloadService(cun_chu, si_wang_yin_yue_fu_wu, (ji_lu) => tui_song_kuai_zhao.push(ji_lu))
    const si_wang_ji_lu = await xia_zai_qi.start({ id: '1', name: '私网测试', singer: '歌手', source: 'wy' }, '320k')
    await new Promise((wan_cheng) => setTimeout(wan_cheng, 80))
    const si_wang_zui_zhong = xia_zai_qi.list().find((xiang) => xiang.id === si_wang_ji_lu.id)
    assert.equal(si_wang_zui_zhong.status, 'failed')
    assert.match(si_wang_zui_zhong.error ?? '', /安全策略|内网|本机/)

    // 2. 通过拦截 globalThis.fetch 模拟公网音乐 CDN，验证同名递增避让、节流最新完成态与取消清理半截文件
    const yuan_shi_fetch = globalThis.fetch
    let gua_qi_liu_kong_zhi = null
    globalThis.fetch = async (mu_biao, xuan_xiang) => {
      const di_zhi_chuan = String(mu_biao)
      shou_dao_qing_qiu_tou.push(xuan_xiang?.headers ?? {})
      if (di_zhi_chuan.includes('/hang.mp3')) {
        const ke_du_liu = new ReadableStream({
          start(kong_zhi_qi) {
            kong_zhi_qi.enqueue(new Uint8Array(2048))
            gua_qi_liu_kong_zhi = kong_zhi_qi
            xuan_xiang?.signal?.addEventListener('abort', () => {
              try { kong_zhi_qi.error(new Error('aborted')) } catch {}
            })
          },
        })
        return new Response(ke_du_liu, {
          status: 200,
          headers: { 'content-type': 'audio/mpeg', 'content-length': '65536' },
        })
      }
      return new Response(Buffer.alloc(4096, 9), {
        status: 200,
        headers: { 'content-type': 'audio/mpeg', 'content-length': '4096' },
      })
    }

    try {
      let mo_ni_di_zhi = 'https://dl.stream.qqmusic.qq.com/song.mp3'
      const gong_wang_fu_wu = {
        resolve: async () => ({ rawUrl: mo_ni_di_zhi, url: mo_ni_di_zhi, source: 'tx', quality: '320k' }),
      }
      const shi_jian_lie_biao = []
      const gong_wang_xia_zai_qi = new DownloadService(cun_chu, gong_wang_fu_wu, (ji_lu) => shi_jian_lie_biao.push(ji_lu))
      const qu_mu = { id: '100', name: '晴天', singer: '周杰伦', source: 'tx' }

      const ren_wu_1 = await gong_wang_xia_zai_qi.start(qu_mu, '320k')
      const ren_wu_2 = await gong_wang_xia_zai_qi.start(qu_mu, '320k')
      await new Promise((wan_cheng) => setTimeout(wan_cheng, 220))

      const jie_guo_1 = gong_wang_xia_zai_qi.list().find((xiang) => xiang.id === ren_wu_1.id)
      const jie_guo_2 = gong_wang_xia_zai_qi.list().find((xiang) => xiang.id === ren_wu_2.id)
      assert.equal(jie_guo_1.status, 'completed')
      assert.equal(jie_guo_2.status, 'completed')
      assert.notEqual(jie_guo_1.filePath, jie_guo_2.filePath)
      assert.equal(existsSync(jie_guo_1.filePath), true)
      assert.equal(existsSync(jie_guo_2.filePath), true)

      // 最后一次推送快照必须包含最新的 completed 状态（不被 120ms 节流旧闭包覆盖）
      const zui_hou_tui_song = shi_jian_lie_biao[shi_jian_lie_biao.length - 1]
      assert.equal(zui_hou_tui_song.find((xiang) => xiang.id === ren_wu_1.id)?.status, 'completed')
      assert.equal(zui_hou_tui_song.find((xiang) => xiang.id === ren_wu_2.id)?.status, 'completed')
      assert.equal(shou_dao_qing_qiu_tou.some((tou) => tou.referer === 'https://y.qq.com/'), true)

      // 取消正在下载的任务必须清理半截残损文件
      mo_ni_di_zhi = 'https://sycdn.kuwo.cn/hang.mp3'
      const gua_qi_ren_wu = await gong_wang_xia_zai_qi.start({ id: '200', name: '半截测试', singer: '歌手', source: 'kw' }, '320k')
      await new Promise((wan_cheng) => setTimeout(wan_cheng, 50))
      const jin_xing_zhong_lu_jing = gong_wang_xia_zai_qi.list().find((xiang) => xiang.id === gua_qi_ren_wu.id)?.filePath
      await gong_wang_xia_zai_qi.cancel(gua_qi_ren_wu.id)
      const qu_xiao_hou = gong_wang_xia_zai_qi.list().find((xiang) => xiang.id === gua_qi_ren_wu.id)
      assert.equal(qu_xiao_hou.status, 'canceled')
      if (jin_xing_zhong_lu_jing) {
        assert.equal(existsSync(jin_xing_zhong_lu_jing), false)
      }
      void gua_qi_liu_kong_zhi
    } finally {
      globalThis.fetch = yuan_shi_fetch
    }
  } finally {
    if (yan_chi_xiang_ying_jie_suo) yan_chi_xiang_ying_jie_suo()
    ce_shi_fu_wu.close()
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})

test('AccountSync 未知主题回退 light、清理云端已删自建歌单孤儿曲目并使用远端最新 baseVersions', async () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-sync-fix-'))
  try {
    const cun_chu = new JsonStorage(lin_shi_mu_lu)
    cun_chu.patch({
      userList: [
        { id: 'list_keep', name: '保留歌单' },
        { id: 'list_deleted', name: '将被云端删除' },
      ],
      lists: {
        default: [],
        love: [{ id: '1', name: '红心歌', singer: '歌手', source: 'wy' }],
        temp: [],
        list_keep: [{ id: '2', name: '保留歌', singer: '歌手', source: 'wy' }],
        list_deleted: [{ id: '3', name: '孤儿歌', singer: '歌手', source: 'wy' }],
      },
      accountSession: {
        accessToken: 'token-1',
        refreshToken: 'refresh-1',
        user: { id: 'u1', username: 'sakura', displayName: 'Sakura' },
      },
      accountSyncState: {
        ...cun_chu.get().accountSyncState,
        versions: { playlists: 1 },
      },
    })

    const zhang_hao_tong_bu = new AccountSync(cun_chu)
    const kuai_zhao = zhang_hao_tong_bu.snapshot()
    assert.equal(kuai_zhao.settings.theme, 'light')

    zhang_hao_tong_bu.apply({
      playlists: {
        userList: [{ id: 'list_keep', name: '保留歌单' }],
        lists: {
          default: [],
          love: [{ id: '1', name: '红心歌', singer: '歌手', source: 'wy' }],
          temp: [],
          list_keep: [{ id: '2', name: '保留歌', singer: '歌手', source: 'wy' }],
        },
        playlistCovers: {},
        updatedAt: Date.now(),
      },
    })

    const ying_yong_hou = cun_chu.get()
    assert.equal('list_deleted' in ying_yong_hou.lists, false)
    assert.equal(ying_yong_hou.lists.list_keep.length, 1)
    assert.equal(ying_yong_hou.lists.love.length, 1)

    // 验证 performSync 在本地 versions=1 落后于远端 version=5 时，直接以远端 version=5 作为 baseVersions 推送，不触发多余 409
    const qing_qiu_ji_lu = []
    zhang_hao_tong_bu.request = async (lu_jing, fang_fa = 'GET', zai_he) => {
      qing_qiu_ji_lu.push({ lu_jing, fang_fa, zai_he })
      if (fang_fa === 'GET') {
        return {
          snapshot: {
            playlists: {
              userList: [{ id: 'list_keep', name: '保留歌单' }],
              lists: { default: [], love: [], temp: [], list_keep: [] },
              playlistCovers: {},
              updatedAt: 100,
            },
          },
          domains: { playlists: { version: 5, updatedAt: 100 } },
        }
      }
      assert.equal(zai_he.baseVersions.playlists, 5)
      return { domains: { playlists: { version: 6, updatedAt: 200 } } }
    }

    await zhang_hao_tong_bu.sync(['playlists'], 'merge')
    assert.equal(qing_qiu_ji_lu.filter((xiang) => xiang.fang_fa === 'PUT').length, 1)
    assert.equal(cun_chu.get().accountSyncState.versions.playlists, 6)
  } finally {
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})
