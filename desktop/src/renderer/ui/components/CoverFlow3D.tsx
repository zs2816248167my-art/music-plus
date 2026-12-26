import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Disc3, Play, type LucideIcon } from 'lucide-react'
import { chu_fa_bo_fang_chong_ji_bo } from '../motion/dian_ji_fan_kui'
import { chuang_jian_qing_xie_shi_jian, fu_wei_qing_xie } from '../motion/li_ti_qing_xie'
import CoverImage from './CoverImage'

export interface CoverFlowItem {
  id: string
  badge: string
  icon?: LucideIcon
  title: string
  subtitle: string
  cover?: string
  active?: boolean
  onClick: () => void
}

interface CoverFlow3DProps {
  items: CoverFlowItem[]
  proxyImage?: (url: string) => Promise<string>
  enable3D?: boolean
}

export function ji_suan_coverflow_bu_ju(xiang_suo_yin: number, dang_qian_suo_yin: number, zong_shu: number) {
  let pian_yi = zong_shu > 0 ? (xiang_suo_yin - dang_qian_suo_yin) % zong_shu : 0
  if (Math.abs(pian_yi) > zong_shu / 2) pian_yi -= Math.sign(pian_yi) * zong_shu
  const ju_li = Math.abs(pian_yi)
  const ke_jian = ju_li <= 2 && xiang_suo_yin >= 0 && xiang_suo_yin < zong_shu
  return {
    offset: pian_yi,
    translateX: Math.sign(pian_yi) * (ju_li ? 80 + (ju_li - 1) * 59 : 0),
    translateZ: ju_li ? -92 * ju_li : 0,
    rotateY: pian_yi ? -Math.sign(pian_yi) * 42 : 0,
    scale: Math.max(0.68, 1 - ju_li * 0.09),
    opacity: ke_jian ? 1 - ju_li * 0.2 : 0,
    zIndex: Math.max(0, 10 - ju_li),
    visible: ke_jian,
  }
}

export function CoverFlow3D({ items: ka_pian_lie_biao, proxyImage: dai_li_tu_pian, enable3D: li_ti = true }: CoverFlow3DProps) {
  const zong_shu = ka_pian_lie_biao.length
  const shang_ci_zhong_xin = useRef<HTMLButtonElement>(null)
  const [suo_yin, she_zhi_suo_yin] = useState(0)
  const dang_qian = suo_yin % (zong_shu || 1)
  const wu_tai = useRef<HTMLDivElement>(null)
  const tuo_dong = useRef<{ bian_hao: number; qi_dian: number; shang_ci: number; shi_ke: number; su_du: number }>()
  const yi_tuo_dong = useRef(false)
  const qie_huan = (bu_chang: number) => {
    if (zong_shu) she_zhi_suo_yin((jiu_zhi) => (jiu_zhi + bu_chang + zong_shu) % zong_shu)
  }

  useEffect(() => {
    const an_niu = shang_ci_zhong_xin.current
    return () => {
      if (an_niu) fu_wei_qing_xie(an_niu)
    }
  }, [dang_qian, li_ti])

  useEffect(() => {
    const jie_dian = wu_tai.current
    if (!jie_dian || zong_shu < 2) return
    let shang_ci_qie_huan = -Infinity
    let lei_ji = 0
    let shang_ci_gun_dong = -Infinity
    const gun_dong = (shi_jian: WheelEvent) => {
      if (shi_jian.ctrlKey || (!shi_jian.shiftKey && Math.abs(shi_jian.deltaX) <= Math.abs(shi_jian.deltaY))) return
      const pian_yi = shi_jian.shiftKey && !shi_jian.deltaX ? shi_jian.deltaY : shi_jian.deltaX
      if (!pian_yi) return
      shi_jian.preventDefault()
      if (shi_jian.timeStamp - shang_ci_qie_huan < 320) return
      if (shi_jian.timeStamp - shang_ci_gun_dong > 140) lei_ji = 0
      shang_ci_gun_dong = shi_jian.timeStamp
      lei_ji += pian_yi * (shi_jian.deltaMode ? 18 : 1)
      if (Math.abs(lei_ji) < 28) return
      shang_ci_qie_huan = shi_jian.timeStamp
      const fang_xiang = Math.sign(lei_ji)
      she_zhi_suo_yin((jiu_zhi) => (jiu_zhi + fang_xiang + zong_shu) % zong_shu)
      lei_ji = 0
    }
    jie_dian.addEventListener('wheel', gun_dong, { passive: false })
    return () => jie_dian.removeEventListener('wheel', gun_dong)
  }, [zong_shu])

  const jie_shu = (shi_jian: PointerEvent<HTMLDivElement>) => {
    const ji_lu = tuo_dong.current
    if (!ji_lu || ji_lu.bian_hao !== shi_jian.pointerId) return
    tuo_dong.current = undefined
    const jie_dian = shi_jian.currentTarget
    delete jie_dian.dataset.dragging
    jie_dian.style.removeProperty('--drag')
    if (!yi_tuo_dong.current || shi_jian.type !== 'pointerup') return
    const su_du = shi_jian.timeStamp - ji_lu.shi_ke < 90 ? ji_lu.su_du : 0
    const yu_ce = shi_jian.clientX - ji_lu.qi_dian + su_du * 110
    if (Math.abs(yu_ce) > 34) qie_huan(-Math.sign(yu_ce) * (Math.abs(yu_ce) > 265 && zong_shu > 3 ? 2 : 1))
  }

  if (!zong_shu) return null
  return (
    <div className="coverflow-stage" ref={wu_tai} data-3d={li_ti ? 'on' : 'off'}
      role="region" aria-label="主推专辑" aria-roledescription="轮播" tabIndex={0}
      onKeyDown={(shi_jian) => {
        if (shi_jian.key === 'ArrowLeft' || shi_jian.key === 'ArrowRight') {
          shi_jian.preventDefault()
          qie_huan(shi_jian.key === 'ArrowLeft' ? -1 : 1)
          shi_jian.currentTarget.focus({ preventScroll: true })
        } else if (shi_jian.target === shi_jian.currentTarget && shi_jian.key === 'Enter') {
          shi_jian.currentTarget.querySelector<HTMLButtonElement>('.is-center .coverflow-card')?.click()
        }
      }}
    >
      <div className="coverflow-deck"
        onDragStart={(shi_jian) => shi_jian.preventDefault()}
        onPointerDown={(shi_jian) => {
          if (!shi_jian.isPrimary || shi_jian.button !== 0) return
          yi_tuo_dong.current = false
          tuo_dong.current = {
            bian_hao: shi_jian.pointerId, qi_dian: shi_jian.clientX,
            shang_ci: shi_jian.clientX, shi_ke: shi_jian.timeStamp, su_du: 0,
          }
          const mu_biao = (shi_jian.target as Element).closest('button') ?? shi_jian.currentTarget
          mu_biao.setPointerCapture(shi_jian.pointerId)
        }}
        onPointerMove={(shi_jian) => {
          const ji_lu = tuo_dong.current
          if (!ji_lu || ji_lu.bian_hao !== shi_jian.pointerId || zong_shu < 2) return
          const pian_yi = shi_jian.clientX - ji_lu.qi_dian
          if (!yi_tuo_dong.current && Math.abs(pian_yi) < 6) return
          yi_tuo_dong.current = true
          ji_lu.su_du = (shi_jian.clientX - ji_lu.shang_ci) / Math.max(8, shi_jian.timeStamp - ji_lu.shi_ke)
          ji_lu.shang_ci = shi_jian.clientX
          ji_lu.shi_ke = shi_jian.timeStamp
          shi_jian.currentTarget.dataset.dragging = 'true'
          shi_jian.currentTarget.style.setProperty('--drag', 152 * Math.tanh(pian_yi / 190) + 'px')
        }}
        onPointerUp={jie_shu} onPointerCancel={jie_shu} onLostPointerCapture={jie_shu}
      >
        {ka_pian_lie_biao.map((ka_pian, wei_zhi) => {
          const bu_ju = ji_suan_coverflow_bu_ju(wei_zhi, dang_qian, zong_shu)
          const ju_zhong = !bu_ju.offset
          const Tu_biao = ka_pian.icon ?? Disc3
          return (
            <div key={ka_pian.id} className={`coverflow-slot ${ju_zhong ? 'is-center' : ''}`}
              aria-hidden={!bu_ju.visible}
              style={{
                '--shift': bu_ju.translateX + '%', '--depth': bu_ju.translateZ + 'px',
                '--turn': bu_ju.rotateY + 'deg', '--size': bu_ju.scale,
                zIndex: bu_ju.zIndex, opacity: bu_ju.opacity,
              } as CSSProperties}
            >
              <button type="button" className={`coverflow-card ${ju_zhong && li_ti ? 'tilt-3d' : ''}`}
                ref={ju_zhong ? shang_ci_zhong_xin : undefined}
                tabIndex={ju_zhong ? 0 : -1} data-active={ka_pian.active} aria-current={ju_zhong}
                {...chuang_jian_qing_xie_shi_jian({ maxDeg: 6, disabled: !li_ti || !ju_zhong })}
                onClick={(shi_jian) => {
                  if (shi_jian.detail && yi_tuo_dong.current) return
                  if (!ju_zhong) return she_zhi_suo_yin(wei_zhi)
                  chu_fa_bo_fang_chong_ji_bo(shi_jian.currentTarget)
                  ka_pian.onClick()
                }}
              >
                <CoverImage src={ka_pian.cover} alt="" proxyImage={dai_li_tu_pian} />
                <span className="coverflow-badge tilt-layer-mid"><Tu_biao size={14} />{ka_pian.badge}</span>
                <span className="coverflow-copy tilt-layer-top">
                  <strong>{ka_pian.title}</strong><small>{ka_pian.subtitle}</small>
                </span>
                {ju_zhong && <span className="coverflow-play tilt-layer-top"><Play size={18} fill="currentColor" /></span>}
              </button>
            </div>
          )
        })}
      </div>
      {zong_shu > 1 && <>
        <button type="button" className="coverflow-arrow prev" aria-label="上一张" onClick={() => qie_huan(-1)}><ChevronLeft /></button>
        <button type="button" className="coverflow-arrow next" aria-label="下一张" onClick={() => qie_huan(1)}><ChevronRight /></button>
        <div className="coverflow-dots">
          {ka_pian_lie_biao.map((ka_pian, wei_zhi) => (
            <button type="button" key={ka_pian.id} aria-label={ka_pian.badge + '：' + ka_pian.title}
              aria-current={wei_zhi === dang_qian} onClick={() => she_zhi_suo_yin(wei_zhi)} />
          ))}
        </div>
      </>}
    </div>
  )
}

export default CoverFlow3D
