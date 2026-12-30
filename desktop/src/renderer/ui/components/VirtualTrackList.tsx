import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export interface VirtualTrackListProps<T> {
  items: T[]
  renderItem: (item: T, index: number) => ReactNode
  itemKey?: (item: T, index: number) => string
  rowHeight?: number
  overscan?: number
  className?: string
  style?: CSSProperties
  onVisibleRangeChange?: (start: number, end: number) => void
}

const cha_zhao_gun_dong_rong_qi = (yuan_su: HTMLElement): HTMLElement | null => {
  let fu_yuan_su = yuan_su.parentElement
  while (fu_yuan_su) {
    const yang_shi = window.getComputedStyle(fu_yuan_su)
    if (/(auto|scroll|overlay)/.test(yang_shi.overflowY)) return fu_yuan_su
    fu_yuan_su = fu_yuan_su.parentElement
  }
  return document.querySelector<HTMLElement>('.app-content')
}

export default function VirtualTrackList<T>({
  items: tiao_mu_lie_biao,
  renderItem: xuan_ran_tiao_mu,
  itemKey: huo_qu_tiao_mu_jian,
  rowHeight: hang_gao = 64,
  overscan: yu_xuan_ran_hang_shu = 8,
  className: lei_ming = 'track-list',
  style: yang_shi,
  onVisibleRangeChange: ke_jian_fan_wei_bian_geng,
}: VirtualTrackListProps<T>) {
  const rong_qi_yin_yong = useRef<HTMLDivElement>(null)
  const hui_diao_yin_yong = useRef(ke_jian_fan_wei_bian_geng)
  hui_diao_yin_yong.current = ke_jian_fan_wei_bian_geng
  const [ke_jian_fan_wei, she_zhi_ke_jian_fan_wei] = useState({ start: 0, end: Math.min(tiao_mu_lie_biao.length, 40) })

  useEffect(() => {
    if (!tiao_mu_lie_biao.length) return
    if (tiao_mu_lie_biao.length <= 40) {
      hui_diao_yin_yong.current?.(0, Math.min(tiao_mu_lie_biao.length, 10))
      return
    }
    hui_diao_yin_yong.current?.(ke_jian_fan_wei.start, ke_jian_fan_wei.end)
  }, [tiao_mu_lie_biao, ke_jian_fan_wei.start, ke_jian_fan_wei.end])

  useEffect(() => {
    if (tiao_mu_lie_biao.length <= 40) return undefined
    const rong_qi_yuan_su = rong_qi_yin_yong.current
    if (!rong_qi_yuan_su) return undefined
    const gun_dong_rong_qi = cha_zhao_gun_dong_rong_qi(rong_qi_yuan_su)
    if (!gun_dong_rong_qi) return undefined

    const geng_xin_fan_wei = () => {
      const yuan_su_ju_xing = rong_qi_yuan_su.getBoundingClientRect()
      const rong_qi_ju_xing = gun_dong_rong_qi.getBoundingClientRect()
      const ke_jian_ding_bu = Math.max(0, -yuan_su_ju_xing.top + rong_qi_ju_xing.top)
      const ke_jian_di_bu = Math.max(ke_jian_ding_bu, rong_qi_ju_xing.height - yuan_su_ju_xing.top + rong_qi_ju_xing.top)
      const qi_shi_suo_yin = Math.max(0, Math.floor(ke_jian_ding_bu / hang_gao) - yu_xuan_ran_hang_shu)
      const jie_shu_suo_yin = Math.min(tiao_mu_lie_biao.length, Math.ceil(ke_jian_di_bu / hang_gao) + yu_xuan_ran_hang_shu)
      she_zhi_ke_jian_fan_wei((shang_yi_fan_wei) => (shang_yi_fan_wei.start === qi_shi_suo_yin && shang_yi_fan_wei.end === jie_shu_suo_yin ? shang_yi_fan_wei : { start: qi_shi_suo_yin, end: jie_shu_suo_yin }))
    }

    geng_xin_fan_wei()
    gun_dong_rong_qi.addEventListener('scroll', geng_xin_fan_wei, { passive: true })
    window.addEventListener('resize', geng_xin_fan_wei)
    const chi_cun_guan_cha_qi = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(geng_xin_fan_wei) : undefined
    chi_cun_guan_cha_qi?.observe(gun_dong_rong_qi)
    chi_cun_guan_cha_qi?.observe(rong_qi_yuan_su)
    return () => {
      gun_dong_rong_qi.removeEventListener('scroll', geng_xin_fan_wei)
      window.removeEventListener('resize', geng_xin_fan_wei)
      chi_cun_guan_cha_qi?.disconnect()
    }
  }, [tiao_mu_lie_biao.length, yu_xuan_ran_hang_shu, hang_gao])

  if (tiao_mu_lie_biao.length <= 40) {
    return <div className={lei_ming} style={{ contain: 'layout style', ...yang_shi }}>{tiao_mu_lie_biao.map((tiao_mu, suo_yin) => xuan_ran_tiao_mu(tiao_mu, suo_yin))}</div>
  }

  const ke_jian_tiao_mu = tiao_mu_lie_biao.slice(ke_jian_fan_wei.start, ke_jian_fan_wei.end)
  return (
    <div
      ref={rong_qi_yin_yong}
      className={`virtual-track-list ${lei_ming}`}
      style={{ height: tiao_mu_lie_biao.length * hang_gao, contain: 'layout style', ...yang_shi }}
    >
      <div style={{ paddingTop: ke_jian_fan_wei.start * hang_gao }}>
        {ke_jian_tiao_mu.map((tiao_mu, pian_yi) => {
          const suo_yin = ke_jian_fan_wei.start + pian_yi
          return (
            <div key={huo_qu_tiao_mu_jian?.(tiao_mu, suo_yin) ?? suo_yin} style={{ minHeight: hang_gao }}>
              {xuan_ran_tiao_mu(tiao_mu, suo_yin)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
