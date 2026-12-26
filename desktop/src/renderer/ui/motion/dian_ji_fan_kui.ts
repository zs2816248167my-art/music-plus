import type { PointerEvent as Zhi_zhen_shi_jian } from 'react'
import { jian_shao_dong_xiao } from './li_ti_qing_xie'

const lian_yi_mu_biao = '.btn, .icon-btn, .pill-btn, .nav-item, .hero-card, .playlist-card, .theme-card, .search-chip, .coverflow-card, .segmented button'
const yi_chu_li = new WeakSet<PointerEvent>()

function chuang_jian_guang_xiao(lei_ming: string, heng_zuo_biao: number, zong_zuo_biao: number) {
  const jie_dian = document.createElement('span')
  jie_dian.className = lei_ming
  jie_dian.setAttribute('aria-hidden', 'true')
  jie_dian.style.left = heng_zuo_biao + 'px'
  jie_dian.style.top = zong_zuo_biao + 'px'
  document.body.append(jie_dian)
  return jie_dian
}

function dong_hua_hou_yi_chu(jie_dian: HTMLElement) {
  const yi_chu = () => jie_dian.remove()
  jie_dian.onanimationend = yi_chu
  jie_dian.addEventListener('animationcancel', yi_chu)
  window.setTimeout(yi_chu, 900)
}

export function an_zhuang_quan_ju_lian_yi(gen_rong_qi: HTMLElement = document.body): () => void {
  const an_xia = (shi_jian: PointerEvent) => {
    if (shi_jian.button !== 0 || yi_chu_li.has(shi_jian) || !(shi_jian.target instanceof Element)) return
    const an_niu = shi_jian.target.closest<HTMLElement>(lian_yi_mu_biao)
    if (!an_niu || !gen_rong_qi.contains(an_niu) || an_niu.closest(':disabled, [disabled], [aria-disabled="true"]') || jian_shao_dong_xiao()) return
    yi_chu_li.add(shi_jian)
    const fan_wei = an_niu.getBoundingClientRect()
    const bo_wen = chuang_jian_guang_xiao('fx-ripple-wave', fan_wei.left, fan_wei.top)
    bo_wen.style.width = fan_wei.width + 'px'
    bo_wen.style.height = fan_wei.height + 'px'
    bo_wen.style.borderRadius = getComputedStyle(an_niu).borderRadius
    bo_wen.style.setProperty('--wave-x', shi_jian.clientX - fan_wei.left + 'px')
    bo_wen.style.setProperty('--wave-y', shi_jian.clientY - fan_wei.top + 'px')
    bo_wen.style.setProperty('--wave-size', 2 * Math.hypot(fan_wei.width, fan_wei.height) + 'px')
    dong_hua_hou_yi_chu(bo_wen)
  }
  gen_rong_qi.addEventListener('pointerdown', an_xia, { passive: true })
  return () => gen_rong_qi.removeEventListener('pointerdown', an_xia)
}

export function chu_fa_xin_xing_li_zi(yuan_su: HTMLElement | null) {
  if (!yuan_su || jian_shao_dong_xiao()) return
  const fan_wei = yuan_su.getBoundingClientRect()
  yuan_su.classList.remove('fx-heart-pop')
  void yuan_su.offsetWidth
  yuan_su.classList.add('fx-heart-pop')
  const yan_se = ['#ff365e', '#ff80b1', '#ffba67', 'var(--accent)']
  const shu_liang = document.documentElement.dataset.motion === 'balanced' ? 10 : 12
  for (let suo_yin = 0; suo_yin < shu_liang; suo_yin++) {
    const li_zi = chuang_jian_guang_xiao('fx-heart', fan_wei.left + fan_wei.width / 2, fan_wei.top + fan_wei.height / 2)
    li_zi.textContent = '♥'
    li_zi.style.color = yan_se[suo_yin % yan_se.length]
    const jiao_du = 2 * Math.PI * suo_yin / shu_liang
    const heng_su = Math.cos(jiao_du) * (36 + Math.random() * 32)
    const zong_su = Math.sin(jiao_du) * 52 - 96
    const guan_jian_zhen = Array.from({ length: 13 }, (kong_zhi, bu_shu) => {
      const jin_du = bu_shu / 12
      return {
        transform: `translate(${heng_su * jin_du}px, ${zong_su * jin_du + 95 * jin_du ** 2}px) rotate(${heng_su * jin_du}deg) scale(${1 - jin_du ** 2})`,
        opacity: 1 - jin_du ** 3,
      }
    })
    const dong_hua = li_zi.animate(guan_jian_zhen, { duration: 540 + Math.random() * 190 })
    dong_hua.onfinish = dong_hua.oncancel = () => li_zi.remove()
  }
}

export function chu_fa_bo_fang_chong_ji_bo(yuan_su: HTMLElement | null) {
  if (!yuan_su || jian_shao_dong_xiao()) return
  const fan_wei = yuan_su.getBoundingClientRect()
  const guang_huan = chuang_jian_guang_xiao('fx-shockwave', fan_wei.left + fan_wei.width / 2, fan_wei.top + fan_wei.height / 2)
  guang_huan.style.width = Math.min(fan_wei.width, fan_wei.height) + 'px'
  dong_hua_hou_yi_chu(guang_huan)
}

export function chuang_jian_ci_xi_shi_jian(zui_da_pian_yi = 4.5) {
  const fu_wei = (shi_jian: Zhi_zhen_shi_jian<HTMLElement>) => {
    shi_jian.currentTarget.style.removeProperty('--mag-x')
    shi_jian.currentTarget.style.removeProperty('--mag-y')
  }
  return {
    onPointerMove(shi_jian: Zhi_zhen_shi_jian<HTMLElement>) {
      if (jian_shao_dong_xiao()) return fu_wei(shi_jian)
      const yuan_su = shi_jian.currentTarget
      const fan_wei = yuan_su.getBoundingClientRect()
      const pian_yi = (bi_li: number) => Math.min(1, Math.max(-1, bi_li * 2 - 1)) * zui_da_pian_yi + 'px'
      yuan_su.style.setProperty('--mag-x', pian_yi((shi_jian.clientX - fan_wei.left) / fan_wei.width))
      yuan_su.style.setProperty('--mag-y', pian_yi((shi_jian.clientY - fan_wei.top) / fan_wei.height))
    },
    onPointerLeave: fu_wei,
  }
}
