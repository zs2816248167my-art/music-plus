import type { ColorValue } from 'react-native'

export const PAGE_FONTS = [
  { id: 'system', name: '系统默认', family: undefined },
  { id: 'wenkai', name: '霞鹜文楷', family: 'PageWenKai' },
  { id: 'xiaowei', name: '站酷小薇', family: 'PageXiaoWei' },
  { id: 'huangyou', name: '站酷庆科黄油体', family: 'PageHuangYou' },
] as const
export type PageFont = typeof PAGE_FONTS[number]['id']
export const normalizePageFont = (shu_zhi_3: unknown): PageFont => PAGE_FONTS.find(zi_ti => zi_ti.id === shu_zhi_3)?.id ?? 'system'
export const normalizePageColor = (shu_zhi_2: unknown): string => {
  if (typeof shu_zhi_2 != 'string') return ''
  const shi_liu_jin_zhi = shu_zhi_2.trim().replace(/^#/, '')
  if (/^[\da-f]{3}$/i.test(shi_liu_jin_zhi)) return '#' + shi_liu_jin_zhi.split('').map(bian_liang_char => bian_liang_char + bian_liang_char).join('').toUpperCase()
  return /^[\da-f]{6}$/i.test(shi_liu_jin_zhi) ? '#' + shi_liu_jin_zhi.toUpperCase() : ''
}

// Preserve semantic colors and explicit previews; recolor neutral page text only.
export const resolvePageTextColor = (yan_se: ColorValue, zi_ding_yi: string, zhu_ti: LX.ActiveTheme): ColorValue => {
  if (!zi_ding_yi || typeof yan_se != 'string') return yan_se
  const shu_zhi = yan_se.toUpperCase()
  const zhu_yao = [zhu_ti['c-font'], zhu_ti['c-primary-font'], zhu_ti['c-button-font'], '#F3F3F5', '#1B1B20', '#F0F0F2', '#FFFFFF']
  const ci_yao = [zhu_ti['c-font-label'], '#929298', '#72727A', '#99999F', '#888888', '#888', '#999']
  if (zhu_yao.some(tiao_mu_2 => tiao_mu_2.toUpperCase() == shu_zhi)) return zi_ding_yi
  if (ci_yao.some(tiao_mu => tiao_mu.toUpperCase() == shu_zhi)) return zi_ding_yi + 'A3'
  return yan_se
}
