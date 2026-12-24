import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const dang_qian_mu_lu = dirname(fileURLToPath(import.meta.url))

function jia_zai_ts_mo_kuai(xiang_dui_lu_jing) {
  const yuan_ma = readFileSync(join(dang_qian_mu_lu, xiang_dui_lu_jing), 'utf8')
  const bian_yi_jie_guo = ts.transpileModule(yuan_ma, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  })
  const mo_kuai_dui_xiang = { exports: {} }
  const zhi_xing_qi = new Function('exports', 'module', 'require', bian_yi_jie_guo.outputText)
  zhi_xing_qi(mo_kuai_dui_xiang.exports, mo_kuai_dui_xiang, () => ({}))
  return mo_kuai_dui_xiang.exports
}

test('createPrefetchCache 支持 TTL 过期淘汰与 LRU 容量上限淘汰', () => {
  const { createPrefetchCache } = jia_zai_ts_mo_kuai('../src/renderer/ui/utils.ts')
  let dang_qian_hao_miao = 1000
  const yu_re_huan_cun = createPrefetchCache(3, 5000, () => dang_qian_hao_miao)

  yu_re_huan_cun.mark('wy:1:320k')
  yu_re_huan_cun.mark('wy:2:320k')
  yu_re_huan_cun.mark('wy:3:320k')
  assert.equal(yu_re_huan_cun.size(), 3)
  assert.equal(yu_re_huan_cun.has('wy:1:320k'), true)

  // 超出上限 3 条时淘汰最早的 wy:1:320k
  yu_re_huan_cun.mark('wy:4:320k')
  assert.equal(yu_re_huan_cun.size(), 3)
  assert.equal(yu_re_huan_cun.has('wy:1:320k'), false)
  assert.equal(yu_re_huan_cun.has('wy:4:320k'), true)

  // 超过 TTL 5000ms 后自动过期失效，允许后续重新预热
  dang_qian_hao_miao += 5001
  assert.equal(yu_re_huan_cun.has('wy:2:320k'), false)
  assert.equal(yu_re_huan_cun.size(), 0)
})

test('createRequestGuard 拦截慢请求晚归，仅放行最新一次请求序号', () => {
  const { createRequestGuard } = jia_zai_ts_mo_kuai('../src/renderer/ui/utils.ts')
  const qing_qiu_shou_wei = createRequestGuard()

  const jiu_bang_dan_xu_hao = qing_qiu_shou_wei.next()
  const xin_bang_dan_xu_hao = qing_qiu_shou_wei.next()

  assert.equal(qing_qiu_shou_wei.isLatest(jiu_bang_dan_xu_hao), false)
  assert.equal(qing_qiu_shou_wei.isLatest(xin_bang_dan_xu_hao), true)
  assert.equal(qing_qiu_shou_wei.current(), xin_bang_dan_xu_hao)
})

test('单曲循环连续重播与退出前补采样均可独立准确累计听歌时长', () => {
  const { createListeningClock, getHeardSeconds, sampleListeningClock } = jia_zai_ts_mo_kuai('../src/renderer/ui/listeningClock.ts')

  // 第一遍完整播放 0 -> 180 秒后结算
  let di_yi_bian = createListeningClock(0, 0)
  for (let miao = 10; miao <= 180; miao += 10) {
    di_yi_bian = sampleListeningClock(di_yi_bian, miao, miao * 1000, 1, true)
  }
  assert.equal(Math.round(di_yi_bian.listenedSeconds), 180)
  assert.equal(Math.round(getHeardSeconds(di_yi_bian)), 180)

  // 单曲循环原地重置 currentTime = 0 时重新初始化第二遍计时器，验证第二遍仍正常累计不漏记
  let di_er_bian = createListeningClock(0, 180_000)
  for (let miao = 10; miao <= 180; miao += 10) {
    di_er_bian = sampleListeningClock(di_er_bian, miao, (180 + miao) * 1000, 1, true)
  }
  assert.equal(Math.round(di_er_bian.listenedSeconds), 180)
  assert.equal(Math.round(getHeardSeconds(di_er_bian)), 180)

  // 模拟窗口关闭 beforeunload 前在两次 timeupdate 之间补做一次采样并结算
  let tui_chu_qian = createListeningClock(0, 400_000)
  tui_chu_qian = sampleListeningClock(tui_chu_qian, 6, 406_000, 1, true)
  // 此时仅 6s 未达 8s 阈值，再过 3.2s 关闭窗口触发补采样后达到 9.2s（>= 8s 可正常落库）
  tui_chu_qian = sampleListeningClock(tui_chu_qian, 9.2, 409_200, 1, true)
  assert.equal(Math.round(tui_chu_qian.listenedSeconds), 9)
})
