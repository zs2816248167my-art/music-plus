export const normalizeLyricColor = (shu_ru: string): string | null => {
  const shi_liu_jin_zhi = shu_ru.trim().replace(/^#/, '')
  if (/^[\da-f]{3}$/i.test(shi_liu_jin_zhi)) return '#' + shi_liu_jin_zhi.split('').map(shu_zhi_2 => shu_zhi_2 + shu_zhi_2).join('').toUpperCase()
  return /^[\da-f]{6}$/i.test(shi_liu_jin_zhi) ? '#' + shi_liu_jin_zhi.toUpperCase() : null
}

export const LYRIC_FONTS = [
  { id: 'system', name: '默认字体', detail: '清晰简洁', family: undefined },
  { id: 'wenkai', name: '霞鹜文楷', detail: '自然手写', family: 'LyricWenKai' },
  { id: 'xiaowei', name: '站酷小薇', detail: '文艺宋体', family: 'LyricXiaoWei' },
  { id: 'huangyou', name: '站酷庆科黄油体', detail: '圆润醒目', family: 'LyricHuangYou' },
] as const

export const normalizeLyricFont = (shu_zhi: unknown): LX.AppSetting['player.lyricFontFamily'] =>
  LYRIC_FONTS.find(zi_ti => zi_ti.id === shu_zhi)?.id ?? 'system'
