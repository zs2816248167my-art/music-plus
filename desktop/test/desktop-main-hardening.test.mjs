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
import { MusicService } from '../dist/desktop/src/main/musicService.js'
import { JsonStorage } from '../dist/desktop/src/main/storage.js'
import { UserApiManager, requestFromSandbox } from '../dist/desktop/src/main/userApiSandbox.js'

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

test('DownloadService 下载完成自动同步本地曲库、支持历史回填与删文件联动清理', async () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-dl-local-sync-'))
  const xia_zai_mu_lu = join(lin_shi_mu_lu, 'downloads')
  const cun_chu = new JsonStorage(join(lin_shi_mu_lu, 'store'))
  cun_chu.set('setting', { ...cun_chu.get().setting, downloadDir: xia_zai_mu_lu })

  const yuan_shi_fetch = globalThis.fetch
  globalThis.fetch = async () =>
    new Response(Buffer.alloc(4096, 3), {
      status: 200,
      headers: { 'content-type': 'audio/mpeg', 'content-length': '4096' },
    })

  try {
    const ben_di_tui_song_ji_lu = []
    const yin_yue_fu_wu = {
      resolve: async () => ({
        rawUrl: 'https://dl.stream.qqmusic.qq.com/shadow.mp3',
        url: 'https://dl.stream.qqmusic.qq.com/shadow.mp3',
        source: 'wy',
        quality: '320k',
      }),
    }
    const xia_zai_qi = new DownloadService(cun_chu, yin_yue_fu_wu)
    const jie_bang = xia_zai_qi.onLocalTracksChange((qu_mu_lie_biao) => ben_di_tui_song_ji_lu.push(qu_mu_lie_biao))
    const deng_dai_xia_zai_wan_cheng = (ren_wu_biao_shi, chao_shi_hao_miao = 3000) =>
      new Promise((wan_cheng, ju_jue) => {
        const jian_cha = (ji_lu_lie_biao) => {
          const mu_biao = ji_lu_lie_biao.find((xiang) => xiang.id === ren_wu_biao_shi)
          if (mu_biao && mu_biao.status !== 'downloading') {
            clearTimeout(ding_shi_qi)
            qu_xiao_jian_ting()
            wan_cheng(mu_biao)
          }
        }
        const ding_shi_qi = setTimeout(() => {
          qu_xiao_jian_ting()
          ju_jue(new Error(`等待下载任务 ${ren_wu_biao_shi} 超时`))
        }, chao_shi_hao_miao)
        const qu_xiao_jian_ting = xia_zai_qi.onProgress(jian_cha)
        jian_cha(xia_zai_qi.list())
      })

    const yuan_qu_mu = {
      id: 'song-shadow',
      name: '影子',
      singer: '唐艾萱',
      albumName: '同名专辑',
      img: 'https://p1.music.126.net/demo.jpg',
      interval: '04:12',
      lrc: '[00:00.00]测试歌词',
      source: 'wy',
    }
    const ren_wu = await xia_zai_qi.start(yuan_qu_mu, '320k')
    const wan_cheng_ji_lu = await deng_dai_xia_zai_wan_cheng(ren_wu.id)
    assert.equal(wan_cheng_ji_lu?.status, 'completed')
    assert.equal(wan_cheng_ji_lu?.syncedToLocal, true)

    const dang_qian_ben_di = cun_chu.get().localTracks
    assert.equal(dang_qian_ben_di.length, 1)
    assert.equal(dang_qian_ben_di[0].source, 'local')
    assert.equal(dang_qian_ben_di[0].name, '影子')
    assert.equal(dang_qian_ben_di[0].singer, '唐艾萱')
    assert.equal(dang_qian_ben_di[0].albumName, '同名专辑')
    assert.equal(dang_qian_ben_di[0].img, 'https://p1.music.126.net/demo.jpg')
    assert.equal(dang_qian_ben_di[0].interval, '04:12')
    assert.equal(dang_qian_ben_di[0].lrc, '[00:00.00]测试歌词')
    assert.equal(dang_qian_ben_di[0].filePath, wan_cheng_ji_lu.filePath)
    assert.equal(dang_qian_ben_di[0].ext, 'mp3')
    assert.equal(ben_di_tui_song_ji_lu.length, 1)
    assert.equal(ben_di_tui_song_ji_lu[0][0].filePath, wan_cheng_ji_lu.filePath)

    // 仅删除下载记录（deleteFile=false）应保留本地音乐条目
    const ren_wu_2 = await xia_zai_qi.start({ ...yuan_qu_mu, id: 'song-keep', name: '保留测试' }, '320k')
    const wan_cheng_2 = await deng_dai_xia_zai_wan_cheng(ren_wu_2.id)
    assert.equal(cun_chu.get().localTracks.length, 2)
    await xia_zai_qi.remove(ren_wu_2.id, false)
    assert.equal(existsSync(wan_cheng_2.filePath), true)
    assert.equal(cun_chu.get().localTracks.some((xiang) => xiang.filePath === wan_cheng_2.filePath), true)

    // 删除下载并删文件（deleteFile=true）应同步从 localTracks 移除并通知渲染层
    await xia_zai_qi.remove(ren_wu.id, true)
    assert.equal(existsSync(wan_cheng_ji_lu.filePath), false)
    assert.equal(cun_chu.get().localTracks.some((xiang) => xiang.filePath === wan_cheng_ji_lu.filePath), false)
    assert.equal(ben_di_tui_song_ji_lu[ben_di_tui_song_ji_lu.length - 1].length, 1)
    jie_bang()

    // 验证历史已完成下载启动一次性回填、缺失文件跳过、Windows 大小写去重、以及手动移除后不再回填
    const li_shi_wen_jian = join(xia_zai_mu_lu, '历史已下载 - 歌手.mp3')
    const que_shi_wen_jian = join(xia_zai_mu_lu, '已丢失 - 歌手.mp3')
    const chong_fu_wen_jian = join(xia_zai_mu_lu, 'CaseTrack.MP3')
    writeFileSync(li_shi_wen_jian, Buffer.alloc(1024, 6))
    writeFileSync(chong_fu_wen_jian, Buffer.alloc(1024, 7))

    cun_chu.patch({
      localTracks: [
        {
          id: 'local:existing-case',
          source: 'local',
          name: '已存在曲目',
          singer: '原歌手',
          filePath: process.platform === 'win32' ? chong_fu_wen_jian.toLowerCase() : chong_fu_wen_jian,
          ext: 'mp3',
        },
      ],
      downloads: [
        {
          id: 'hist-1',
          track: { id: 'h1', name: '历史已下载', singer: '歌手', source: 'tx', img: 'https://img.example/1.jpg' },
          filePath: li_shi_wen_jian,
          quality: '320k',
          size: 1024,
          receivedBytes: 1024,
          status: 'completed',
          progress: 1,
          createdAt: 1000,
        },
        {
          id: 'hist-missing',
          track: { id: 'h2', name: '已丢失', singer: '歌手', source: 'tx' },
          filePath: que_shi_wen_jian,
          quality: '320k',
          size: 1024,
          receivedBytes: 1024,
          status: 'completed',
          progress: 1,
          createdAt: 900,
        },
        {
          id: 'hist-dup',
          track: { id: 'h3', name: '重复大小写', singer: '歌手', source: 'tx' },
          filePath: chong_fu_wen_jian,
          quality: '320k',
          size: 1024,
          receivedBytes: 1024,
          status: 'completed',
          progress: 1,
          createdAt: 800,
        },
      ],
    })

    const chong_qi_xia_zai_qi = new DownloadService(cun_chu, yin_yue_fu_wu)
    const hui_tian_ben_di = cun_chu.get().localTracks
    assert.equal(hui_tian_ben_di.length, 2)
    assert.equal(hui_tian_ben_di[0].name, '历史已下载')
    assert.equal(hui_tian_ben_di[0].img, 'https://img.example/1.jpg')
    assert.equal(hui_tian_ben_di.some((xiang) => xiang.filePath === que_shi_wen_jian), false)
    assert.equal(chong_qi_xia_zai_qi.list().find((xiang) => xiang.id === 'hist-1')?.syncedToLocal, true)
    assert.equal(chong_qi_xia_zai_qi.list().find((xiang) => xiang.id === 'hist-dup')?.syncedToLocal, true)

    // 模拟用户在本地音乐页手动移除「历史已下载」，重启后不应被再次回填
    cun_chu.set('localTracks', hui_tian_ben_di.filter((xiang) => xiang.name !== '历史已下载'))
    new DownloadService(cun_chu, yin_yue_fu_wu)
    assert.equal(cun_chu.get().localTracks.some((xiang) => xiang.name === '历史已下载'), false)
  } finally {
    globalThis.fetch = yuan_shi_fetch
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})

test('DownloadService 下载完成保留 originSource、异步回填离线歌词，历史已同步曲目无损补齐来源且不复活已移除项', async () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-download-lrc-test-'))
  const xia_zai_mu_lu = join(lin_shi_mu_lu, 'downloads')
  const yuan_shi_fetch = globalThis.fetch
  const cun_chu = new JsonStorage(join(lin_shi_mu_lu, 'store.json'))
  cun_chu.set('setting', { downloadDir: xia_zai_mu_lu })

  let ge_ci_fan_hui_jie_suo = null
  const yi_bu_ge_ci_ren_wu = new Promise((wan_cheng) => {
    ge_ci_fan_hui_jie_suo = wan_cheng
  })

  globalThis.fetch = async () =>
    new Response(Buffer.alloc(2048, 9), {
      status: 200,
      headers: { 'content-type': 'audio/mpeg', 'content-length': '2048' },
    })

  try {
    const yin_yue_fu_wu = {
      resolve: async () => ({
        url: 'http://127.0.0.1/proxy',
        rawUrl: 'https://cdn.example.com/music/22.mp3',
        quality: '320k',
        source: 'wy',
      }),
      lyric: async (qu_mu) => {
        if (qu_mu.id === '150565') {
          return { lyric: '[00:01.00]那年她二十二', tlyric: '[00:01.00]Twenty Two' }
        }
        return yi_bu_ge_ci_ren_wu
      },
    }

    const xia_zai_qi = new DownloadService(cun_chu, yin_yue_fu_wu)
    const ben_di_geng_xin_ci_shu = []
    const jie_bang = xia_zai_qi.onLocalTracksChange((lie_biao) => ben_di_geng_xin_ci_shu.push(lie_biao))

    const deng_dai_xia_zai = (ren_wu_id) =>
      new Promise((wan_cheng, ju_jue) => {
        const jian_cha = (lie_biao) => {
          const zhao_dao = lie_biao.find((xiang) => xiang.id === ren_wu_id)
          if (zhao_dao && zhao_dao.status !== 'downloading') {
            clearTimeout(chao_shi)
            qu_xiao()
            wan_cheng(zhao_dao)
          }
        }
        const chao_shi = setTimeout(() => {
          qu_xiao()
          ju_jue(new Error('等待下载完成超时'))
        }, 5000)
        const qu_xiao = xia_zai_qi.onProgress(jian_cha)
        jian_cha(xia_zai_qi.list())
      })

    // 1. 下载无自带歌词的在线歌曲：立即同步并保留 originSource/originId，随后异步回填歌词
    const ren_wu_1 = await xia_zai_qi.start({
      id: '150565',
      songmid: 150565,
      source: 'wy',
      name: '二十二',
      singer: '陶喆',
      albumName: '黑色柳丁',
    }, '320k')
    const ji_lu_1 = await deng_dai_xia_zai(ren_wu_1.id)
    assert.equal(ji_lu_1.status, 'completed')

    await new Promise((wan_cheng, ju_jue) => {
      const jian_cha = () => {
        const mu_biao = cun_chu.get().localTracks.find((xiang) => xiang.filePath === ji_lu_1.filePath)
        if (mu_biao?.lrc === '[00:01.00]那年她二十二') {
          clearTimeout(chao_shi)
          qu_xiao()
          wan_cheng()
        }
      }
      const chao_shi = setTimeout(() => {
        qu_xiao()
        ju_jue(new Error('等待异步回填歌词超时'))
      }, 3000)
      const qu_xiao = xia_zai_qi.onLocalTracksChange(jian_cha)
      jian_cha()
    })

    const ben_di_1 = cun_chu.get().localTracks.find((xiang) => xiang.filePath === ji_lu_1.filePath)
    assert.equal(ben_di_1?.meta?.originSource, 'wy')
    assert.equal(ben_di_1?.meta?.originId, '150565')
    assert.equal(ben_di_1?.meta?.originSongmid, 150565)
    assert.equal(ben_di_1?.lrc, '[00:01.00]那年她二十二')
    assert.equal(ben_di_1?.tlyric, '[00:01.00]Twenty Two')
    assert.ok(ben_di_geng_xin_ci_shu.length >= 2)

    // 2. 若在异步歌词拉取完成前用户手动移除了该本地曲目，则不应复活被删条目
    const ren_wu_2 = await xia_zai_qi.start({
      id: '294529',
      songmid: 294529,
      source: 'wy',
      name: '影子',
      singer: '唐艾萱',
    }, '320k')
    const ji_lu_2 = await deng_dai_xia_zai(ren_wu_2.id)
    cun_chu.set('localTracks', cun_chu.get().localTracks.filter((xiang) => xiang.filePath !== ji_lu_2.filePath))
    ge_ci_fan_hui_jie_suo({ lyric: '[00:02.00]异步返回的影子歌词' })
    await new Promise((wan_cheng) => setTimeout(wan_cheng, 40))
    assert.equal(cun_chu.get().localTracks.some((xiang) => xiang.filePath === ji_lu_2.filePath), false)
    jie_bang()

    // 3. 历史已同步曲目（syncedToLocal: true）无 originSource 时原地补齐，且不复活已被用户移除的曲目
    const li_shi_lu_jing_1 = join(xia_zai_mu_lu, 'old-synced.mp3')
    const li_shi_lu_jing_2 = join(xia_zai_mu_lu, 'old-removed.mp3')
    writeFileSync(li_shi_lu_jing_1, Buffer.alloc(512, 1))
    writeFileSync(li_shi_lu_jing_2, Buffer.alloc(512, 2))
    cun_chu.patch({
      localTracks: [
        {
          id: 'local:old-1',
          source: 'local',
          name: '历史歌',
          singer: '原唱',
          filePath: li_shi_lu_jing_1,
          ext: 'mp3',
          meta: { songId: 8888, filePath: li_shi_lu_jing_1 },
        },
      ],
      downloads: [
        {
          id: 'dl-old-1',
          track: { id: 'wy_8888', songmid: 8888, source: 'wy', name: '历史歌', singer: '原唱' },
          filePath: li_shi_lu_jing_1,
          quality: '320k',
          size: 512,
          receivedBytes: 512,
          status: 'completed',
          progress: 1,
          createdAt: 1000,
          syncedToLocal: true,
        },
        {
          id: 'dl-old-2',
          track: { id: 'wy_9999', songmid: 9999, source: 'wy', name: '已移除歌', singer: '原唱' },
          filePath: li_shi_lu_jing_2,
          quality: '320k',
          size: 512,
          receivedBytes: 512,
          status: 'completed',
          progress: 1,
          createdAt: 900,
          syncedToLocal: true,
        },
      ],
    })
    new DownloadService(cun_chu, yin_yue_fu_wu)
    const bu_qi_hou = cun_chu.get().localTracks
    assert.equal(bu_qi_hou.length, 1)
    assert.equal(bu_qi_hou[0].meta?.originSource, 'wy')
    assert.equal(bu_qi_hou[0].meta?.originId, 'wy_8888')
    assert.equal(bu_qi_hou[0].meta?.originSongmid, 8888)
  } finally {
    globalThis.fetch = yuan_shi_fetch
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})

test('MusicService.lyric 对本地歌曲按多级链路解析歌词，且空歌词不污染缓存', async () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-local-lyric-test-'))
  const cun_chu = new JsonStorage(join(lin_shi_mu_lu, 'store.json'))
  const dai_li = new AudioProxy(join(lin_shi_mu_lu, 'images'))
  const yin_yue_fu_wu = new MusicService(cun_chu, new UserApiManager(), dai_li, join(lin_shi_mu_lu, 'api-cache.json'))

  try {
    // 1. 自带离线歌词（含译文）直接返回
    const zi_dai_jie_guo = await yin_yue_fu_wu.lyric({
      id: 'local:inline',
      source: 'local',
      name: '内置歌词曲',
      singer: '歌手A',
      lrc: '[00:00.00]内置主歌词',
      tlyric: '[00:00.00]Inline Translation',
      filePath: join(lin_shi_mu_lu, 'inline.mp3'),
    })
    assert.equal(zi_dai_jie_guo.lyric, '[00:00.00]内置主歌词')
    assert.equal(zi_dai_jie_guo.tlyric, '[00:00.00]Inline Translation')

    // 2. 同目录同名 .lrc 文件（含 UTF-8 BOM）离线读取返回
    const tong_ming_yin_pin = join(lin_shi_mu_lu, 'sidecar-song.flac')
    const tong_ming_ge_ci = join(lin_shi_mu_lu, 'sidecar-song.lrc')
    writeFileSync(tong_ming_yin_pin, Buffer.alloc(64, 1))
    writeFileSync(tong_ming_ge_ci, '\uFEFF[00:03.00]同目录离线歌词', 'utf8')
    const wen_jian_jie_guo = await yin_yue_fu_wu.lyric({
      id: 'local:sidecar',
      source: 'local',
      name: '同目录曲',
      singer: '歌手B',
      filePath: tong_ming_yin_pin,
    })
    assert.equal(wen_jian_jie_guo.lyric, '[00:03.00]同目录离线歌词')

    // 3. 无 lrc 且无 .lrc 时，通过 meta.originSource 精准还原原在线曲目拉取；若首次拉取为空不写入长缓存
    let qing_qiu_ci_shu = 0
    const yuan_ge_ci_xin_xian = yin_yue_fu_wu.ge_ci_xin_xian.bind(yin_yue_fu_wu)
    const yuan_kua_ping_tai = yin_yue_fu_wu.kua_ping_tai_ge_ci_xin_xian.bind(yin_yue_fu_wu)
    const jian_ce_qu_mu_ji_lu = []

    yin_yue_fu_wu.ge_ci_xin_xian = async (qu_mu) => {
      jian_ce_qu_mu_ji_lu.push(qu_mu)
      qing_qiu_ci_shu += 1
      if (qu_mu.id === 'wy_empty_once') {
        if (qing_qiu_ci_shu === 1) return { lyric: '' }
        return { lyric: '[00:05.00]重试后拉取成功' }
      }
      if (qu_mu.source === 'wy' && qu_mu.id === '150565') {
        return { lyric: '[00:01.00]精准原平台歌词', tlyric: '[00:01.00]Exact Origin' }
      }
      if (qu_mu.source === 'wy' && qu_mu.id === '294529') {
        return { lyric: '[00:02.00]通过下载记录反查命中' }
      }
      return yuan_ge_ci_xin_xian(qu_mu)
    }

    yin_yue_fu_wu.kua_ping_tai_ge_ci_xin_xian = async (qu_mu, ping_tai_zu) => {
      if (qu_mu.name === '纯本地导入曲') {
        assert.deepEqual(ping_tai_zu, ['wy', 'tx', 'kw', 'kg', 'mg'])
        return { lyric: '[00:04.00]跨平台搜索兜底命中' }
      }
      return yuan_kua_ping_tai(qu_mu, ping_tai_zu)
    }

    // 3a. 空结果不缓存，第二次请求应重新拉取并成功
    const kong_ci_qu_mu = {
      id: 'local:retry',
      source: 'local',
      name: '断网重试曲',
      singer: '歌手C',
      filePath: join(lin_shi_mu_lu, 'retry.mp3'),
      meta: { originSource: 'wy', originId: 'wy_empty_once', originSongmid: 1001 },
    }
    const di_yi_ci = await yin_yue_fu_wu.lyric(kong_ci_qu_mu)
    assert.equal(di_yi_ci.lyric, '')
    const di_er_ci = await yin_yue_fu_wu.lyric(kong_ci_qu_mu)
    assert.equal(di_er_ci.lyric, '[00:05.00]重试后拉取成功')
    assert.equal(qing_qiu_ci_shu, 2)

    // 3b. 通过 meta.originSource + originId 精准拉取
    const yuan_lai_yuan_jie_guo = await yin_yue_fu_wu.lyric({
      id: 'local:origin',
      source: 'local',
      name: '二十二',
      singer: '陶喆',
      filePath: join(lin_shi_mu_lu, '22.flac'),
      meta: { originSource: 'wy', originId: '150565', originSongmid: 150565 },
    })
    assert.equal(yuan_lai_yuan_jie_guo.lyric, '[00:01.00]精准原平台歌词')
    assert.equal(yuan_lai_yuan_jie_guo.tlyric, '[00:01.00]Exact Origin')
    assert.equal(jian_ce_qu_mu_ji_lu.at(-1)?.source, 'wy')
    assert.equal(jian_ce_qu_mu_ji_lu.at(-1)?.filePath, undefined)

    // 4. 历史本地曲目无 originSource 时，按 filePath（忽略大小写）反查 storage.downloads 精准拉取
    const li_shi_ying_zi_lu_jing = join(lin_shi_mu_lu, 'ShadowTrack.MP3')
    cun_chu.set('downloads', [
      {
        id: 'dl-shadow',
        track: { id: '294529', songmid: 294529, source: 'wy', name: '影子', singer: '唐艾萱' },
        filePath: li_shi_ying_zi_lu_jing,
        quality: '320k',
        size: 100,
        receivedBytes: 100,
        status: 'completed',
        progress: 1,
        createdAt: 1000,
        syncedToLocal: true,
      },
    ])
    const fan_cha_jie_guo = await yin_yue_fu_wu.lyric({
      id: 'local:legacy-shadow',
      source: 'local',
      name: '影子',
      singer: '唐艾萱',
      filePath: process.platform === 'win32' ? li_shi_ying_zi_lu_jing.toLowerCase() : li_shi_ying_zi_lu_jing,
    })
    assert.equal(fan_cha_jie_guo.lyric, '[00:02.00]通过下载记录反查命中')

    // 5. 纯本地导入曲目无 originSource 且无下载记录时，走跨平台搜索匹配兜底
    const kua_ping_tai_jie_guo = await yin_yue_fu_wu.lyric({
      id: 'local:imported',
      source: 'local',
      name: '纯本地导入曲',
      singer: '未知歌手',
      filePath: join(lin_shi_mu_lu, 'imported.mp3'),
    })
    assert.equal(kua_ping_tai_jie_guo.lyric, '[00:04.00]跨平台搜索兜底命中')

    // 6. 跨平台兜底匹配防误命中：短标题不应误匹配同歌手完全不同的长歌名，但去括号副标题可正常匹配
    const duan_biao_ti_wu_pi_pei = yin_yue_fu_wu.pi_pei_ge_ci_qu_mu(
      { id: 'local:short', source: 'local', name: '爱', singer: '陶喆' },
      [{ id: 'wy_wrong', source: 'wy', name: '爱我还是他', singer: '陶喆' }],
    )
    assert.equal(duan_biao_ti_wu_pi_pei, null)

    const fu_biao_ti_pi_pei = yin_yue_fu_wu.pi_pei_ge_ci_qu_mu(
      { id: 'local:sub', source: 'local', name: '二十二 (重制版)', singer: '陶喆' },
      [
        { id: 'wy_inst', source: 'wy', name: '二十二 (伴奏)', singer: '陶喆' },
        { id: 'wy_ok', source: 'wy', name: '二十二', singer: '陶喆' },
      ],
    )
    assert.equal(fu_biao_ti_pi_pei?.id, 'wy_ok')
  } finally {
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})

test('JsonStorage.patch 忽略 undefined 且规范化兜底防备份缺省字段破坏状态', () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-storage-guard-'))
  try {
    const cun_chu = new JsonStorage(lin_shi_mu_lu)
    cun_chu.patch({
      recentTracks: [{ id: '1', source: 'wy', name: '测试歌', singer: '歌手' }],
      dislikeList: ['规则A'],
      searchHistory: ['周杰伦'],
    })
    cun_chu.patch({
      recentTracks: undefined,
      dislikeList: undefined,
      searchHistory: undefined,
      lists: undefined,
    })
    const dang_qian = cun_chu.get()
    assert.equal(dang_qian.recentTracks.length, 1)
    assert.deepEqual(dang_qian.dislikeList, ['规则A'])
    assert.deepEqual(dang_qian.searchHistory, ['周杰伦'])
    assert.ok(Array.isArray(dang_qian.lists.default))
  } finally {
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})

test('requestFromSandbox 拦截 302 重定向到私网/回环地址的 SSRF 绕过', async () => {
  const yuan_shi_fetch = globalThis.fetch
  let diao_yong_ci_shu = 0
  globalThis.fetch = async (di_zhi) => {
    diao_yong_ci_shu += 1
    if (String(di_zhi).startsWith('https://public.example.test/start')) {
      return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1:9999/secret' } })
    }
    throw new Error('不应发起到内网的二次请求')
  }
  try {
    await assert.rejects(
      requestFromSandbox('https://public.example.test/start', { method: 'GET' }),
      /安全策略拒绝/,
    )
    assert.equal(diao_yong_ci_shu, 1)
  } finally {
    globalThis.fetch = yuan_shi_fetch
  }
})

test('DownloadService 使用 .part 原子改名落盘、支持失败 retry 与 abortAllSync 清理残损 .part', async () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-dl-part-retry-'))
  const xia_zai_mu_lu = join(lin_shi_mu_lu, 'downloads')
  const cun_chu = new JsonStorage(lin_shi_mu_lu)
  cun_chu.set('setting', { downloadDir: xia_zai_mu_lu })
  const yuan_shi_fetch = globalThis.fetch
  let qing_qiu_ci_shu = 0

  globalThis.fetch = async () => {
    qing_qiu_ci_shu += 1
    if (qing_qiu_ci_shu === 1) {
      return new Response(null, { status: 500 })
    }
    const shu_ju = Buffer.alloc(1024, 9)
    return new Response(shu_ju, {
      status: 200,
      headers: { 'content-type': 'audio/mpeg', 'content-length': String(shu_ju.length) },
    })
  }

  try {
    const yin_yue_fu_wu = {
      resolve: async () => ({
        url: 'https://cdn.example.com/song.mp3',
        rawUrl: 'https://cdn.example.com/song.mp3',
        quality: '320k',
        source: 'wy',
      }),
      lyric: async () => ({ lyric: '' }),
    }
    const xia_zai_qi = new DownloadService(cun_chu, yin_yue_fu_wu)
    const deng_dai_zhuang_tai = (ren_wu_id, mu_biao_ji) =>
      new Promise((wan_cheng, ju_jue) => {
        const jian_cha = (lie_biao) => {
          const zhao_dao = lie_biao.find((xiang) => xiang.id === ren_wu_id)
          if (zhao_dao && mu_biao_ji.includes(zhao_dao.status)) {
            clearTimeout(chao_shi)
            qu_xiao()
            wan_cheng(zhao_dao)
          }
        }
        const chao_shi = setTimeout(() => { qu_xiao(); ju_jue(new Error('等待下载状态超时')) }, 5000)
        const qu_xiao = xia_zai_qi.onProgress(jian_cha)
        jian_cha(xia_zai_qi.list())
      })

    const ren_wu = await xia_zai_qi.start({ id: 'r1', source: 'wy', name: '重试歌', singer: '歌手' }, '320k')
    const shi_bai_ji_lu = await deng_dai_zhuang_tai(ren_wu.id, ['failed'])
    assert.equal(shi_bai_ji_lu.status, 'failed')
    assert.equal(existsSync(`${shi_bai_ji_lu.filePath}.part`), false)

    await xia_zai_qi.retry(ren_wu.id)
    const cheng_gong_ji_lu = await deng_dai_zhuang_tai(ren_wu.id, ['completed'])
    assert.equal(cheng_gong_ji_lu.status, 'completed')
    assert.equal(existsSync(cheng_gong_ji_lu.filePath), true)
    assert.equal(existsSync(`${cheng_gong_ji_lu.filePath}.part`), false)

    // 模拟退出时仍有 downloading 记录和 .part 残留
    const can_sun_lu_jing = join(xia_zai_mu_lu, 'aborted.mp3')
    writeFileSync(`${can_sun_lu_jing}.part`, Buffer.from('partial'))
    cun_chu.set('downloads', [{
      id: 'dl-aborted',
      track: { id: 'a1', source: 'wy', name: '退出中断歌', singer: '歌手' },
      filePath: can_sun_lu_jing,
      quality: '320k',
      size: 100,
      receivedBytes: 7,
      status: 'downloading',
      progress: 0.07,
      createdAt: Date.now(),
    }])
    xia_zai_qi.abortAllSync()
    assert.equal(existsSync(`${can_sun_lu_jing}.part`), false)
    assert.equal(cun_chu.get().downloads[0].status, 'failed')
  } finally {
    globalThis.fetch = yuan_shi_fetch
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})

test('AccountSync 同步期间保护本地新增改动不被旧合并结果覆盖，并传播歌单删除标记', async () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-sync-race-'))
  try {
    const cun_chu = new JsonStorage(lin_shi_mu_lu)
    cun_chu.patch({
      userList: [{ id: 'p1', name: '初始歌单' }],
      lists: { default: [], love: [{ id: 's1', source: 'wy', name: '旧红心', singer: 'A' }], temp: [], p1: [] },
      deletedPlaylistIds: { p_old: 1000 },
      accountSession: { accessToken: 't', refreshToken: 'r', user: { id: 'u1', username: 'u' } },
    })
    const tong_bu = new AccountSync(cun_chu)
    let jie_suo_put
    let yi_diao_du = false
    tong_bu.schedule = () => { yi_diao_du = true }
    tong_bu.request = async (lu_jing, fang_fa = 'GET', qing_qiu_shu_ju) => {
      if (fang_fa === 'GET') {
        return {
          snapshot: {
            playlists: {
              userList: [{ id: 'p_old', name: '云端已删歌单', updatedAt: 500 }],
              lists: { default: [], love: [], temp: [], p_old: [{ id: 'x', source: 'wy' }] },
              playlistCovers: { p_old: 'cover' },
              updatedAt: 500,
            },
          },
          domains: { playlists: { domain: 'playlists', version: 1, hash: 'h1', updatedAt: 500 } },
        }
      }
      assert.equal(qing_qiu_shu_ju.domains.playlists.deletedPlaylistIds.p_old, 1000)
      assert.equal(qing_qiu_shu_ju.domains.playlists.userList.some(item => item.id === 'p_old'), false)
      await new Promise((wan_cheng) => { jie_suo_put = wan_cheng })
      return { domains: { playlists: { domain: 'playlists', version: 2, hash: 'h2', updatedAt: 2000 } } }
    }

    const tong_bu_ren_wu = tong_bu.sync(['playlists'], 'merge')
    await new Promise((wan_cheng) => setTimeout(wan_cheng, 20))
    // 同步网络耗时期间，用户在本地新增了红心歌曲
    cun_chu.set('lists', {
      ...cun_chu.get().lists,
      love: [
        ...cun_chu.get().lists.love,
        { id: 's2', source: 'wy', name: '同步中新增红心', singer: 'B' },
      ],
    })
    jie_suo_put()
    await tong_bu_ren_wu

    const zui_zhong = cun_chu.get()
    assert.equal(zui_zhong.lists.love.some(item => item.id === 's2'), true)
    assert.equal(zui_zhong.userList.some(item => item.id === 'p_old'), false)
    assert.equal(yi_diao_du, true)
  } finally {
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})

test('AudioProxy 与 MusicService 缓存统计与一键清理正常释放磁盘空间', async () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-cache-clear-'))
  const tu_pian_mu_lu = join(lin_shi_mu_lu, 'images')
  const jie_kou_huan_cun_lu_jing = join(lin_shi_mu_lu, 'api-cache.json')
  const cun_chu = new JsonStorage(lin_shi_mu_lu)
  const dai_li = new AudioProxy(tu_pian_mu_lu)
  const yin_yue_fu_wu = new MusicService(cun_chu, new UserApiManager(), dai_li, jie_kou_huan_cun_lu_jing)
  try {
    writeFileSync(jie_kou_huan_cun_lu_jing, JSON.stringify({ demo: { value: 1, storedAt: 1, freshUntil: 2, staleUntil: 3 } }))
    const tu_pian_wen_jian = join(tu_pian_mu_lu, 'demo.jpg')
    const { mkdirSync } = await import('node:fs')
    mkdirSync(tu_pian_mu_lu, { recursive: true })
    writeFileSync(tu_pian_wen_jian, Buffer.alloc(2048, 3))

    const qian_tu = await dai_li.getImageCacheStats()
    const qian_api = await yin_yue_fu_wu.getApiCacheStats()
    assert.equal(qian_tu.files, 1)
    assert.equal(qian_tu.bytes, 2048)
    assert.ok(qian_api.bytes > 0)

    const qing_tu = await dai_li.clearImageCache()
    const qing_api = await yin_yue_fu_wu.clearCaches()
    assert.equal(qing_tu, 2048)
    assert.equal(qing_api, qian_api.bytes)
    assert.deepEqual(await dai_li.getImageCacheStats(), { bytes: 0, files: 0 })
    assert.deepEqual(await yin_yue_fu_wu.getApiCacheStats(), { bytes: 0 })
  } finally {
    dai_li.close()
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})
