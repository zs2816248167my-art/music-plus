import { useEffect, useRef, useState } from 'react'
import type { Track } from '../../../shared/ipcTypes'

export interface VinylDiscProps {
  track: Track | null
  playing: boolean
  onToggleMode?: () => void
  proxyImage?: (url: string) => Promise<string>
}

export default function VinylDisc({
  track: dang_qian_qu_mu,
  playing: zheng_zai_bo_fang,
  onToggleMode: qie_huan_mo_shi,
  proxyImage: dai_li_tu_pian,
}: VinylDiscProps) {
  const [xuan_zhuan_jiao_du, she_zhi_xuan_zhuan_jiao_du] = useState(0)
  const [feng_mian_di_zhi, she_zhi_feng_mian_di_zhi] = useState(dang_qian_qu_mu?.img || '')
  const jiao_du_yin_yong = useRef(0)
  const dong_hua_zhen_yin_yong = useRef<number | undefined>()
  const shang_ci_shi_ke_yin_yong = useRef<number | null>(null)

  useEffect(() => {
    let reng_ran_you_xiao = true
    const yuan_shi_di_zhi = dang_qian_qu_mu?.img || ''
    she_zhi_feng_mian_di_zhi(yuan_shi_di_zhi)
    if (!yuan_shi_di_zhi || !dai_li_tu_pian) return () => { reng_ran_you_xiao = false }
    void dai_li_tu_pian(yuan_shi_di_zhi)
      .then((dai_li_jie_guo) => {
        if (reng_ran_you_xiao && dai_li_jie_guo) she_zhi_feng_mian_di_zhi(dai_li_jie_guo)
      })
      .catch(() => undefined)
    return () => { reng_ran_you_xiao = false }
  }, [dai_li_tu_pian, dang_qian_qu_mu?.img])

  useEffect(() => {
    if (dong_hua_zhen_yin_yong.current) window.cancelAnimationFrame(dong_hua_zhen_yin_yong.current)
    shang_ci_shi_ke_yin_yong.current = null
    if (!zheng_zai_bo_fang) return undefined
    const zhen_geng_xin = (dang_qian_shi_ke: number) => {
      if (shang_ci_shi_ke_yin_yong.current == null) shang_ci_shi_ke_yin_yong.current = dang_qian_shi_ke
      const shi_jian_cha = Math.min(80, dang_qian_shi_ke - shang_ci_shi_ke_yin_yong.current)
      shang_ci_shi_ke_yin_yong.current = dang_qian_shi_ke
      jiao_du_yin_yong.current = (jiao_du_yin_yong.current + shi_jian_cha * 0.018) % 360
      she_zhi_xuan_zhuan_jiao_du(jiao_du_yin_yong.current)
      dong_hua_zhen_yin_yong.current = window.requestAnimationFrame(zhen_geng_xin)
    }
    dong_hua_zhen_yin_yong.current = window.requestAnimationFrame(zhen_geng_xin)
    return () => {
      if (dong_hua_zhen_yin_yong.current) window.cancelAnimationFrame(dong_hua_zhen_yin_yong.current)
      dong_hua_zhen_yin_yong.current = undefined
    }
  }, [zheng_zai_bo_fang])

  return (
    <div
      className="vinyl-stage"
      onClick={qie_huan_mo_shi}
      role={qie_huan_mo_shi ? 'button' : undefined}
      tabIndex={qie_huan_mo_shi ? 0 : undefined}
      aria-label={qie_huan_mo_shi ? '切换唱片与歌词模式' : undefined}
    >
      <div className="vinyl-halo" />
      <div className="vinyl-disc" style={{ transform: `rotate(${xuan_zhuan_jiao_du}deg)` }}>
        <div className="vinyl-grooves" />
        <div className="vinyl-label">
          {feng_mian_di_zhi ? <img src={feng_mian_di_zhi} alt={`${dang_qian_qu_mu?.name || '歌曲'}封面`} /> : <span>MUSIC++</span>}
        </div>
        <div className="vinyl-spindle"><i /></div>
      </div>
      <div className={`vinyl-tonearm ${zheng_zai_bo_fang ? 'is-engaged' : ''}`} aria-hidden="true">
        <div className="tonearm-pivot" />
        <div className="tonearm-bar" />
        <div className="tonearm-cartridge" />
      </div>
      <div className="vinyl-caption">
        <strong>{dang_qian_qu_mu?.name || '未选择歌曲'}</strong>
        <span>{dang_qian_qu_mu?.singer || '选择歌曲开始播放'}</span>
      </div>
    </div>
  )
}
