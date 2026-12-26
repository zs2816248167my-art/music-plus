import type { ReactiveVisualsConfig } from '../../../shared/ipcTypes'
import type { AudioMotionFrame, DesktopAudioAnalyzer } from '../immersive/audioAnalyzer'

type Lv_dong_zhen = Omit<AudioMotionFrame, 'beat'>

const cai_yang_pei_zhi: ReactiveVisualsConfig = {
  intensity: 0.85, depth: 0.2, coverResolution: 512, cinema: 0.5, cinemaEnabled: true,
  particleGlow: false, outlineHighlight: false, starRiver: true, particleSize: 1, speed: 1,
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

const ding_yue_ji_he = new Set<(shi_ke: number) => boolean>()
const cai_yang_huan_cun = new Map<DesktopAudioAnalyzer, AudioMotionFrame>()
let zhen_hao: number | undefined
let ding_shi_qi: number | undefined

function huan_xing() {
  window.clearTimeout(ding_shi_qi)
  if (zhen_hao === undefined && ding_yue_ji_he.size) zhen_hao = requestAnimationFrame(diao_du)
}

function diao_du(shi_ke: number) {
  let xu_yao_lian_xu = false
  for (const ding_yue of ding_yue_ji_he) {
    if (ding_yue(shi_ke)) xu_yao_lian_xu = true
  }
  cai_yang_huan_cun.clear()
  zhen_hao = undefined
  if (!ding_yue_ji_he.size) return
  if (xu_yao_lian_xu) huan_xing()
  else ding_shi_qi = window.setTimeout(huan_xing, 250)
}

export function ding_yue_yin_pin_lv_dong(
  fen_xi_qi: DesktopAudioAnalyzer,
  zheng_zai_bo_fang: () => boolean,
  hui_diao: (zhen: Lv_dong_zhen) => void,
): () => void {
  let shang_yi: Lv_dong_zhen | undefined
  let ting_zhi_shi_ke: number | undefined
  const ding_yue = (shi_ke: number) => {
    if (zheng_zai_bo_fang()) {
      ting_zhi_shi_ke = undefined
      const cai_yang = cai_yang_huan_cun.get(fen_xi_qi) ?? fen_xi_qi.sample(cai_yang_pei_zhi, true)
      cai_yang_huan_cun.set(fen_xi_qi, cai_yang)
      shang_yi = { ...cai_yang, spectrum: ping_hua_pin_pu_zhen(cai_yang.spectrum, shang_yi?.spectrum ?? new Float32Array(32)) }
      hui_diao(shang_yi)
      return true
    }
    if (!shang_yi) return false
    ting_zhi_shi_ke ??= shi_ke
    const sheng_yu = Math.max(0, 1 - (shi_ke - ting_zhi_shi_ke) / 400) ** 2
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
  huan_xing()
  return () => {
    ding_yue_ji_he.delete(ding_yue)
    if (ding_yue_ji_he.size) return
    if (zhen_hao !== undefined) cancelAnimationFrame(zhen_hao)
    zhen_hao = undefined
    window.clearTimeout(ding_shi_qi)
  }
}
