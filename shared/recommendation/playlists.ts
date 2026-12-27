import { inferLanguage, inferStyles, normalizeText } from './features'
import type { CanonicalPlaylist, RecommendationProfile } from './types'

export interface PlaylistScoreOptions { dislikeRules?: unknown }

export interface ScoredPlaylist {
  playlist: CanonicalPlaylist
  score: number
  hardBlocked: boolean
}

// 检查歌单文本是否命中屏蔽规则
function shi_fou_ming_zhong_ping_bi_gui_ze(ge_dan_wen_ben: string, ping_bi_gui_ze: unknown): boolean {
  if (!ping_bi_gui_ze) return false
  const gui_ze_zhi_lie_biao = Array.isArray(ping_bi_gui_ze)
    ? ping_bi_gui_ze
    : typeof ping_bi_gui_ze === 'object'
      ? [...Object.keys(ping_bi_gui_ze as Record<string, unknown>), ...Object.values(ping_bi_gui_ze as Record<string, unknown>)]
      : [ping_bi_gui_ze]
  const xiao_xie_wen_ben = ge_dan_wen_ben.toLocaleLowerCase()
  return gui_ze_zhi_lie_biao.some(gui_ze_zhi => typeof gui_ze_zhi === 'string' && gui_ze_zhi.trim() && xiao_xie_wen_ben.includes(gui_ze_zhi.toLocaleLowerCase()))
}

// 按画像排名衰减计算歌单文本包含加权匹配分
function ji_suan_jia_quan_bao_han_fen(
  ge_dan_wen_ben: string,
  quan_zhong_lie_biao: Array<{ id: string, weight: number }> | Array<{ name: string, weight: number }>,
): number {
  const gui_yi_wen_ben = normalizeText(ge_dan_wen_ben)
  const bang_shou_quan_zhong = quan_zhong_lie_biao[0]?.weight ?? 0
  if (!bang_shou_quan_zhong) return 0
  return Math.min(1, quan_zhong_lie_biao.reduce((lei_ji_fen, te_zheng_xiang, pai_ming_xia_biao) => {
    const te_zheng_ci = 'id' in te_zheng_xiang ? te_zheng_xiang.id : te_zheng_xiang.name
    return gui_yi_wen_ben.includes(normalizeText(te_zheng_ci))
      ? lei_ji_fen + (te_zheng_xiang.weight / bang_shou_quan_zhong) * Math.pow(0.78, pai_ming_xia_biao)
      : lei_ji_fen
  }, 0))
}

// 计算单个歌单的推荐总分
export function scorePlaylist(ge_dan: CanonicalPlaylist, yong_hu_hua_xiang: RecommendationProfile, da_fen_xuan_xiang: PlaylistScoreOptions = {}): number {
  return scorePlaylistDetails(ge_dan, yong_hu_hua_xiang, da_fen_xuan_xiang).score
}

// 计算歌单推荐分与硬屏蔽状态详情
export function scorePlaylistDetails(
  ge_dan: CanonicalPlaylist,
  yong_hu_hua_xiang: RecommendationProfile,
  da_fen_xuan_xiang: PlaylistScoreOptions = {},
): ScoredPlaylist {
  const ping_jie_wen_ben = `${ge_dan.name} ${ge_dan.desc ?? ''} ${ge_dan.author ?? ''}`
  const ge_dan_feng_ge_lie_biao = inferStyles(ping_jie_wen_ben)
  const ge_dan_yu_zhong = inferLanguage(ping_jie_wen_ben)
  const gui_yi_wen_ben = normalizeText(ping_jie_wen_ben)
  const shi_fou_ying_ping_bi =
    shi_fou_ming_zhong_ping_bi_gui_ze(ping_jie_wen_ben, da_fen_xuan_xiang.dislikeRules) ||
    yong_hu_hua_xiang.blockedTrackIds.some(ping_bi_biao_shi => ping_bi_biao_shi && gui_yi_wen_ben.includes(normalizeText(ping_bi_biao_shi)))

  const ge_shou_pi_pei_fen = ji_suan_jia_quan_bao_han_fen(ping_jie_wen_ben, yong_hu_hua_xiang.artists)
  const feng_ge_pi_pei_fen = ji_suan_jia_quan_bao_han_fen(ping_jie_wen_ben, yong_hu_hua_xiang.styles)
  const yu_zhong_pi_pei_fen = ji_suan_jia_quan_bao_han_fen(ping_jie_wen_ben, yong_hu_hua_xiang.languages)
  const qing_xu_pi_pei_fen = ji_suan_jia_quan_bao_han_fen(ping_jie_wen_ben, yong_hu_hua_xiang.moods)
  const zhuan_ji_pi_pei_fen = ji_suan_jia_quan_bao_han_fen(ping_jie_wen_ben, yong_hu_hua_xiang.albums)
  const ci_yuan_pi_pei_fen = ji_suan_jia_quan_bao_han_fen(ping_jie_wen_ben, yong_hu_hua_xiang.tokens)

  const fu_xiang_ge_shou_kou_fen = Object.entries(yong_hu_hua_xiang.negativeArtists)
    .reduce((lei_ji, [ge_shou_jian, quan_zhong]) => gui_yi_wen_ben.includes(ge_shou_jian) ? lei_ji + quan_zhong * 0.45 : lei_ji, 0)
  const fu_xiang_feng_ge_kou_fen = Object.entries(yong_hu_hua_xiang.negativeStyles)
    .reduce((lei_ji, [feng_ge_jian, quan_zhong]) => ge_dan_feng_ge_lie_biao.includes(feng_ge_jian) ? lei_ji + quan_zhong * 0.3 : lei_ji, 0)

  const feng_ge_chang_jing_jia_fen = Object.values(yong_hu_hua_xiang.timeBuckets)
    .some(chang_jing => chang_jing.topStyles.some(feng_ge => ge_dan_feng_ge_lie_biao.includes(feng_ge))) ? 0.4 : 0
  const yu_zhong_chang_jing_jia_fen = Object.values(yong_hu_hua_xiang.timeBuckets)
    .some(chang_jing => chang_jing.topLanguages.includes(ge_dan_yu_zhong)) ? 0.25 : 0
  const re_du_jia_fen = Math.min(0.8, Math.log1p(Math.max(0, ge_dan.playCount ?? 0)) / 18)

  const zong_he_de_fen = shi_fou_ying_ping_bi
    ? Number.NEGATIVE_INFINITY
    : ge_shou_pi_pei_fen * 3.2 +
      feng_ge_pi_pei_fen * 2.6 +
      yu_zhong_pi_pei_fen * 2 +
      qing_xu_pi_pei_fen * 1.2 +
      zhuan_ji_pi_pei_fen * 0.8 +
      ci_yuan_pi_pei_fen * 0.6 +
      feng_ge_chang_jing_jia_fen +
      yu_zhong_chang_jing_jia_fen +
      re_du_jia_fen -
      fu_xiang_ge_shou_kou_fen -
      fu_xiang_feng_ge_kou_fen

  return { playlist: ge_dan, score: zong_he_de_fen, hardBlocked: shi_fou_ying_ping_bi }
}

// 对歌单列表去重、打分并按创建者多样性约束排序
export function rankPlaylists(
  ge_dan_lie_biao: CanonicalPlaylist[],
  yong_hu_hua_xiang: RecommendationProfile,
  pai_xu_xuan_xiang: PlaylistScoreOptions & { limit?: number } = {},
): CanonicalPlaylist[] {
  const qu_zhong_ying_she = new Map<string, ScoredPlaylist>()
  for (const ge_dan of ge_dan_lie_biao) {
    if (!ge_dan?.id || !ge_dan.name) continue
    const wei_yi_jian = `${ge_dan.source}:${ge_dan.id}`
    const da_fen_jie_guo = scorePlaylistDetails(ge_dan, yong_hu_hua_xiang, pai_xu_xuan_xiang)
    if (da_fen_jie_guo.hardBlocked) continue
    const yi_you_jie_guo = qu_zhong_ying_she.get(wei_yi_jian)
    if (!yi_you_jie_guo || da_fen_jie_guo.score > yi_you_jie_guo.score) qu_zhong_ying_she.set(wei_yi_jian, da_fen_jie_guo)
  }

  const dai_xuan_lie_biao = [...qu_zhong_ying_she.values()]
    .sort((qian_xiang, hou_xiang) => hou_xiang.score - qian_xiang.score || qian_xiang.playlist.id.localeCompare(hou_xiang.playlist.id))
  const pai_xu_jie_guo: CanonicalPlaylist[] = []
  const zuo_zhe_ji_shu = new Map<string, number>()
  const jie_guo_shang_xian = pai_xu_xuan_xiang.limit ?? dai_xuan_lie_biao.length

  while (dai_xuan_lie_biao.length && pai_xu_jie_guo.length < jie_guo_shang_xian) {
    const ming_zhong_xia_biao = dai_xuan_lie_biao.findIndex(
      xiang => !xiang.playlist.author || (zuo_zhe_ji_shu.get(normalizeText(xiang.playlist.author)) ?? 0) < 2,
    )
    if (ming_zhong_xia_biao < 0) break
    const [xuan_zhong_xiang] = dai_xuan_lie_biao.splice(ming_zhong_xia_biao, 1)
    pai_xu_jie_guo.push(xuan_zhong_xiang.playlist)
    const zuo_zhe_jian = normalizeText(xuan_zhong_xiang.playlist.author)
    if (zuo_zhe_jian) zuo_zhe_ji_shu.set(zuo_zhe_jian, (zuo_zhe_ji_shu.get(zuo_zhe_jian) ?? 0) + 1)
  }
  return pai_xu_jie_guo
}

export const rankRecommendedPlaylists = rankPlaylists
export const scorePlaylistCandidate = scorePlaylist
export const rankPlaylistCandidates = rankPlaylists
