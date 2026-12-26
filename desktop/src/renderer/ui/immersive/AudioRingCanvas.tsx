import { useEffect, useRef } from 'react'
import type { ImmersiveConfig } from '../../../shared/ipcTypes'
import type { DesktopAudioAnalyzer } from './audioAnalyzer'

export interface AudioRingCanvasProps {
  analyzer: DesktopAudioAnalyzer
  playing: boolean
  immersive: ImmersiveConfig
  dominantHue: string
  enabled?: boolean
}

const pin_duan_shu = 32
const guang_zhu_fang_xiang = Array.from({ length: pin_duan_shu * 2 }, (kong_zhi, suo_yin) => {
  const hu_du = ((suo_yin + 0.5) * Math.PI) / pin_duan_shu
  return {
    heng: Math.sin(hu_du),
    zong: -Math.cos(hu_du),
    pin_duan: Math.min(suo_yin, pin_duan_shu * 2 - 1 - suo_yin),
  }
})

export default function AudioRingCanvas(shu_xing: AudioRingCanvasProps) {
  const hua_bu_yin_yong = useRef<HTMLCanvasElement>(null)
  const shu_xing_yin_yong = useRef(shu_xing)
  shu_xing_yin_yong.current = shu_xing
  const yin_pin_fen_xi_qi = shu_xing.analyzer

  useEffect(() => {
    const hua_bu = hua_bu_yin_yong.current
    const hua_bi = hua_bu?.getContext('2d')
    if (!hua_bu || !hua_bi) return

    const jian_shao_dong_hua = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pin_pu = new Float32Array(pin_duan_shu)
    let gu_dian = 0
    let shang_ci_shi_ke = 0
    let dong_hua_zhen = 0
    let shang_ci_zhu_se = ''
    let yi_jing_zhi = false
    let kuan_du = hua_bu.clientWidth
    let gao_du = hua_bu.clientHeight

    // 只观察布局尺寸，倾斜投影的外接矩形随角度变化，会导致画布被反复清空。
    const chi_cun_jian_ting_qi = new ResizeObserver(([tiao_mu]) => {
      kuan_du = tiao_mu.contentRect.width
      gao_du = tiao_mu.contentRect.height
    })
    chi_cun_jian_ting_qi.observe(hua_bu)

    const hui_zhi = (shi_ke: number) => {
      dong_hua_zhen = window.requestAnimationFrame(hui_zhi)
      if (!kuan_du || !gao_du || document.hidden) return
      const { playing: bo_fang_zhong, immersive: pei_zhi, dominantHue: zhu_se, enabled: qi_yong = true } = shu_xing_yin_yong.current
      const gen_jie_dian = document.documentElement
      const yun_xu_dong_hua = qi_yong && pei_zhi.visualEffectsEnabled && !jian_shao_dong_hua.matches &&
        gen_jie_dian.dataset.motion !== 'minimal' && gen_jie_dian.getAttribute('data-3d') !== 'off'
      const xiang_su_bi = Math.min(window.devicePixelRatio || 1, 2)
      const kuan = Math.round(kuan_du * xiang_su_bi)
      const gao = Math.round(gao_du * xiang_su_bi)
      if (!kuan || !gao) return
      const chi_cun_bian_hua = hua_bu.width !== kuan || hua_bu.height !== gao
      const yin_pin_zhen = bo_fang_zhong && yun_xu_dong_hua
        ? yin_pin_fen_xi_qi.sample(pei_zhi.reactiveVisuals, true)
        : null
      const jian_ge = Math.min(64, shi_ke - shang_ci_shi_ke)
      shang_ci_shi_ke = shi_ke
      if (yi_jing_zhi && !yin_pin_zhen?.active && !chi_cun_bian_hua && zhu_se === shang_ci_zhu_se) return

      // 同帧完成尺寸更新和绘制，静音时仅衰减上一次实测值。
      if (hua_bu.width !== kuan) hua_bu.width = kuan
      if (hua_bu.height !== gao) hua_bu.height = gao
      shang_ci_zhu_se = zhu_se
      const shuai_jian = yun_xu_dong_hua ? Math.exp(-jian_ge / 125) : 0
      const chong_liang = yin_pin_zhen?.active ? yin_pin_zhen.beatImpulse : 0
      gu_dian = Math.max(chong_liang, gu_dian * shuai_jian)
      if (gu_dian < 0.002) gu_dian = 0
      yi_jing_zhi = gu_dian === 0
      for (let suo_yin = 0; suo_yin < pin_duan_shu; suo_yin += 1) {
        const mu_biao = yin_pin_zhen?.active ? yin_pin_zhen.spectrum[suo_yin] || 0 : 0
        const qiang_du = Math.max(mu_biao, pin_pu[suo_yin] * shuai_jian)
        pin_pu[suo_yin] = qiang_du < 0.002 ? 0 : qiang_du
        if (pin_pu[suo_yin]) yi_jing_zhi = false
      }

      const bian_chang = Math.min(kuan, gao)
      const ban_jing = bian_chang * 0.405
      hua_bi.setTransform(1, 0, 0, 1, kuan / 2, gao / 2)
      hua_bi.clearRect(-kuan / 2, -gao / 2, kuan, gao)
      hua_bi.strokeStyle = zhu_se || '#a8f6ff'
      hua_bi.lineCap = 'round'
      hua_bi.lineWidth = xiang_su_bi * (0.65 + gu_dian * 1.8)
      hua_bi.globalAlpha = 0.34 + gu_dian * 0.6
      hua_bi.shadowColor = hua_bi.strokeStyle
      hua_bi.shadowBlur = gu_dian * 12 * xiang_su_bi
      hua_bi.beginPath()
      hua_bi.arc(0, 0, ban_jing + bian_chang * 0.084 * gu_dian, 0, Math.PI * 2)
      hua_bi.stroke()
      hua_bi.shadowBlur = 0

      for (const { heng, zong, pin_duan } of guang_zhu_fang_xiang) {
        const qiang_du = pin_pu[pin_duan]
        const wai_jing = ban_jing + xiang_su_bi + bian_chang * 0.079 * qiang_du
        hua_bi.globalAlpha = 0.47 + qiang_du * 0.53
        hua_bi.lineWidth = xiang_su_bi * (1 + qiang_du * 2.5)
        hua_bi.beginPath()
        hua_bi.moveTo(heng * ban_jing, zong * ban_jing)
        hua_bi.lineTo(heng * wai_jing, zong * wai_jing)
        hua_bi.stroke()
      }
    }

    dong_hua_zhen = window.requestAnimationFrame(hui_zhi)
    return () => {
      window.cancelAnimationFrame(dong_hua_zhen)
      chi_cun_jian_ting_qi.disconnect()
    }
  }, [yin_pin_fen_xi_qi])

  return <canvas ref={hua_bu_yin_yong} className="vinyl-audio-ring" aria-hidden="true" style={{ pointerEvents: 'none' }} />
}
