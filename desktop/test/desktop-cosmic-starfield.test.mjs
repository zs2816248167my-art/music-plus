import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import ts from 'typescript'

const dang_qian_mu_lu = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const { DEFAULT_REACTIVE_VISUALS } = require('../dist/desktop/src/main/storage.js')

function jia_zai_ts(xiang_dui_lu_jing) {
  const yuan_ma = readFileSync(join(dang_qian_mu_lu, xiang_dui_lu_jing), 'utf8')
  const bian_yi = ts.transpileModule(yuan_ma, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  })
  const mo_kuai = { exports: {} }
  const zhi_xing = new Function('exports', 'module', 'require', bian_yi.outputText)
  zhi_xing(mo_kuai.exports, mo_kuai, () => ({}))
  return mo_kuai.exports
}

test('深空写实星系模型：确定性前缀保结构、永不消散且黑体色温合法', () => {
  const engine = jia_zai_ts('../src/renderer/ui/immersive/starfieldEngine.ts')
  assert.equal(engine.gpuStarCountForQuality('off'), 0)
  assert.equal(engine.gpuStarCountForQuality('low'), 6000)
  assert.equal(engine.gpuStarCountForQuality('auto'), 18000)
  assert.equal(engine.gpuStarCountForQuality('high'), 48000)

  const g48 = engine.createCosmicGalaxyData(123456, 48000)
  const g18 = engine.createCosmicGalaxyData(123456, 18000)
  const g6 = engine.createCosmicGalaxyData(123456, 6000)

  // 前缀完全一致：降档不会重新洗牌整片星空
  assert.equal(g48.stars.length, 48000 * engine.STAR_VERTEX_STRIDE)
  assert.deepEqual(g48.stars.subarray(0, g6.stars.length), g6.stars)
  assert.deepEqual(g48.stars.subarray(0, g18.stars.length), g18.stars)

  // 检查所有数值有限且色温/分组比例合理
  let farCount = 0
  let armCount = 0
  let clusterCount = 0
  for (let i = 0; i < 6000; i += 1) {
    const b = i * engine.STAR_VERTEX_STRIDE
    for (let k = 0; k < engine.STAR_VERTEX_STRIDE; k += 1) {
      assert.ok(Number.isFinite(g6.stars[b + k]), `star[${i}][${k}] must be finite`)
    }
    const g = g6.stars[b + 9]
    if (g === 0) farCount += 1
    else if (g === 1) armCount += 1
    else clusterCount += 1
  }
  assert.ok(farCount > 2300 && farCount < 3200, `farCount=${farCount}`)
  assert.ok(armCount > 2400 && armCount < 3300, `armCount=${armCount}`)
  assert.ok(clusterCount > 260 && clusterCount < 620, `clusterCount=${clusterCount}`)
  assert.equal(g48.heroCount, 16)
  assert.equal(g48.cloudCount, 120)
  assert.equal(g48.bokehCount, 36)

  // 2D 兜底投影在 0s / 15s / 60s / 600s 保持屏内星数稳定，绝不随时间崩塌消散
  const legacyStars = engine.createAmbientStars(17, 3600)
  const buffers = engine.ambientStarBuffers(legacyStars)
  const used = new Int32Array(engine.STAR_BUCKETS)
  const silentAudio = { spectrum: new Float32Array(32), bass: 0, mid: 0, treble: 0, beat: 0, beatImpulse: 0, active: false }
  const countVisibleAt = (sec) => {
    engine.projectAmbientStars(legacyStars, 1920, 1080, 0, 0, buffers, used, sec, DEFAULT_REACTIVE_VISUALS, silentAudio)
    let sum = 0
    for (const u of used) sum += u / 2
    return sum
  }
  const v0 = countVisibleAt(0)
  const v60 = countVisibleAt(60)
  const v600 = countVisibleAt(600)
  assert.ok(v0 > 2000, `v0=${v0}`)
  assert.ok(v60 >= v0 * 0.85, `v60=${v60} should stay close to v0=${v0}`)
  assert.ok(v600 >= v0 * 0.85, `v600=${v600} should stay close to v0=${v0}`)
})

test('DesktopAudioAnalyzer.sampleForFrame 同帧不重复衰减，且静音帧绝不污染已分发快照', () => {
  const { DesktopAudioAnalyzer } = jia_zai_ts('../src/renderer/ui/immersive/audioAnalyzer.ts')
  const analyzer = new DesktopAudioAnalyzer()
  const mockBins = new Uint8Array(1024)
  // 在 60~110Hz 注入强底鼓能量（48000 / 2048 ≈ 23.4Hz/bin -> bin 3..5）
  mockBins[3] = 240
  mockBins[4] = 250
  mockBins[5] = 220
  mockBins[12] = 140
  mockBins[60] = 120
  let callCount = 0
  analyzer.yin_pin_shang_xia_wen = { state: 'running', sampleRate: 48000 }
  analyzer.fen_xi_jie_dian = {
    fftSize: 2048,
    frequencyBinCount: 1024,
    getByteFrequencyData(target) {
      callCount += 1
      target.set(mockBins)
    },
  }
  analyzer.pin_lv_shu_ju = new Uint8Array(1024)
  analyzer.shang_yi_pin_lv_shu_ju = new Uint8Array(1024)

  const f1 = analyzer.sampleForFrame(10, 1000, DEFAULT_REACTIVE_VISUALS, true)
  const f2 = analyzer.sampleForFrame(10, 1000, DEFAULT_REACTIVE_VISUALS, true)
  const f3 = analyzer.sampleForFrame(10, 1000, DEFAULT_REACTIVE_VISUALS, true)
  assert.equal(callCount, 1, '同一 frameId 只允许采样一次 FFT')
  assert.equal(f1.beatImpulse, f2.beatImpulse)
  assert.equal(f2.beatImpulse, f3.beatImpulse)
  assert.ok(f1.active && f1.beatImpulse > 0.3)

  const snapshotBeforeMute = Array.from(f1.spectrum)
  const muted = analyzer.sampleForFrame(11, 1016, DEFAULT_REACTIVE_VISUALS, false)
  assert.equal(muted.active, false)
  assert.deepEqual(Array.from(f1.spectrum), snapshotBeforeMute, '静音帧不得原地清零历史已分发快照')
})

test('CosmicMotionController 60Hz/120Hz 包络一致、默认开启星晕与流星且暂停可进入 0fps 休眠', () => {
  assert.equal(DEFAULT_REACTIVE_VISUALS.particleGlow, true)
  assert.equal(DEFAULT_REACTIVE_VISUALS.meteorsEnabled, true)

  const engine = jia_zai_ts('../src/renderer/ui/immersive/starfieldEngine.ts')
  const ctrl60 = new engine.CosmicMotionController()
  const ctrl120 = new engine.CosmicMotionController()
  ctrl60.setSeed(99)
  ctrl120.setSeed(99)
  ctrl60.setTargetAccent('#58a6ff', true)
  ctrl120.setTargetAccent('#58a6ff', true)

  const activeAudio = {
    spectrum: new Float32Array(32).fill(0.5),
    bass: 0.72,
    mid: 0.55,
    treble: 0.45,
    beat: 0.8,
    beatImpulse: 0.85,
    active: true,
  }
  const silentAudio = {
    spectrum: new Float32Array(32),
    bass: 0,
    mid: 0,
    treble: 0,
    beat: 0,
    beatImpulse: 0,
    active: false,
  }
  const optsPlay = { playing: true, backgroundMotion: true, visualEffectsEnabled: true, starPulseEnabled: true, viewMode: 'disc' }
  const optsPause = { playing: false, backgroundMotion: true, visualEffectsEnabled: true, starPulseEnabled: true, viewMode: 'disc' }

  let s60
  let s120
  for (let i = 0; i < 30; i += 1) s60 = ctrl60.step(1 / 60, activeAudio, DEFAULT_REACTIVE_VISUALS, optsPlay)
  for (let i = 0; i < 60; i += 1) s120 = ctrl120.step(1 / 120, activeAudio, DEFAULT_REACTIVE_VISUALS, optsPlay)

  assert.ok(Math.abs(s60.nebulaBreath - s120.nebulaBreath) < 0.02, `60Hz=${s60.nebulaBreath} vs 120Hz=${s120.nebulaBreath}`)
  assert.ok(Math.abs(s60.clusterGlow - s120.clusterGlow) < 0.02)
  assert.ok(s60.waveUniforms[3] > 0 || ctrl60.bo_wen_chi.some((w) => w.active), '强 Kick 应触发径向引力波')

  // 暂停衰减足够时间后必然收敛进入 0fps 休眠
  for (let i = 0; i < 600; i += 1) ctrl60.step(1 / 60, silentAudio, DEFAULT_REACTIVE_VISUALS, optsPause)
  assert.equal(ctrl60.isSettled(), true)

  // DPR 像素封顶与自适应帧时守护
  const dpr4k = engine.computeEffectiveDpr(2, 3840, 2160, 'auto')
  assert.ok(dpr4k < 0.65, `4K auto DPR should be capped by 2.6M pixel budget, got ${dpr4k}`)
  const dpr1080 = engine.computeEffectiveDpr(2, 1920, 1080, 'auto')
  assert.ok(dpr1080 <= 1.25 && dpr1080 >= 1.0, `1080p auto DPR=${dpr1080}`)

  const guard = new engine.AdaptiveQualityGuard()
  let t = 0
  for (let i = 0; i < 160; i += 1) {
    t += 30
    guard.recordFrame(30, t)
  }
  assert.ok(guard.level >= 1, '持续 30ms 掉帧 2s 以上应平滑降级')
})

test('360° 全景立体星系：0°/90°/180°/270°/±90° 任意朝向左右两侧星点饱满，且歌词旋转无界 360° 滑行', () => {
  const engine = jia_zai_ts('../src/renderer/ui/immersive/starfieldEngine.ts')
  const g18 = engine.createCosmicGalaxyData(20261227, 18000)

  // 用与 STARS_VERT 完全一致的原点全景相机矩阵验证 6 个方向（含 180° 背面及左右两侧视野）
  const countInView = (yawDeg, pitchDeg) => {
    const yaw = (yawDeg * Math.PI) / 180
    const pitch = (pitchDeg * Math.PI) / 180
    const cy = Math.cos(yaw), sy = Math.sin(yaw)
    const cp = Math.cos(pitch), sp = Math.sin(pitch)
    const focal = 1.52 - 0.2 * 0.22
    const aspect = 16 / 10
    let total = 0, left = 0, right = 0
    for (let i = 0; i < 18000; i += 1) {
      const b = i * engine.STAR_VERTEX_STRIDE
      const px = g18.stars[b], py = g18.stars[b + 1], pz = g18.stars[b + 2]
      const r1x = px * cy + pz * sy
      const r1z = pz * cy - px * sy
      const camY = py * cp - r1z * sp
      const camZ = py * sp + r1z * cp
      if (camZ < 0.22) continue
      const persp = focal / camZ
      const ndcX = (r1x * persp) / aspect
      const ndcY = camY * persp
      if (Math.abs(ndcX) <= 1 && Math.abs(ndcY) <= 1) {
        total += 1
        if (ndcX < -0.35) left += 1
        if (ndcX > 0.35) right += 1
      }
    }
    return { total, left, right }
  }

  for (const [yaw, pitch, minTotal, minSide] of [
    [0, 0, 1600, 450],
    [90, 0, 1600, 450],
    [180, 0, 1600, 450],
    [270, 0, 1600, 450],
    [0, 85, 1000, 280],
    [180, -70, 1000, 280],
  ]) {
    const v = countInView(yaw, pitch)
    assert.ok(v.total >= minTotal, `视角(${yaw}°,${pitch}°)屏内星数应>=${minTotal}，实际=${v.total}`)
    assert.ok(v.left >= minSide, `视角(${yaw}°,${pitch}°)左侧星数应>=${minSide}，实际=${v.left}`)
    assert.ok(v.right >= minSide, `视角(${yaw}°,${pitch}°)右侧星数应>=${minSide}，实际=${v.right}`)
  }

  // 验证 360° 无界旋转与自由停稳（不再锁死在 ±68° 或强行弹回 0°）
  let rot = { yaw: 0, pitch: 0 }
  for (let i = 0; i < 10; i += 1) rot = engine.rotateLyric(rot, 60, 0) // +168°
  assert.ok(rot.yaw > 120, `连续横拖应可突破 120°，实际=${rot.yaw}`)
  rot = engine.rotateLyric(rot, 100, 0) // 跨越 +180° 自动无缝环绕到负半周
  assert.ok(rot.yaw < -120, `跨越 180° 应环绕至负半周，实际=${rot.yaw}`)

  let spin60 = engine.lyricReleaseSpin({ yaw: 140, pitch: 25 }, 720, 0)
  for (let i = 0; i < 240; i += 1) spin60 = engine.advanceLyricSpin(spin60, 1 / 60)
  assert.equal(spin60.yawSpeed, 0)
  assert.ok(Math.abs(spin60.rotation.yaw) > 90, `惯性减速后应停留在目标方位而非弹回 0°，实际=${spin60.rotation.yaw}`)

  let spin120 = engine.lyricReleaseSpin({ yaw: 140, pitch: 25 }, 720, 0)
  for (let i = 0; i < 480; i += 1) spin120 = engine.advanceLyricSpin(spin120, 1 / 120)
  assert.equal(spin120.yawSpeed, 0)
  assert.ok(
    Math.abs(engine.wrapLyricAngle(spin60.rotation.yaw - spin120.rotation.yaw)) < 2.5,
    `60Hz 与 120Hz 滑行终点应一致：60Hz=${spin60.rotation.yaw}, 120Hz=${spin120.rotation.yaw}`,
  )
})
