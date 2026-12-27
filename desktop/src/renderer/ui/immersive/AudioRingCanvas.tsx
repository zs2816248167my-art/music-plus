import { useEffect, useRef } from 'react'
import type { ImmersiveConfig } from '../../../shared/ipcTypes'
import type { DesktopAudioAnalyzer } from './audioAnalyzer'
import { huan_xing_shi_jue_zhen, zhu_ce_shi_jue_zhen, type Shi_jue_zhen_xin_xi } from '../motion/yin_pin_lv_dong'

export interface AudioRingCanvasProps {
  analyzer: DesktopAudioAnalyzer
  playing: boolean
  immersive: ImmersiveConfig
  dominantHue: string
  enabled?: boolean
}

const pin_duan_shu = 32
const guang_huan_wen_li_chi_cun = 256
const guang_zhu_fang_xiang = Array.from({ length: pin_duan_shu * 2 }, (nei_bu_kong_zhi, suo_yin) => {
  const hu_du = ((suo_yin + 0.5) * Math.PI) / pin_duan_shu
  return {
    heng: Math.sin(hu_du),
    zong: -Math.cos(hu_du),
    pin_duan: Math.min(suo_yin, pin_duan_shu * 2 - 1 - suo_yin),
  }
})

const jie_xi_se_zhi_rgb = (yan_se: string): [number, number, number] => {
  const qu_jing = yan_se.replace('#', '').trim()
  const wan_zheng = qu_jing.length === 3 ? qu_jing.split('').map((zi) => zi + zi).join('') : qu_jing
  const shu_zhi = Number.parseInt(wan_zheng, 16)
  if (!Number.isFinite(shu_zhi)) return [168, 246, 255]
  return [(shu_zhi >> 16) & 255, (shu_zhi >> 8) & 255, shu_zhi & 255]
}

const sheng_cheng_yu_hong_bei_guang_huan = (zhu_se: string): HTMLCanvasElement => {
  const li_ping_hua_bu = document.createElement('canvas')
  li_ping_hua_bu.width = guang_huan_wen_li_chi_cun
  li_ping_hua_bu.height = guang_huan_wen_li_chi_cun
  const hui_bi = li_ping_hua_bu.getContext('2d')
  if (!hui_bi) return li_ping_hua_bu
  const [jie_guo, zu, yi] = jie_xi_se_zhi_rgb(zhu_se)
  const zhong_xin = guang_huan_wen_li_chi_cun * 0.5
  const huan_ban_jing = guang_huan_wen_li_chi_cun * 0.405
  const jian_bian = hui_bi.createRadialGradient(
    zhong_xin,
    zhong_xin,
    huan_ban_jing * 0.84,
    zhong_xin,
    zhong_xin,
    huan_ban_jing * 1.18,
  )
  jian_bian.addColorStop(0, `rgba(${jie_guo},${zu},${yi},0)`)
  jian_bian.addColorStop(0.45, `rgba(${jie_guo},${zu},${yi},0.34)`)
  jian_bian.addColorStop(0.55, `rgba(${jie_guo},${zu},${yi},0.52)`)
  jian_bian.addColorStop(0.72, `rgba(${jie_guo},${zu},${yi},0.16)`)
  jian_bian.addColorStop(1, `rgba(${jie_guo},${zu},${yi},0)`)
  hui_bi.fillStyle = jian_bian
  hui_bi.fillRect(0, 0, guang_huan_wen_li_chi_cun, guang_huan_wen_li_chi_cun)
  return li_ping_hua_bu
}

export default function AudioRingCanvas(shu_xing: AudioRingCanvasProps) {
  const hua_bu_yin_yong = useRef<HTMLCanvasElement>(null)
  const shu_xing_yin_yong = useRef(shu_xing)
  shu_xing_yin_yong.current = shu_xing
  const yin_pin_fen_xi_qi = shu_xing.analyzer

  useEffect(() => {
    huan_xing_shi_jue_zhen()
  }, [shu_xing.playing, shu_xing.dominantHue, shu_xing.enabled, shu_xing.immersive.visualEffectsEnabled])

  useEffect(() => {
    const hua_bu = hua_bu_yin_yong.current
    const hua_bi = hua_bu?.getContext('2d')
    if (!hua_bu || !hua_bi) return

    const jian_shao_dong_hua = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pin_pu = new Float32Array(pin_duan_shu)
    let gu_dian = 0
    let shang_ci_zhu_se = ''
    let guang_huan_wen_li: HTMLCanvasElement | null = null
    let yi_jing_zhi = false
    let kuan_du = hua_bu.clientWidth
    let gao_du = hua_bu.clientHeight

    // 只观察布局尺寸，倾斜投影的外接矩形随角度变化，会导致画布被反复清空。
    const chi_cun_jian_ting_qi = new ResizeObserver(([tiao_mu]) => {
      kuan_du = tiao_mu.contentRect.width
      gao_du = tiao_mu.contentRect.height
      yi_jing_zhi = false
      huan_xing_shi_jue_zhen()
    })
    chi_cun_jian_ting_qi.observe(hua_bu)

    const jian_ting_ke_jian = () => {
      if (!document.hidden) huan_xing_shi_jue_zhen()
    }
    document.addEventListener('visibilitychange', jian_ting_ke_jian)
    jian_shao_dong_hua.addEventListener('change', jian_ting_ke_jian)

    const hui_zhi = (zhen: Shi_jue_zhen_xin_xi): boolean => {
      if (!kuan_du || !gao_du || document.hidden) return false
      const { playing: bo_fang_zhong, immersive: pei_zhi, dominantHue: zhu_se, enabled: qi_yong = true } = shu_xing_yin_yong.current
      const gen_jie_dian = document.documentElement
      const yun_xu_dong_hua =
        qi_yong &&
        pei_zhi.visualEffectsEnabled &&
        !jian_shao_dong_hua.matches &&
        gen_jie_dian.dataset.motion !== 'minimal' &&
        gen_jie_dian.getAttribute('data-3d') !== 'off'
      const xiang_su_bi = Math.min(window.devicePixelRatio || 1, 1.5)
      const kuan = Math.round(kuan_du * xiang_su_bi)
      const gao = Math.round(gao_du * xiang_su_bi)
      if (!kuan || !gao) return false

      const chi_cun_bian_hua = hua_bu.width !== kuan || hua_bu.height !== gao
      const yin_pin_zhen =
        bo_fang_zhong && yun_xu_dong_hua
          ? yin_pin_fen_xi_qi.sampleForFrame(zhen.frameId, zhen.nowMs, pei_zhi.reactiveVisuals, true)
          : null
      const jian_ge = Math.min(64, Math.max(1, zhen.deltaSec * 1000))
      const se_zhi = zhu_se || '#a8f6ff'
      if (yi_jing_zhi && !bo_fang_zhong && !yin_pin_zhen?.active && !chi_cun_bian_hua && se_zhi === shang_ci_zhu_se) {
        return false
      }

      if (hua_bu.width !== kuan) hua_bu.width = kuan
      if (hua_bu.height !== gao) hua_bu.height = gao
      if (se_zhi !== shang_ci_zhu_se || !guang_huan_wen_li) {
        shang_ci_zhu_se = se_zhi
        guang_huan_wen_li = sheng_cheng_yu_hong_bei_guang_huan(se_zhi)
      }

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

      // 预烘焙径向光环纹理替代昂贵的每帧 shadowBlur，保持柔和鼓点脉冲光晕。
      if (guang_huan_wen_li) {
        const guang_huan_chi_cun = bian_chang * (1 + gu_dian * 0.16)
        hua_bi.globalAlpha = 0.28 + gu_dian * 0.62
        hua_bi.drawImage(
          guang_huan_wen_li,
          -guang_huan_chi_cun * 0.5,
          -guang_huan_chi_cun * 0.5,
          guang_huan_chi_cun,
          guang_huan_chi_cun,
        )
      }

      hua_bi.strokeStyle = se_zhi
      hua_bi.lineCap = 'round'
      hua_bi.lineWidth = xiang_su_bi * (0.65 + gu_dian * 1.65)
      hua_bi.globalAlpha = 0.34 + gu_dian * 0.58
      hua_bi.beginPath()
      hua_bi.arc(0, 0, ban_jing + bian_chang * 0.084 * gu_dian, 0, Math.PI * 2)
      hua_bi.stroke()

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
      hua_bi.globalAlpha = 1

      return Boolean((bo_fang_zhong && yun_xu_dong_hua) || !yi_jing_zhi)
    }

    const qu_xiao_zhu_ce = zhu_ce_shi_jue_zhen(hui_zhi)
    return () => {
      qu_xiao_zhu_ce()
      chi_cun_jian_ting_qi.disconnect()
      document.removeEventListener('visibilitychange', jian_ting_ke_jian)
      jian_shao_dong_hua.removeEventListener('change', jian_ting_ke_jian)
    }
  }, [yin_pin_fen_xi_qi])

  return <canvas ref={hua_bu_yin_yong} className="vinyl-audio-ring" aria-hidden="true" style={{ pointerEvents: 'none' }} />
}
