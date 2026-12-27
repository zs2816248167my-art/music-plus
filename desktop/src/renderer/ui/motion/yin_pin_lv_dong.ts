import type { ReactiveVisualsConfig } from '../../../shared/ipcTypes'
import type { AudioMotionFrame, DesktopAudioAnalyzer } from '../immersive/audioAnalyzer'

type Lv_dong_zhen = Omit<AudioMotionFrame, 'beat'>

export interface Shi_jue_zhen_xin_xi {
  frameId: number
  nowMs: number
  deltaSec: number
}

const cai_yang_pei_zhi: ReactiveVisualsConfig = {
  intensity: 0.85, depth: 0.2, coverResolution: 512, cinema: 0.5, cinemaEnabled: true,
  particleGlow: true, meteorsEnabled: true, outlineHighlight: false, starRiver: true, particleSize: 1, speed: 1,
  twist: 0, colorTension: 1.1, bloom: 0.62, scatter: 0, backgroundDim: 0.2,
  terrainEnabled: false, terrainHeight: 0.55, terrainDepth: 0.6, terrainOffset: 0.78,
  spectrumEnabled: true, kickAuto: true, kickSensitivity: 1, kickLowHz: 45, kickHighHz: 170,
  bassWeight: 1, midWeight: 0.65, trebleWeight: 0.45,
}

export function ping_hua_pin_pu_zhen(mu_biao: ArrayLike<number>, shang_yi: Float32Array, xi_shu = 0.32): Float32Array {
  const quan_zhong = Math.min(1, Math.max(0, xi_shu))
  return Float32Array.from(mu_biao, (zhi, suo_yin) => {
    const jiu_zhi = shang_yi[suo_yin] ?? 0
    return jiu_zhi + (zhi - jiu_zhi) * quan_zhong
  })
}

const shi_jue_hui_diao_ji = new Set<(zhen: Shi_jue_zhen_xin_xi) => boolean>()
let shi_jue_zhen_hao = 0
let shang_ci_zhen_shi_ke: number | null = null
let shi_jue_bian_liang_raf_biao_shi: number | undefined

function zhi_xing_shi_jue_zhen(shi_ke: number) {
  shi_jue_bian_liang_raf_biao_shi = undefined
  if (!shi_jue_hui_diao_ji.size) {
    shang_ci_zhen_shi_ke = null
    return
  }
  const jian_ge_miao =
    shang_ci_zhen_shi_ke === null
      ? 1 / 60
      : Math.min(0.05, Math.max(0, (shi_ke - shang_ci_zhen_shi_ke) / 1000))
  shang_ci_zhen_shi_ke = shi_ke
  shi_jue_zhen_hao += 1
  const zhen_xin_xi: Shi_jue_zhen_xin_xi = {
    frameId: shi_jue_zhen_hao,
    nowMs: shi_ke,
    deltaSec: jian_ge_miao,
  }
  let xu_yao_ji_xu = false
  for (const hui_diao of shi_jue_hui_diao_ji) {
    if (hui_diao(zhen_xin_xi)) xu_yao_ji_xu = true
  }
  if (xu_yao_ji_xu && shi_jue_hui_diao_ji.size) {
    shi_jue_bian_liang_raf_biao_shi = window.requestAnimationFrame(zhi_xing_shi_jue_zhen)
  } else {
    shang_ci_zhen_shi_ke = null
  }
}

export function huan_xing_shi_jue_zhen(): void {
  if (typeof window === 'undefined' || !shi_jue_hui_diao_ji.size) return
  if (shi_jue_bian_liang_raf_biao_shi === undefined) {
    shi_jue_bian_liang_raf_biao_shi = window.requestAnimationFrame(zhi_xing_shi_jue_zhen)
  }
}

export function zhu_ce_shi_jue_zhen(hui_diao: (zhen: Shi_jue_zhen_xin_xi) => boolean): () => void {
  shi_jue_hui_diao_ji.add(hui_diao)
  huan_xing_shi_jue_zhen()
  return () => {
    shi_jue_hui_diao_ji.delete(hui_diao)
    if (!shi_jue_hui_diao_ji.size && shi_jue_bian_liang_raf_biao_shi !== undefined) {
      window.cancelAnimationFrame(shi_jue_bian_liang_raf_biao_shi)
      shi_jue_bian_liang_raf_biao_shi = undefined
      shang_ci_zhen_shi_ke = null
    }
  }
}

const ding_yue_ji_he = new Set<(zhen: Shi_jue_zhen_xin_xi) => boolean>()
let xiu_mian_ding_shi_qi: number | undefined
let qu_xiao_tong_yi_ding_yue: (() => void) | undefined

function que_bao_yin_pin_diao_du() {
  if (qu_xiao_tong_yi_ding_yue || !ding_yue_ji_he.size) return
  qu_xiao_tong_yi_ding_yue = zhu_ce_shi_jue_zhen((zhen) => {
    let xu_yao_lian_xu = false
    for (const ding_yue of ding_yue_ji_he) {
      if (ding_yue(zhen)) xu_yao_lian_xu = true
    }
    if (!xu_yao_lian_xu && ding_yue_ji_he.size && typeof window !== 'undefined') {
      window.clearTimeout(xiu_mian_ding_shi_qi)
      xiu_mian_ding_shi_qi = window.setTimeout(() => {
        xiu_mian_ding_shi_qi = undefined
        if (ding_yue_ji_he.size) huan_xing_shi_jue_zhen()
      }, 250)
    }
    return xu_yao_lian_xu
  })
}

export function ding_yue_yin_pin_lv_dong(
  fen_xi_qi: DesktopAudioAnalyzer,
  zheng_zai_bo_fang: () => boolean,
  hui_diao: (zhen: Lv_dong_zhen) => void,
): () => void {
  let shang_yi: Lv_dong_zhen | undefined
  let ting_zhi_shi_ke: number | undefined
  const ding_yue = (zhen: Shi_jue_zhen_xin_xi) => {
    if (zheng_zai_bo_fang()) {
      ting_zhi_shi_ke = undefined
      const cai_yang = fen_xi_qi.sampleForFrame(zhen.frameId, zhen.nowMs, cai_yang_pei_zhi, true)
      shang_yi = {
        ...cai_yang,
        spectrum: ping_hua_pin_pu_zhen(cai_yang.spectrum, shang_yi?.spectrum ?? new Float32Array(32)),
      }
      hui_diao(shang_yi)
      return true
    }
    if (!shang_yi) return false
    ting_zhi_shi_ke ??= zhen.nowMs
    const sheng_yu = Math.max(0, 1 - (zhen.nowMs - ting_zhi_shi_ke) / 400) ** 2
    hui_diao({
      spectrum: shang_yi.spectrum.map((zhi) => zhi * sheng_yu),
      bass: shang_yi.bass * sheng_yu,
      mid: shang_yi.mid * sheng_yu,
      treble: shang_yi.treble * sheng_yu,
      beatImpulse: shang_yi.beatImpulse * sheng_yu,
      active: false,
    })
    if (!sheng_yu) shang_yi = undefined
    return sheng_yu > 0
  }
  ding_yue_ji_he.add(ding_yue)
  que_bao_yin_pin_diao_du()
  window.clearTimeout(xiu_mian_ding_shi_qi)
  xiu_mian_ding_shi_qi = undefined
  huan_xing_shi_jue_zhen()
  return () => {
    ding_yue_ji_he.delete(ding_yue)
    if (ding_yue_ji_he.size) return
    qu_xiao_tong_yi_ding_yue?.()
    qu_xiao_tong_yi_ding_yue = undefined
    window.clearTimeout(xiu_mian_ding_shi_qi)
    xiu_mian_ding_shi_qi = undefined
  }
}
