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

const xian_zhi_ling_dao_yi = (shu_zhi: number) =>
  Math.max(0, Math.min(1, Number.isFinite(shu_zhi) ? shu_zhi : 0))

export class DesktopAudioAnalyzer {
  private yin_pin_shang_xia_wen: AudioContext | null = null
  private fen_xi_jie_dian: AnalyserNode | null = null
  private pin_lv_shu_ju = new Uint8Array(0)
  private pin_pu_shu_zu = new Float32Array(pin_duan_shu_liang)
  private readonly yin_yuan_ying_she = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>()
  private yi_lian_jie_shu_chu = false
  private di_pin_jun_zhi = 0
  private jie_pai_chong_liang = 0
  private shang_ci_gu_dian_shi_jian = -Infinity
  private shang_ci_cai_yang_shi_jian = 0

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
    this.pin_lv_shu_ju = new Uint8Array(this.fen_xi_jie_dian.frequencyBinCount)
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
    this.pin_pu_shu_zu.fill(0)
    this.di_pin_jun_zhi = 0
    this.jie_pai_chong_liang = 0
    this.shang_ci_gu_dian_shi_jian = -Infinity
    this.shang_ci_cai_yang_shi_jian = 0
  }

  private jing_yin_zhen(): AudioMotionFrame {
    this.pin_pu_shu_zu.fill(0)
    this.jie_pai_chong_liang = 0
    return {
      spectrum: this.pin_pu_shu_zu,
      bass: 0,
      mid: 0,
      treble: 0,
      beat: 0,
      beatImpulse: 0,
      active: false,
    }
  }

  sample(shi_jue_pei_zhi: ReactiveVisualsConfig, zheng_zai_bo_fang: boolean): AudioMotionFrame {
    this.que_bao_yin_pin_tu()
    const fen_xi_jie_dian = this.fen_xi_jie_dian
    const yin_pin_shang_xia_wen = this.yin_pin_shang_xia_wen
    if (!zheng_zai_bo_fang || !fen_xi_jie_dian || !yin_pin_shang_xia_wen || yin_pin_shang_xia_wen.state !== 'running') {
      return this.jing_yin_zhen()
    }
    fen_xi_jie_dian.getByteFrequencyData(this.pin_lv_shu_ju)
    const cai_yang_lv = yin_pin_shang_xia_wen.sampleRate
    const dan_wei_pin_lv = cai_yang_lv / fen_xi_jie_dian.fftSize
    const dui_shu_kua_du = Math.log(zui_gao_pin_lv / zui_di_pin_lv)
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
      this.pin_pu_shu_zu[pin_duan_suo_yin] = pin_duan_zhi
      zong_neng_liang += pin_duan_zhi
      if (pin_duan_suo_yin < 11) di_pin_neng_liang += pin_duan_zhi
      else if (pin_duan_suo_yin < 25) zhong_pin_neng_liang += pin_duan_zhi
      else gao_pin_neng_liang += pin_duan_zhi
    }
    di_pin_neng_liang = xian_zhi_ling_dao_yi(di_pin_neng_liang / 11)
    zhong_pin_neng_liang = xian_zhi_ling_dao_yi(zhong_pin_neng_liang / 14)
    gao_pin_neng_liang = xian_zhi_ling_dao_yi(gao_pin_neng_liang / 7)
    const shi_fou_huo_yue = zong_neng_liang / pin_duan_shu_liang > jing_yin_yu_zhi
    if (!shi_fou_huo_yue) return this.jing_yin_zhen()

    const dang_qian_shi_ke = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const jian_ge_miao_shu =
      this.shang_ci_cai_yang_shi_jian > 0
        ? Math.min(0.2, Math.max(0.001, (dang_qian_shi_ke - this.shang_ci_cai_yang_shi_jian) / 1000))
        : 1 / 60
    this.shang_ci_cai_yang_shi_jian = dang_qian_shi_ke
    const gu_dian_di_pin = Math.max(20, shi_jue_pei_zhi.kickLowHz)
    const gu_dian_gao_pin = Math.max(gu_dian_di_pin + 1, shi_jue_pei_zhi.kickHighHz)
    const shou_ge_pin_duan = Math.max(0, Math.floor((Math.log(gu_dian_di_pin / zui_di_pin_lv) / dui_shu_kua_du) * pin_duan_shu_liang))
    const mo_wei_pin_duan = Math.min(
      pin_duan_shu_liang - 1,
      Math.ceil((Math.log(gu_dian_gao_pin / zui_di_pin_lv) / dui_shu_kua_du) * pin_duan_shu_liang),
    )
    let gu_dian_qiang_du = 0
    let gu_dian_pin_duan_shu = 0
    for (let pin_duan_suo_yin = shou_ge_pin_duan; pin_duan_suo_yin <= mo_wei_pin_duan; pin_duan_suo_yin += 1) {
      gu_dian_qiang_du += this.pin_pu_shu_zu[pin_duan_suo_yin]
      gu_dian_pin_duan_shu += 1
    }
    gu_dian_qiang_du = gu_dian_pin_duan_shu ? gu_dian_qiang_du / gu_dian_pin_duan_shu : di_pin_neng_liang
    const shang_sheng_fu_du = Math.max(0, gu_dian_qiang_du - this.di_pin_jun_zhi)
    this.di_pin_jun_zhi += (gu_dian_qiang_du - this.di_pin_jun_zhi) * (1 - Math.pow(0.001, jian_ge_miao_shu / 0.35))
    const chu_fa_yu_zhi = shi_jue_pei_zhi.kickAuto
      ? 0.055 / Math.max(0.25, shi_jue_pei_zhi.kickSensitivity)
      : 0.11 / Math.max(0.25, shi_jue_pei_zhi.kickSensitivity)
    const yun_xu_chu_fa_gu_dian = dang_qian_shi_ke - this.shang_ci_gu_dian_shi_jian >= zui_xiao_gu_dian_jian_ge_hao_miao
    if (gu_dian_qiang_du > 0.05 && shang_sheng_fu_du > chu_fa_yu_zhi && yun_xu_chu_fa_gu_dian) {
      this.shang_ci_gu_dian_shi_jian = dang_qian_shi_ke
      this.jie_pai_chong_liang = xian_zhi_ling_dao_yi(shang_sheng_fu_du * (3.4 + shi_jue_pei_zhi.kickSensitivity * 1.4))
    } else {
      this.jie_pai_chong_liang *= Math.pow(0.001, jian_ge_miao_shu / 0.18)
    }
    return {
      spectrum: this.pin_pu_shu_zu,
      bass: di_pin_neng_liang,
      mid: zhong_pin_neng_liang,
      treble: gao_pin_neng_liang,
      beat: xian_zhi_ling_dao_yi(gu_dian_qiang_du),
      beatImpulse: xian_zhi_ling_dao_yi(this.jie_pai_chong_liang),
      active: true,
    }
  }
}

export const desktopAudioAnalyzer = new DesktopAudioAnalyzer()
