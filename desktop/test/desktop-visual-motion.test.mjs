import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import ts from 'typescript'

const dang_qian_mu_lu = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const { JsonStorage } = require('../dist/desktop/src/main/storage.js')
const { AccountSync } = require('../dist/desktop/src/main/accountSync.js')

function jia_zai_ts_mo_kuai(xiang_dui_lu_jing) {
  const yuan_ma = readFileSync(join(dang_qian_mu_lu, xiang_dui_lu_jing), 'utf8')
  const bian_yi_jie_guo = ts.transpileModule(yuan_ma, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  })
  const mo_kuai_dui_xiang = { exports: {} }
  const zhi_xing_qi = new Function('exports', 'module', 'require', bian_yi_jie_guo.outputText)
  zhi_xing_qi(mo_kuai_dui_xiang.exports, mo_kuai_dui_xiang, () => ({}))
  return mo_kuai_dui_xiang.exports
}

test('ji_suan_3d_qing_xie 在中心点归零、边缘对称且防护越界与 NaN', () => {
  const { ji_suan_3d_qing_xie } = jia_zai_ts_mo_kuai('../src/renderer/ui/motion/li_ti_qing_xie.ts')

  const zhong_xin = ji_suan_3d_qing_xie(0.5, 0.5, 8)
  assert.equal(zhong_xin.rotateX, 0)
  assert.equal(zhong_xin.rotateY, 0)
  assert.equal(zhong_xin.glareX, 50)
  assert.equal(zhong_xin.glareY, 50)

  const zuo_shang = ji_suan_3d_qing_xie(0, 0, 10)
  assert.equal(zuo_shang.rotateX, 10)
  assert.equal(zuo_shang.rotateY, -10)
  assert.equal(zuo_shang.glareX, 0)
  assert.equal(zuo_shang.glareY, 0)

  const you_xia_yue_jie = ji_suan_3d_qing_xie(2.5, -1, 6)
  assert.equal(you_xia_yue_jie.rotateX, 6)
  assert.equal(you_xia_yue_jie.rotateY, 6)

  const fei_shu_zhi = ji_suan_3d_qing_xie(Number.NaN, Number.POSITIVE_INFINITY, 8)
  assert.equal(fei_shu_zhi.rotateX, 0)
  assert.equal(fei_shu_zhi.rotateY, 0)
})

test('ji_suan_coverflow_bu_ju 正确计算循环环绕、3D 对称偏转与可见范围', () => {
  const { ji_suan_coverflow_bu_ju } = jia_zai_ts_mo_kuai('../src/renderer/ui/components/CoverFlow3D.tsx')

  const zhong_xin = ji_suan_coverflow_bu_ju(0, 0, 7)
  assert.equal(zhong_xin.offset, 0)
  assert.equal(zhong_xin.rotateY, 0)
  assert.equal(zhong_xin.translateZ, 0)
  assert.equal(zhong_xin.scale, 1)
  assert.equal(zhong_xin.visible, true)

  // 索引 6 相对索引 0 应环绕为 -1（左侧紧邻卡片）
  const zuo_lin = ji_suan_coverflow_bu_ju(6, 0, 7)
  assert.equal(zuo_lin.offset, -1)
  assert.equal(zuo_lin.rotateY, 42)
  assert.ok(zuo_lin.translateX < 0)
  assert.ok(zuo_lin.translateZ < 0)
  assert.equal(zuo_lin.visible, true)

  // 索引 1 相对索引 0 为 +1（右侧紧邻卡片），角度与位移与左侧严格对称
  const you_lin = ji_suan_coverflow_bu_ju(1, 0, 7)
  assert.equal(you_lin.offset, 1)
  assert.equal(you_lin.rotateY, -42)
  assert.equal(you_lin.translateX, -zuo_lin.translateX)
  assert.equal(you_lin.zIndex, zuo_lin.zIndex)

  // 距离超过 2 的卡片自动隐藏
  const yuan_chu = ji_suan_coverflow_bu_ju(3, 0, 7)
  assert.equal(yuan_chu.visible, false)
  assert.equal(yuan_chu.opacity, 0)
})

test('ping_hua_pin_pu_zhen 按阻尼系数平滑收敛并限制越界权重', () => {
  const { ping_hua_pin_pu_zhen } = jia_zai_ts_mo_kuai('../src/renderer/ui/motion/yin_pin_lv_dong.ts')

  const shang_yi = new Float32Array([0, 0.5, 1])
  const yi_bu = ping_hua_pin_pu_zhen([1, 0.5, 0], shang_yi, 0.5)
  assert.ok(Math.abs(yi_bu[0] - 0.5) < 1e-6)
  assert.ok(Math.abs(yi_bu[1] - 0.5) < 1e-6)
  assert.ok(Math.abs(yi_bu[2] - 0.5) < 1e-6)

  // 权重超限时钳制至 [0, 1]
  const man_quan_zhong = ping_hua_pin_pu_zhen([0.8, 0.2], new Float32Array([0, 1]), 5)
  assert.ok(Math.abs(man_quan_zhong[0] - 0.8) < 1e-6)
  assert.ok(Math.abs(man_quan_zhong[1] - 0.2) < 1e-6)
})

test('JsonStorage 与 AccountSync 支持 cyber 主题与动效设置持久化，未知主题仍回退 light', () => {
  const lin_shi_mu_lu = mkdtempSync(join(tmpdir(), 'music-plus-visual-'))
  try {
    const cun_chu = new JsonStorage(lin_shi_mu_lu)
    const mo_ren = cun_chu.get()
    assert.equal(mo_ren.theme, 'light')
    assert.equal(mo_ren.setting.motionIntensity, 'ultra')
    assert.equal(mo_ren.setting.enable3DEffects, true)
    assert.equal(mo_ren.setting.enableAudioReactiveUi, true)
    assert.equal(mo_ren.setting.recommendHeroMode, 'coverflow')

    cun_chu.patch({
      theme: 'cyber',
      setting: {
        motionIntensity: 'balanced',
        enable3DEffects: false,
        recommendHeroMode: 'grid',
      },
    })
    cun_chu.flushSync()

    const chong_zai = new JsonStorage(lin_shi_mu_lu)
    assert.equal(chong_zai.get().theme, 'cyber')
    assert.equal(chong_zai.get().setting.motionIntensity, 'balanced')
    assert.equal(chong_zai.get().setting.enable3DEffects, false)
    assert.equal(chong_zai.get().setting.recommendHeroMode, 'grid')

    const tong_bu = new AccountSync(chong_zai)
    const kuai_zhao = tong_bu.snapshot()
    assert.equal(kuai_zhao.settings.theme, 'cyber')

    chong_zai.set('theme', 'unknown-broken-theme')
    assert.equal(chong_zai.get().theme, 'light')
  } finally {
    rmSync(lin_shi_mu_lu, { recursive: true, force: true })
  }
})
