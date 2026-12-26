import { useEffect, useRef } from 'react'
import type { DesktopAudioAnalyzer } from '../immersive/audioAnalyzer'
import { ding_yue_yin_pin_lv_dong } from '../motion/yin_pin_lv_dong'

interface MiniSpectrumCanvasProps {
  analyzer?: DesktopAudioAnalyzer
  playing: boolean
  enabled?: boolean
  paused?: boolean
}

export function MiniSpectrumCanvas({
  analyzer: fen_xi_qi, playing: bo_fang_zhong, enabled: qi_yong = true, paused: zan_ting = false,
}: MiniSpectrumCanvasProps) {
  const hua_bu = useRef<HTMLCanvasElement>(null)
  const bo_fang_zhuang_tai = useRef(bo_fang_zhong)
  useEffect(() => { bo_fang_zhuang_tai.current = bo_fang_zhong }, [bo_fang_zhong])

  useEffect(() => {
    const jie_dian = hua_bu.current
    const hua_bi = jie_dian?.getContext('2d')
    if (!jie_dian || !hua_bi || !fen_xi_qi || !qi_yong || zan_ting) {
      if (jie_dian && hua_bi && zan_ting) hua_bi.clearRect(0, 0, jie_dian.width, jie_dian.height)
      return
    }
    const gen_jie_dian = document.documentElement
    const xi_tong_pian_hao = window.matchMedia('(prefers-reduced-motion: reduce)')
    let qu_xiao: (() => void) | undefined
    const hui_zhi = (pin_pu?: Float32Array, chong_liang = 0) => {
      const kuan_du = jie_dian.width
      const gao_du = jie_dian.height
      const jian_ge = kuan_du / 32
      hua_bi.clearRect(0, 0, kuan_du, gao_du)
      hua_bi.fillRect(0, gao_du - devicePixelRatio, kuan_du, devicePixelRatio)
      if (!pin_pu) return
      for (let suo_yin = 0; suo_yin < 32; suo_yin++) {
        const pin_duan = Math.abs(suo_yin - 15.5) * 2 - 1
        const fu_du = (pin_pu[pin_duan] + pin_pu[pin_duan + 1]) / 2
        const gao = gao_du * Math.min(1, fu_du * (1 + chong_liang * 0.3))
        hua_bi.beginPath()
        hua_bi.roundRect((suo_yin + 0.08) * jian_ge, gao_du - gao, jian_ge * 0.84, gao * 2, 4)
        hua_bi.fill()
      }
    }
    const geng_xin = () => {
      const yang_shi = getComputedStyle(jie_dian)
      jie_dian.width = Math.round(jie_dian.clientWidth * devicePixelRatio)
      jie_dian.height = Math.round(jie_dian.clientHeight * devicePixelRatio)
      const jian_bian = hua_bi.createLinearGradient(0, 0, jie_dian.width, 0)
      const guang_yun = 'rgba(' + yang_shi.getPropertyValue('--aura-rgb') + ', .25)'
      jian_bian.addColorStop(0, guang_yun)
      jian_bian.addColorStop(0.5, yang_shi.getPropertyValue('--accent').trim())
      jian_bian.addColorStop(1, guang_yun)
      hua_bi.fillStyle = jian_bian
      hui_zhi()
      if (xi_tong_pian_hao.matches || gen_jie_dian.dataset.motion === 'minimal') {
        qu_xiao?.()
        qu_xiao = undefined
      } else {
        qu_xiao ??= ding_yue_yin_pin_lv_dong(fen_xi_qi, () => bo_fang_zhuang_tai.current,
          (zhen) => hui_zhi(zhen.spectrum, zhen.beatImpulse))
      }
    }
    const chi_cun_guan_cha = new ResizeObserver(geng_xin)
    const zhu_ti_guan_cha = new MutationObserver(geng_xin)
    chi_cun_guan_cha.observe(jie_dian)
    zhu_ti_guan_cha.observe(gen_jie_dian, { attributeFilter: ['data-theme', 'data-motion', 'style'] })
    xi_tong_pian_hao.addEventListener('change', geng_xin)
    geng_xin()
    return () => {
      qu_xiao?.()
      chi_cun_guan_cha.disconnect()
      zhu_ti_guan_cha.disconnect()
      xi_tong_pian_hao.removeEventListener('change', geng_xin)
    }
  }, [fen_xi_qi, qi_yong, zan_ting])

  return qi_yong && fen_xi_qi
    ? <canvas className="mini-spectrum" data-playing={bo_fang_zhong} ref={hua_bu} aria-hidden="true" />
    : null
}

export default MiniSpectrumCanvas
