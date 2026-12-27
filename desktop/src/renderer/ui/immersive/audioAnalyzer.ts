import type { ReactiveVisualsConfig } from '../../../shared/ipcTypes'

export interface AudioMotionFrame {
  spectrum: Float32Array
  bass: number
  mid: number
  treble: number
  beat: number
  beatImpulse: number
  active: boolean
}

const pin_duan_shu_liang = 32
const zui_di_pin_lv = 30
const zui_gao_pin_lv = 16_000
const jing_yin_yu_zhi = 0.008
const zui_xiao_gu_dian_jian_ge_hao_miao = 120
const zi_dong_gu_dian_hou_xuan: ReadonlyArray<readonly [number, number]> = [
  [38, 95],
  [65, 135],
  [95, 175],
]

const jing_yin_pin_pu_huan_cun = new Float32Array(pin_duan_shu_liang)
const zhi_du_jing_yin_zhen: AudioMotionFrame = Object.freeze({
  spectrum: jing_yin_pin_pu_huan_cun,
  bass: 0,
  mid: 0,
  treble: 0,
  beat: 0,
  beatImpulse: 0,
  active: false,
})

const xian_zhi_ling_dao_yi = (shu_zhi: number) =>
  Math.max(0, Math.min(1, Number.isFinite(shu_zhi) ? shu_zhi : 0))

export class DesktopAudioAnalyzer {
  private yin_pin_shang_xia_wen: AudioContext | null = null
  private fen_xi_jie_dian: AnalyserNode | null = null
  private pin_lv_shu_ju = new Uint8Array(0)
  private shang_yi_pin_lv_shu_ju = new Uint8Array(0)
  private shuang_huan_chong_pin_pu: readonly [Float32Array, Float32Array] = [
    new Float32Array(pin_duan_shu_liang),
    new Float32Array(pin_duan_shu_liang),
  ]
  private dang_qian_cao_wei = 0
  private readonly yin_yuan_ying_she = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>()
  private yi_lian_jie_shu_chu = false
  private di_pin_jun_zhi = 0
  private hou_xuan_jun_zhi = new Float32Array(zi_dong_gu_dian_hou_xuan.length)
  private jie_pai_chong_liang = 0
  private shang_ci_gu_dian_shi_jian = -Infinity
  private shang_ci_cai_yang_shi_jian = 0
  private shang_ci_zhen_hao = -1
  private shang_ci_bo_fang_tai = false
  private shang_ci_zhen_kuai_zhao: AudioMotionFrame = zhi_du_jing_yin_zhen

  private que_bao_yin_pin_tu() {
    if (this.yin_pin_shang_xia_wen && this.fen_xi_jie_dian) return
    const Yin_pin_shang_xia_wen_gou_zao_qi =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Yin_pin_shang_xia_wen_gou_zao_qi) return
    this.yin_pin_shang_xia_wen = new Yin_pin_shang_xia_wen_gou_zao_qi()
    this.fen_xi_jie_dian = this.yin_pin_shang_xia_wen.createAnalyser()
    this.fen_xi_jie_dian.fftSize = 2048
    this.fen_xi_jie_dian.smoothingTimeConstant = 0.72
    const bin_shu_liang = this.fen_xi_jie_dian.frequencyBinCount
    this.pin_lv_shu_ju = new Uint8Array(bin_shu_liang)
    this.shang_yi_pin_lv_shu_ju = new Uint8Array(bin_shu_liang)
  }

  attachAudioElement(yin_pin_yuan_su: HTMLAudioElement) {
    if (!yin_pin_yuan_su) return
    this.que_bao_yin_pin_tu()
    if (!this.fen_xi_jie_dian || !this.yin_pin_shang_xia_wen || this.yin_yuan_ying_she.has(yin_pin_yuan_su)) return
    try {
      const mei_ti_yuan_jie_dian = this.yin_pin_shang_xia_wen.createMediaElementSource(yin_pin_yuan_su)
      mei_ti_yuan_jie_dian.connect(this.fen_xi_jie_dian)
      if (!this.yi_lian_jie_shu_chu) {
        this.fen_xi_jie_dian.connect(this.yin_pin_shang_xia_wen.destination)
        this.yi_lian_jie_shu_chu = true
      }
      this.yin_yuan_ying_she.set(yin_pin_yuan_su, mei_ti_yuan_jie_dian)
    } catch {
      // 浏览器拒绝重复挂接时保持原音频播放链路不变。
    }
  }

  async resume() {
    this.que_bao_yin_pin_tu()
    if (this.yin_pin_shang_xia_wen?.state === 'suspended') await this.yin_pin_shang_xia_wen.resume()
  }

  resetHistory() {
    this.shuang_huan_chong_pin_pu[0].fill(0)
    this.shuang_huan_chong_pin_pu[1].fill(0)
    this.shang_yi_pin_lv_shu_ju.fill(0)
    this.di_pin_jun_zhi = 0
    this.hou_xuan_jun_zhi.fill(0)
    this.jie_pai_chong_liang = 0
    this.shang_ci_gu_dian_shi_jian = -Infinity
    this.shang_ci_cai_yang_shi_jian = 0
    this.shang_ci_zhen_hao = -1
    this.shang_ci_bo_fang_tai = false
    this.shang_ci_zhen_kuai_zhao = zhi_du_jing_yin_zhen
  }

  private fan_hui_jing_yin_zhen(zhen_hao: number, shi_ke_hao_miao: number): AudioMotionFrame {
    this.jie_pai_chong_liang = 0
    this.shang_ci_zhen_hao = zhen_hao
    this.shang_ci_cai_yang_shi_jian = shi_ke_hao_miao
    this.shang_ci_bo_fang_tai = false
    this.shang_ci_zhen_kuai_zhao = zhi_du_jing_yin_zhen
    return zhi_du_jing_yin_zhen
  }

  private ji_suan_qu_jian_neng_liang_yu_tong_liang(
    di_pin_hz: number,
    gao_pin_hz: number,
    dan_wei_pin_lv: number,
  ): { energy: number; flux: number } {
    const zui_da_suo_yin = this.pin_lv_shu_ju.length - 1
    if (zui_da_suo_yin < 0 || dan_wei_pin_lv <= 0) return { energy: 0, flux: 0 }
    const qi_shi_bin = Math.max(1, Math.floor(di_pin_hz / dan_wei_pin_lv))
    const jie_shu_bin = Math.min(zui_da_suo_yin, Math.max(qi_shi_bin, Math.ceil(gao_pin_hz / dan_wei_pin_lv)))
    let neng_liang_he = 0
    let zheng_tong_liang_he = 0
    let ji_shu = 0
    for (let bin_suo_yin = qi_shi_bin; bin_suo_yin <= jie_shu_bin; bin_suo_yin += 1) {
      const dang_qian_zhi = this.pin_lv_shu_ju[bin_suo_yin] / 255
      const shang_yi_zhi = this.shang_yi_pin_lv_shu_ju[bin_suo_yin] / 255
      neng_liang_he += dang_qian_zhi
      if (dang_qian_zhi > shang_yi_zhi) zheng_tong_liang_he += dang_qian_zhi - shang_yi_zhi
      ji_shu += 1
    }
    if (!ji_shu) return { energy: 0, flux: 0 }
    return {
      energy: xian_zhi_ling_dao_yi(neng_liang_he / ji_shu),
      flux: xian_zhi_ling_dao_yi(zheng_tong_liang_he / ji_shu),
    }
  }

  sampleForFrame(
    zhen_hao: number,
    shi_ke_hao_miao: number,
    shi_jue_pei_zhi: ReactiveVisualsConfig,
    zheng_zai_bo_fang: boolean,
  ): AudioMotionFrame {
    if (
      zhen_hao >= 0 &&
      zhen_hao === this.shang_ci_zhen_hao &&
      zheng_zai_bo_fang === this.shang_ci_bo_fang_tai
    ) {
      return this.shang_ci_zhen_kuai_zhao
    }
    if (
      zhen_hao < 0 &&
      this.shang_ci_cai_yang_shi_jian > 0 &&
      Math.abs(shi_ke_hao_miao - this.shang_ci_cai_yang_shi_jian) < 2 &&
      zheng_zai_bo_fang === this.shang_ci_bo_fang_tai
    ) {
      return this.shang_ci_zhen_kuai_zhao
    }

    this.que_bao_yin_pin_tu()
    const fen_xi_jie_dian = this.fen_xi_jie_dian
    const yin_pin_shang_xia_wen = this.yin_pin_shang_xia_wen
    if (!zheng_zai_bo_fang || !fen_xi_jie_dian || !yin_pin_shang_xia_wen || yin_pin_shang_xia_wen.state !== 'running') {
      return this.fan_hui_jing_yin_zhen(zhen_hao, shi_ke_hao_miao)
    }

    if (this.shang_yi_pin_lv_shu_ju.length !== this.pin_lv_shu_ju.length) {
      this.shang_yi_pin_lv_shu_ju = new Uint8Array(this.pin_lv_shu_ju.length)
    }
    this.shang_yi_pin_lv_shu_ju.set(this.pin_lv_shu_ju)
    fen_xi_jie_dian.getByteFrequencyData(this.pin_lv_shu_ju)

    const cai_yang_lv = yin_pin_shang_xia_wen.sampleRate
    const dan_wei_pin_lv = cai_yang_lv / fen_xi_jie_dian.fftSize
    const dui_shu_kua_du = Math.log(zui_gao_pin_lv / zui_di_pin_lv)

    // 双缓冲交替写入，确保上一帧已分发出去的 Float32Array 绝不被原地覆写或清零。
    this.dang_qian_cao_wei = 1 - this.dang_qian_cao_wei
    const xie_ru_pin_pu = this.shuang_huan_chong_pin_pu[this.dang_qian_cao_wei]

    let zong_neng_liang = 0
    let di_pin_neng_liang = 0
    let zhong_pin_neng_liang = 0
    let gao_pin_neng_liang = 0
    for (let pin_duan_suo_yin = 0; pin_duan_suo_yin < pin_duan_shu_liang; pin_duan_suo_yin += 1) {
      const xia_xian_pin_lv = zui_di_pin_lv * Math.exp((dui_shu_kua_du * pin_duan_suo_yin) / pin_duan_shu_liang)
      const shang_xian_pin_lv = zui_di_pin_lv * Math.exp((dui_shu_kua_du * (pin_duan_suo_yin + 1)) / pin_duan_shu_liang)
      const qi_shi_suo_yin = Math.max(0, Math.floor(xia_xian_pin_lv / dan_wei_pin_lv))
      const jie_shu_suo_yin = Math.min(
        this.pin_lv_shu_ju.length - 1,
        Math.max(qi_shi_suo_yin, Math.ceil(shang_xian_pin_lv / dan_wei_pin_lv)),
      )
      let lei_ji_zhi = 0
      let cai_yang_dian_shu = 0
      for (let shu_ju_suo_yin = qi_shi_suo_yin; shu_ju_suo_yin <= jie_shu_suo_yin; shu_ju_suo_yin += 1) {
        lei_ji_zhi += this.pin_lv_shu_ju[shu_ju_suo_yin] / 255
        cai_yang_dian_shu += 1
      }
      const pin_duan_zhi = xian_zhi_ling_dao_yi(cai_yang_dian_shu ? lei_ji_zhi / cai_yang_dian_shu : 0)
      xie_ru_pin_pu[pin_duan_suo_yin] = pin_duan_zhi
      zong_neng_liang += pin_duan_zhi
      if (pin_duan_suo_yin < 11) di_pin_neng_liang += pin_duan_zhi
      else if (pin_duan_suo_yin < 25) zhong_pin_neng_liang += pin_duan_zhi
      else gao_pin_neng_liang += pin_duan_zhi
    }

    di_pin_neng_liang = xian_zhi_ling_dao_yi(di_pin_neng_liang / 11)
    zhong_pin_neng_liang = xian_zhi_ling_dao_yi(zhong_pin_neng_liang / 14)
    gao_pin_neng_liang = xian_zhi_ling_dao_yi(gao_pin_neng_liang / 7)
    const shi_fou_huo_yue = zong_neng_liang / pin_duan_shu_liang > jing_yin_yu_zhi
    if (!shi_fou_huo_yue) return this.fan_hui_jing_yin_zhen(zhen_hao, shi_ke_hao_miao)

    const jian_ge_miao_shu =
      this.shang_ci_cai_yang_shi_jian > 0
        ? Math.min(0.2, Math.max(0.001, (shi_ke_hao_miao - this.shang_ci_cai_yang_shi_jian) / 1000))
        : 1 / 60
    const jun_zhi_ping_hua = 1 - Math.pow(0.001, jian_ge_miao_shu / 0.35)

    // 直接基于原始 FFT bin 与正向频谱通量做底鼓瞬态检测。
    let gu_dian_qiang_du = 0
    let shang_sheng_fu_du = 0
    if (shi_jue_pei_zhi.kickAuto) {
      let zui_jia_dui_bi = -1
      for (let hou_xuan_suo_yin = 0; hou_xuan_suo_yin < zi_dong_gu_dian_hou_xuan.length; hou_xuan_suo_yin += 1) {
        const [di_hz, gao_hz] = zi_dong_gu_dian_hou_xuan[hou_xuan_suo_yin]
        const { energy: bian_liang_energy_2, flux: bian_liang_flux_2 } = this.ji_suan_qu_jian_neng_liang_yu_tong_liang(di_hz, gao_hz, dan_wei_pin_lv)
        const jiu_jun_zhi = this.hou_xuan_jun_zhi[hou_xuan_suo_yin]
        const dui_bi_zhi = Math.max(0, bian_liang_energy_2 - jiu_jun_zhi) * 0.65 + bian_liang_flux_2 * 0.85
        this.hou_xuan_jun_zhi[hou_xuan_suo_yin] = jiu_jun_zhi + (bian_liang_energy_2 - jiu_jun_zhi) * jun_zhi_ping_hua
        if (dui_bi_zhi > zui_jia_dui_bi) {
          zui_jia_dui_bi = dui_bi_zhi
          gu_dian_qiang_du = bian_liang_energy_2
          shang_sheng_fu_du = dui_bi_zhi
        }
      }
      this.di_pin_jun_zhi += (gu_dian_qiang_du - this.di_pin_jun_zhi) * jun_zhi_ping_hua
    } else {
      const gu_dian_di_pin = Math.max(20, shi_jue_pei_zhi.kickLowHz)
      const gu_dian_gao_pin = Math.max(gu_dian_di_pin + 1, shi_jue_pei_zhi.kickHighHz)
      const { energy: bian_liang_energy, flux: bian_liang_flux } = this.ji_suan_qu_jian_neng_liang_yu_tong_liang(gu_dian_di_pin, gu_dian_gao_pin, dan_wei_pin_lv)
      gu_dian_qiang_du = bian_liang_energy
      shang_sheng_fu_du = Math.max(0, bian_liang_energy - this.di_pin_jun_zhi) * 0.7 + bian_liang_flux * 0.75
      this.di_pin_jun_zhi += (bian_liang_energy - this.di_pin_jun_zhi) * jun_zhi_ping_hua
    }

    const ling_min_du = Math.max(0.25, shi_jue_pei_zhi.kickSensitivity)
    const chu_fa_yu_zhi = (shi_jue_pei_zhi.kickAuto ? 0.052 : 0.088) / ling_min_du
    const yun_xu_chu_fa_gu_dian = shi_ke_hao_miao - this.shang_ci_gu_dian_shi_jian >= zui_xiao_gu_dian_jian_ge_hao_miao
    if (gu_dian_qiang_du > 0.05 && shang_sheng_fu_du > chu_fa_yu_zhi && yun_xu_chu_fa_gu_dian) {
      this.shang_ci_gu_dian_shi_jian = shi_ke_hao_miao
      this.jie_pai_chong_liang = xian_zhi_ling_dao_yi(shang_sheng_fu_du * (3.2 + ling_min_du * 1.4))
    } else {
      this.jie_pai_chong_liang *= Math.pow(0.001, jian_ge_miao_shu / 0.18)
    }

    const jie_guo_zhen: AudioMotionFrame = {
      spectrum: xie_ru_pin_pu,
      bass: di_pin_neng_liang,
      mid: zhong_pin_neng_liang,
      treble: gao_pin_neng_liang,
      beat: xian_zhi_ling_dao_yi(gu_dian_qiang_du),
      beatImpulse: xian_zhi_ling_dao_yi(this.jie_pai_chong_liang),
      active: true,
    }
    this.shang_ci_zhen_hao = zhen_hao
    this.shang_ci_cai_yang_shi_jian = shi_ke_hao_miao
    this.shang_ci_bo_fang_tai = true
    this.shang_ci_zhen_kuai_zhao = jie_guo_zhen
    return jie_guo_zhen
  }

  sample(shi_jue_pei_zhi: ReactiveVisualsConfig, zheng_zai_bo_fang: boolean): AudioMotionFrame {
    const dang_qian_shi_ke = typeof performance !== 'undefined' ? performance.now() : Date.now()
    return this.sampleForFrame(-1, dang_qian_shi_ke, shi_jue_pei_zhi, zheng_zai_bo_fang)
  }
}

export const desktopAudioAnalyzer = new DesktopAudioAnalyzer()
