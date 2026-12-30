import { inferLanguage, inferStyles, normalizeText } from './features'
import type { CanonicalPlaylist, RecommendationProfile } from './types'

export interface PlaylistScoreOptions { dislikeRules?: unknown }

export interface ScoredPlaylist {
  playlist: CanonicalPlaylist
  score: number
  hardBlocked: boolean
}

interface PreparedPlaylistProfileIndex {
  dislikeRules: string[]
  blockedNormalized: string[]
  artists: Array<{ key: string, decayWeight: number }>
  styles: Array<{ key: string, decayWeight: number }>
  languages: Array<{ key: string, decayWeight: number }>
  moods: Array<{ key: string, decayWeight: number }>
  albums: Array<{ key: string, decayWeight: number }>
  tokens: Array<{ key: string, decayWeight: number }>
  negativeArtists: Array<[string, number]>
  negativeStyles: Array<[string, number]>
  timeBucketStyles: Set<string>
  timeBucketLanguages: Set<string>
}

function yu_jie_xi_gui_ze(ping_bi_gui_ze: unknown): string[] {
  if (!ping_bi_gui_ze) return []
  const gui_ze_zhi_lie_biao = Array.isArray(ping_bi_gui_ze)
    ? ping_bi_gui_ze
    : typeof ping_bi_gui_ze === 'object'
      ? [...Object.keys(ping_bi_gui_ze as Record<string, unknown>), ...Object.values(ping_bi_gui_ze as Record<string, unknown>)]
      : [ping_bi_gui_ze]
  const jie_guo: string[] = []
  for (const gui_ze_zhi of gui_ze_zhi_lie_biao) {
    if (typeof gui_ze_zhi === 'string' && gui_ze_zhi.trim()) jie_guo.push(gui_ze_zhi.toLowerCase())
  }
  return jie_guo
}

function yu_chu_li_quan_zhong_lie_biao(
  quan_zhong_lie_biao: Array<{ id: string, weight: number }> | Array<{ name: string, weight: number }>,
): Array<{ key: string, decayWeight: number }> {
  const bang_shou_quan_zhong = quan_zhong_lie_biao[0]?.weight ?? 0
  if (!bang_shou_quan_zhong) return []
  const jie_guo: Array<{ key: string, decayWeight: number }> = []
  for (let i = 0; i < quan_zhong_lie_biao.length; i++) {
    const xiang = quan_zhong_lie_biao[i]
    const te_zheng_ci = 'id' in xiang ? xiang.id : xiang.name
    const key = normalizeText(te_zheng_ci)
    if (!key) continue
    jie_guo.push({ key, decayWeight: (xiang.weight / bang_shou_quan_zhong) * Math.pow(0.78, i) })
  }
  return jie_guo
}

function gou_jian_ge_dan_suo_yin(
  yong_hu_hua_xiang: RecommendationProfile,
  da_fen_xuan_xiang: PlaylistScoreOptions,
): PreparedPlaylistProfileIndex {
  const timeBucketStyles = new Set<string>()
  const timeBucketLanguages = new Set<string>()
  for (const chang_jing of Object.values(yong_hu_hua_xiang.timeBuckets)) {
    for (const feng_ge of chang_jing.topStyles) timeBucketStyles.add(feng_ge)
    for (const yu_zhong of chang_jing.topLanguages) timeBucketLanguages.add(yu_zhong)
  }
  return {
    dislikeRules: yu_jie_xi_gui_ze(da_fen_xuan_xiang.dislikeRules),
    blockedNormalized: yong_hu_hua_xiang.blockedTrackIds.map(normalizeText).filter(Boolean),
    artists: yu_chu_li_quan_zhong_lie_biao(yong_hu_hua_xiang.artists),
    styles: yu_chu_li_quan_zhong_lie_biao(yong_hu_hua_xiang.styles),
    languages: yu_chu_li_quan_zhong_lie_biao(yong_hu_hua_xiang.languages),
    moods: yu_chu_li_quan_zhong_lie_biao(yong_hu_hua_xiang.moods),
    albums: yu_chu_li_quan_zhong_lie_biao(yong_hu_hua_xiang.albums),
    tokens: yu_chu_li_quan_zhong_lie_biao(yong_hu_hua_xiang.tokens),
    negativeArtists: Object.entries(yong_hu_hua_xiang.negativeArtists),
    negativeStyles: Object.entries(yong_hu_hua_xiang.negativeStyles),
    timeBucketStyles,
    timeBucketLanguages,
  }
}

function ji_suan_yu_chu_li_bao_han_fen(gui_yi_wen_ben: string, lie_biao: Array<{ key: string, decayWeight: number }>): number {
  if (!lie_biao.length) return 0
  let lei_ji_fen = 0
  for (let i = 0; i < lie_biao.length; i++) {
    if (gui_yi_wen_ben.includes(lie_biao[i].key)) lei_ji_fen += lie_biao[i].decayWeight
  }
  return lei_ji_fen > 1 ? 1 : lei_ji_fen
}

function ji_suan_ge_dan_xiang_qing_nei_bu(ge_dan: CanonicalPlaylist, suo_yin: PreparedPlaylistProfileIndex): ScoredPlaylist {
  const ping_jie_wen_ben = `${ge_dan.name} ${ge_dan.desc ?? ''} ${ge_dan.author ?? ''}`
  const ge_dan_feng_ge_lie_biao = inferStyles(ping_jie_wen_ben)
  const ge_dan_yu_zhong = inferLanguage(ping_jie_wen_ben)
  const gui_yi_wen_ben = normalizeText(ping_jie_wen_ben)
  let shi_fou_ying_ping_bi = false
  if (suo_yin.dislikeRules.length) {
    const xiao_xie_wen_ben = ping_jie_wen_ben.toLowerCase()
    for (let i = 0; i < suo_yin.dislikeRules.length; i++) {
      if (xiao_xie_wen_ben.includes(suo_yin.dislikeRules[i])) {
        shi_fou_ying_ping_bi = true
        break
      }
    }
  }
  if (!shi_fou_ying_ping_bi && suo_yin.blockedNormalized.length) {
    for (let i = 0; i < suo_yin.blockedNormalized.length; i++) {
      if (gui_yi_wen_ben.includes(suo_yin.blockedNormalized[i])) {
        shi_fou_ying_ping_bi = true
        break
      }
    }
  }

  if (shi_fou_ying_ping_bi) {
    return { playlist: ge_dan, score: Number.NEGATIVE_INFINITY, hardBlocked: true }
  }

  const ge_shou_pi_pei_fen = ji_suan_yu_chu_li_bao_han_fen(gui_yi_wen_ben, suo_yin.artists)
  const feng_ge_pi_pei_fen = ji_suan_yu_chu_li_bao_han_fen(gui_yi_wen_ben, suo_yin.styles)
  const yu_zhong_pi_pei_fen = ji_suan_yu_chu_li_bao_han_fen(gui_yi_wen_ben, suo_yin.languages)
  const qing_xu_pi_pei_fen = ji_suan_yu_chu_li_bao_han_fen(gui_yi_wen_ben, suo_yin.moods)
  const zhuan_ji_pi_pei_fen = ji_suan_yu_chu_li_bao_han_fen(gui_yi_wen_ben, suo_yin.albums)
  const ci_yuan_pi_pei_fen = ji_suan_yu_chu_li_bao_han_fen(gui_yi_wen_ben, suo_yin.tokens)

  let fu_xiang_ge_shou_kou_fen = 0
  for (let i = 0; i < suo_yin.negativeArtists.length; i++) {
    const [ge_shou_jian, quan_zhong] = suo_yin.negativeArtists[i]
    if (gui_yi_wen_ben.includes(ge_shou_jian)) fu_xiang_ge_shou_kou_fen += quan_zhong * 0.45
  }
  let fu_xiang_feng_ge_kou_fen = 0
  if (ge_dan_feng_ge_lie_biao.length && suo_yin.negativeStyles.length) {
    for (let i = 0; i < suo_yin.negativeStyles.length; i++) {
      const [feng_ge_jian, quan_zhong] = suo_yin.negativeStyles[i]
      if (ge_dan_feng_ge_lie_biao.includes(feng_ge_jian)) fu_xiang_feng_ge_kou_fen += quan_zhong * 0.3
    }
  }

  const feng_ge_chang_jing_jia_fen = ge_dan_feng_ge_lie_biao.some(feng_ge => suo_yin.timeBucketStyles.has(feng_ge)) ? 0.4 : 0
  const yu_zhong_chang_jing_jia_fen = ge_dan_yu_zhong && suo_yin.timeBucketLanguages.has(ge_dan_yu_zhong) ? 0.25 : 0
  const re_du_jia_fen = Math.min(0.8, Math.log1p(Math.max(0, ge_dan.playCount ?? 0)) / 18)

  const zong_he_de_fen =
    ge_shou_pi_pei_fen * 3.2 +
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

  return { playlist: ge_dan, score: zong_he_de_fen, hardBlocked: false }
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
  return ji_suan_ge_dan_xiang_qing_nei_bu(ge_dan, gou_jian_ge_dan_suo_yin(yong_hu_hua_xiang, da_fen_xuan_xiang))
}

// 对歌单列表去重、打分并按创建者多样性约束排序
export function rankPlaylists(
  ge_dan_lie_biao: CanonicalPlaylist[],
  yong_hu_hua_xiang: RecommendationProfile,
  pai_xu_xuan_xiang: PlaylistScoreOptions & { limit?: number } = {},
): CanonicalPlaylist[] {
  const suo_yin = gou_jian_ge_dan_suo_yin(yong_hu_hua_xiang, pai_xu_xuan_xiang)
  const qu_zhong_ying_she = new Map<string, ScoredPlaylist>()
  for (let i = 0; i < ge_dan_lie_biao.length; i++) {
    const ge_dan = ge_dan_lie_biao[i]
    if (!ge_dan?.id || !ge_dan.name) continue
    const wei_yi_jian = `${ge_dan.source}:${ge_dan.id}`
    const da_fen_jie_guo = ji_suan_ge_dan_xiang_qing_nei_bu(ge_dan, suo_yin)
    if (da_fen_jie_guo.hardBlocked) continue
    const yi_you_jie_guo = qu_zhong_ying_she.get(wei_yi_jian)
    if (!yi_you_jie_guo || da_fen_jie_guo.score > yi_you_jie_guo.score) qu_zhong_ying_she.set(wei_yi_jian, da_fen_jie_guo)
  }

  const dai_xuan_lie_biao = [...qu_zhong_ying_she.values()]
    .sort((qian_xiang, hou_xiang) => hou_xiang.score - qian_xiang.score || qian_xiang.playlist.id.localeCompare(hou_xiang.playlist.id))
  const pai_xu_jie_guo: CanonicalPlaylist[] = []
  const zuo_zhe_ji_shu = new Map<string, number>()
  const jie_guo_shang_xian = pai_xu_xuan_xiang.limit ?? dai_xuan_lie_biao.length

  for (let i = 0; i < dai_xuan_lie_biao.length && pai_xu_jie_guo.length < jie_guo_shang_xian; i++) {
    const xuan_zhong_xiang = dai_xuan_lie_biao[i]
    const zuo_zhe_jian = xuan_zhong_xiang.playlist.author ? normalizeText(xuan_zhong_xiang.playlist.author) : ''
    if (zuo_zhe_jian && (zuo_zhe_ji_shu.get(zuo_zhe_jian) ?? 0) >= 2) continue
    pai_xu_jie_guo.push(xuan_zhong_xiang.playlist)
    if (zuo_zhe_jian) zuo_zhe_ji_shu.set(zuo_zhe_jian, (zuo_zhe_ji_shu.get(zuo_zhe_jian) ?? 0) + 1)
  }
  return pai_xu_jie_guo
}

export const rankRecommendedPlaylists = rankPlaylists
export const scorePlaylistCandidate = scorePlaylist
export const rankPlaylistCandidates = rankPlaylists
