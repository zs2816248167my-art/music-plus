import type { PointerEvent } from 'react'

const xian_zhi = (zhi: number) => Math.min(1, Math.max(0, Number.isFinite(zhi) ? zhi : 0.5))

export function ji_suan_3d_qing_xie(xiang_dui_x: number, xiang_dui_y: number, zui_da_jiao_du = 8) {
  const heng_xiang = xian_zhi(xiang_dui_x)
  const zong_xiang = xian_zhi(xiang_dui_y)
  return {
    rotateX: (1 - 2 * zong_xiang) * zui_da_jiao_du,
    rotateY: (2 * heng_xiang - 1) * zui_da_jiao_du,
    glareX: heng_xiang * 100,
    glareY: zong_xiang * 100,
  }
}

export function jian_shao_dong_xiao() {
  return document.documentElement.dataset.motion === 'minimal' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const dai_xie_ru = new WeakMap<HTMLElement, number>()

export function fu_wei_qing_xie(yuan_su: HTMLElement) {
  const zhen_hao = dai_xie_ru.get(yuan_su)
  if (zhen_hao !== undefined) cancelAnimationFrame(zhen_hao)
  dai_xie_ru.delete(yuan_su)
  if (!yuan_su.dataset.tilting) return
  delete yuan_su.dataset.tilting
  for (const ming_cheng of ['--tilt-rx', '--tilt-ry', '--glare-x', '--glare-y', '--glare-opacity']) {
    yuan_su.style.removeProperty(ming_cheng)
  }
}

export function chuang_jian_qing_xie_shi_jian(xuan_xiang: { maxDeg?: number; disabled?: boolean } = {}) {
  const jin_yong = () => xuan_xiang.disabled || document.documentElement.dataset['3d'] === 'off' || jian_shao_dong_xiao()
  const geng_xin = (shi_jian: PointerEvent<HTMLElement>) => {
    const yuan_su = shi_jian.currentTarget
    if (jin_yong()) return fu_wei_qing_xie(yuan_su)
    const { clientX: heng_zuo_biao, clientY: zong_zuo_biao, buttons: an_jian } = shi_jian
    const shang_ci = dai_xie_ru.get(yuan_su)
    if (shang_ci !== undefined) cancelAnimationFrame(shang_ci)
    dai_xie_ru.set(yuan_su, requestAnimationFrame(() => {
      dai_xie_ru.delete(yuan_su)
      if (jin_yong() || !yuan_su.isConnected) return fu_wei_qing_xie(yuan_su)
      const fan_wei = yuan_su.getBoundingClientRect()
      const jie_guo = ji_suan_3d_qing_xie(
        (heng_zuo_biao - fan_wei.left) / fan_wei.width,
        (zong_zuo_biao - fan_wei.top) / fan_wei.height,
        xuan_xiang.maxDeg,
      )
      yuan_su.dataset.tilting = 'true'
      yuan_su.style.setProperty('--tilt-rx', jie_guo.rotateX + 'deg')
      yuan_su.style.setProperty('--tilt-ry', jie_guo.rotateY + 'deg')
      yuan_su.style.setProperty('--glare-x', jie_guo.glareX + '%')
      yuan_su.style.setProperty('--glare-y', jie_guo.glareY + '%')
      yuan_su.style.setProperty('--glare-opacity', an_jian ? '0.5' : '0.32')
    }))
  }
  return {
    onPointerMove: geng_xin,
    onPointerLeave: (shi_jian: PointerEvent<HTMLElement>) => fu_wei_qing_xie(shi_jian.currentTarget),
    onPointerDown: geng_xin,
    onPointerUp: geng_xin,
  }
}
