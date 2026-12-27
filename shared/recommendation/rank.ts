import { extractTrackFeatures, getTimeBucket, getTrackDedupeKey, mapOfficialTagsToFeatures, normalizeText, splitArtists } from './features'
import type { CandidateContext, CanonicalTrack, RecallChannel, RecommendationProfile, ScoredCandidate, ScoreBreakdown, TimeBucket } from './types'

export interface ScoreOptions {
  now?: number
  timeBucket?: TimeBucket
  dislikeRules?: unknown
  context?: CandidateContext
  isExploration?: boolean
  isNostalgia?: boolean
}

export type RankOptions = ScoreOptions & {
  contexts?: ReadonlyMap<string, CandidateContext>
  explorationIds?: ReadonlySet<string>
  maxResults?: number
}

// 主召回通道优先级顺序（真实相似与真共现绝对优先于歌手直搜）
const tong_dao_you_xian_ji_lie_biao: RecallChannel[] = [
  'similar_song',
  'playlist_cooccurrence',
  'scene_style',
  'nostalgia',
  'item_to_item',
  'album',
  'artist_deep',
  'exploration',
]

// 兜底非有限数值为 0
function an_quan_shu_zhi(shu_zhi: number | undefined): number {
  return Number.isFinite(shu_zhi) ? shu_zhi! : 0
}

// 计算单维度特征在长期或短期画像中的归一化匹配分
function ji_suan_te_zheng_pi_pei_fen(
  ge_qu_te_zheng: ReturnType<typeof extractTrackFeatures>,
  yong_hu_hua_xiang: RecommendationProfile,
  qian_zhui: string,
  shi_fou_duan_qi = false,
  fu_jia_biao_qian?: { styles: string[], moods: string[], languages: string[] },
): number {
  const quan_zhong_yuan = shi_fou_duan_qi ? yong_hu_hua_xiang.shortTerm : yong_hu_hua_xiang.longTerm
  const pi_pei_jian_lie_biao: string[] = []
  if (qian_zhui === 'artist') pi_pei_jian_lie_biao.push(...ge_qu_te_zheng.artists.map(ge_shou => `artist:${ge_shou}`))
  if (qian_zhui === 'style') {
    const quan_bu_feng_ge = [...new Set([...ge_qu_te_zheng.styles, ...(fu_jia_biao_qian?.styles ?? [])])]
    pi_pei_jian_lie_biao.push(...quan_bu_feng_ge.map(feng_ge => `style:${feng_ge}`))
  }
  if (qian_zhui === 'mood') {
    const quan_bu_qing_xu = [...new Set([...ge_qu_te_zheng.moods, ...(fu_jia_biao_qian?.moods ?? [])])]
    pi_pei_jian_lie_biao.push(...quan_bu_qing_xu.map(qing_xu => `mood:${qing_xu}`))
  }
  if (qian_zhui === 'language') {
    const quan_bu_yu_zhong = [...new Set([ge_qu_te_zheng.language, ...(fu_jia_biao_qian?.languages ?? [])].filter(Boolean))]
    pi_pei_jian_lie_biao.push(...quan_bu_yu_zhong.map(yu_zhong => `language:${yu_zhong}`))
  }
  if (qian_zhui === 'album' && ge_qu_te_zheng.album) pi_pei_jian_lie_biao.push(`album:${ge_qu_te_zheng.album}`)
  if (qian_zhui === 'token') pi_pei_jian_lie_biao.push(...ge_qu_te_zheng.tokens.map(ci_yuan => `token:${ci_yuan}`))
  if (!pi_pei_jian_lie_biao.length) return 0
  const ming_zhong_zong_he = pi_pei_jian_lie_biao.reduce((lei_ji, jian) => lei_ji + an_quan_shu_zhi(quan_zhong_yuan[jian]), 0)
  const wei_du_feng_zhi = Math.max(
    ...Object.entries(quan_zhong_yuan)
      .filter(([jian]) => jian.startsWith(`${qian_zhui}:`))
      .map(([, quan_zhong]) => an_quan_shu_zhi(quan_zhong)),
    0,
  )
  return wei_du_feng_zhi ? Math.min(1, ming_zhong_zong_he / wei_du_feng_zhi) : 0
}

// 检查候选歌曲是否命中屏蔽规则
function shi_fou_ming_zhong_ping_bi_gui_ze(hou_xuan_ge_qu: CanonicalTrack, ping_bi_gui_ze: unknown): boolean {
  if (!ping_bi_gui_ze) return false
  const ge_qu_wen_ben = `${hou_xuan_ge_qu.name} ${hou_xuan_ge_qu.singer} ${hou_xuan_ge_qu.albumName ?? ''}`.toLocaleLowerCase()
  const gui_ze_zhi_lie_biao = Array.isArray(ping_bi_gui_ze)
    ? ping_bi_gui_ze
    : typeof ping_bi_gui_ze === 'object'
      ? [...Object.keys(ping_bi_gui_ze as Record<string, unknown>), ...Object.values(ping_bi_gui_ze as Record<string, unknown>)]
      : [ping_bi_gui_ze]
  return gui_ze_zhi_lie_biao.some(gui_ze_zhi => typeof gui_ze_zhi === 'string' && gui_ze_zhi.trim() && ge_qu_wen_ben.includes(gui_ze_zhi.toLocaleLowerCase()))
}

// 提取归一化歌手键列表
function ti_qu_ge_shou_jian_lie_biao(hou_xuan_ge_qu: CanonicalTrack): string[] {
  return splitArtists(hou_xuan_ge_qu.singer).map(normalizeText).filter(Boolean)
}

// 计算非原版偏好惩罚分
function ji_suan_ban_ben_cheng_fa(ge_qu_te_zheng: ReturnType<typeof extractTrackFeatures>, yong_hu_hua_xiang: RecommendationProfile): number {
  const fei_yuan_ban_biao_qian = ge_qu_te_zheng.versionFlags.filter(biao_qian => biao_qian !== 'original')
  if (!fei_yuan_ban_biao_qian.length) return 0
  return fei_yuan_ban_biao_qian.reduce((lei_ji_cheng_fa, biao_qian) => {
    const pian_hao_zhan_bi = yong_hu_hua_xiang.versionPreferences[biao_qian] ?? 0
    if (pian_hao_zhan_bi >= 0.18) return lei_ji_cheng_fa
    return lei_ji_cheng_fa + 1.15 + (0.18 - pian_hao_zhan_bi) * 3
  }, 0)
}

// 计算负向歌手与风格惩罚分
function ji_suan_fu_xiang_cheng_fa(
  hou_xuan_ge_qu: CanonicalTrack,
  ge_qu_te_zheng: ReturnType<typeof extractTrackFeatures>,
  yong_hu_hua_xiang: RecommendationProfile,
): number {
  const ge_shou_fu_fen = ti_qu_ge_shou_jian_lie_biao(hou_xuan_ge_qu).reduce((lei_ji, ge_shou_jian) => lei_ji + (yong_hu_hua_xiang.negativeArtists[ge_shou_jian] ?? 0), 0)
  const feng_ge_fu_fen = ge_qu_te_zheng.styles.reduce((lei_ji, feng_ge_jian) => lei_ji + (yong_hu_hua_xiang.negativeStyles[feng_ge_jian] ?? 0), 0)
  return Math.min(5, ge_shou_fu_fen * 0.42 + feng_ge_fu_fen * 0.28)
}

// 计算近期重复曝光疲劳惩罚分
function ji_suan_pi_lao_cheng_fa(hou_xuan_ge_qu: CanonicalTrack, yong_hu_hua_xiang: RecommendationProfile, dang_qian_shi_jian: number): number {
  const qu_zhong_jian = getTrackDedupeKey(hou_xuan_ge_qu)
  const pu_guang_ji_lu = yong_hu_hua_xiang.recentImpressions[hou_xuan_ge_qu.id] ?? yong_hu_hua_xiang.recentImpressions[qu_zhong_jian]
  if (!pu_guang_ji_lu || pu_guang_ji_lu.count <= 0) return 0
  const pu_guang_jian_ge = Math.max(0, dang_qian_shi_jian - pu_guang_ji_lu.shownAt)
  const shuai_jian_xi_shu = Math.exp(-pu_guang_jian_ge / (36 * 60 * 60 * 1000))
  return Math.min(3, pu_guang_ji_lu.count * 0.42 * shuai_jian_xi_shu)
}

// 决定候选歌曲的主召回通道标签
function jue_ding_zhu_zhao_hui_tong_dao(shang_xia_wen: CandidateContext): RecallChannel {
  for (const tong_dao of tong_dao_you_xian_ji_lie_biao) {
    if (shang_xia_wen.channels.has(tong_dao)) return tong_dao
  }
  return shang_xia_wen.isNostalgia ? 'nostalgia' : shang_xia_wen.isExploration ? 'exploration' : 'scene_style'
}

// 构建默认候选上下文
function gou_jian_mo_ren_shang_xia_wen(da_fen_xuan_xiang: ScoreOptions): CandidateContext {
  return da_fen_xuan_xiang.context ?? {
    hits: 0,
    bestRank: Number.MAX_SAFE_INTEGER,
    channels: new Set<RecallChannel>(),
    cooccurrenceCount: 0,
    cooccurrenceScore: 0,
    cooccurrenceSeedNames: [],
    cooccurrencePlaylistCount: 0,
    sourcePlaylistNames: [],
    similarSeedNames: [],
    similarScore: 0,
    sourceTags: [],
    isSeedArtist: false,
    isNostalgia: Boolean(da_fen_xuan_xiang.isNostalgia),
    isExploration: Boolean(da_fen_xuan_xiang.isExploration),
  }
}

// 对单首候选歌曲进行多维精排打分（同歌手与跨歌手分赛道校准，防止艺人权重垄断）
export function scoreCandidate(hou_xuan_ge_qu: CanonicalTrack, yong_hu_hua_xiang: RecommendationProfile, shang_xia_wen: CandidateContext, da_fen_xuan_xiang?: ScoreOptions): ScoredCandidate
export function scoreCandidate(hou_xuan_ge_qu: CanonicalTrack, yong_hu_hua_xiang: RecommendationProfile, da_fen_xuan_xiang?: ScoreOptions): ScoredCandidate
export function scoreCandidate(
  hou_xuan_ge_qu: CanonicalTrack,
  yong_hu_hua_xiang: RecommendationProfile,
  shang_xia_wen_huo_xuan_xiang: CandidateContext | ScoreOptions = {},
  fu_jia_xuan_xiang: ScoreOptions = {},
): ScoredCandidate {
  const shi_fou_shang_xia_wen = typeof shang_xia_wen_huo_xuan_xiang === 'object' && shang_xia_wen_huo_xuan_xiang !== null && 'channels' in shang_xia_wen_huo_xuan_xiang
  const da_fen_xuan_xiang: ScoreOptions = shi_fou_shang_xia_wen
    ? { ...fu_jia_xuan_xiang, context: shang_xia_wen_huo_xuan_xiang }
    : shang_xia_wen_huo_xuan_xiang
  const hou_xuan_shang_xia_wen = gou_jian_mo_ren_shang_xia_wen(da_fen_xuan_xiang)
  const ge_qu_te_zheng = extractTrackFeatures(hou_xuan_ge_qu)
  const lai_yuan_biao_qian_te_zheng = hou_xuan_shang_xia_wen.sourceTags?.length
    ? mapOfficialTagsToFeatures(hou_xuan_shang_xia_wen.sourceTags)
    : undefined
  const shi_fou_ying_ping_bi =
    yong_hu_hua_xiang.blockedTrackIds.includes(hou_xuan_ge_qu.id) ||
    yong_hu_hua_xiang.dislikedTrackIds.includes(hou_xuan_ge_qu.id) ||
    shi_fou_ming_zhong_ping_bi_gui_ze(hou_xuan_ge_qu, da_fen_xuan_xiang.dislikeRules)
  const dang_qian_shi_jian = da_fen_xuan_xiang.now ?? Date.now()
  const dang_qian_shi_jian_duan = da_fen_xuan_xiang.timeBucket ?? getTimeBucket(dang_qian_shi_jian)
  const shi_duan_hua_xiang = yong_hu_hua_xiang.timeBuckets[dang_qian_shi_jian_duan]

  const zhong_zi_ge_shou_ji_he = new Set(
    yong_hu_hua_xiang.seedArtistKeys ?? yong_hu_hua_xiang.artists.map(ge_shou => normalizeText(ge_shou.name)).filter(Boolean),
  )
  const shi_fou_zhong_zi_ge_shou = Boolean(hou_xuan_shang_xia_wen.isSeedArtist) || ge_qu_te_zheng.artists.some(jian => zhong_zi_ge_shou_ji_he.has(jian))
  hou_xuan_shang_xia_wen.isSeedArtist = shi_fou_zhong_zi_ge_shou

  const chang_qi_feng_ge = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'style', false, lai_yuan_biao_qian_te_zheng)
  const chang_qi_qing_xu = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'mood', false, lai_yuan_biao_qian_te_zheng)
  const chang_qi_yu_zhong = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'language', false, lai_yuan_biao_qian_te_zheng)
  const chang_qi_zhuan_ji = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'album')
  const chang_qi_ci_yuan = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'token')
  const chang_qi_ge_shou = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'artist')

  const duan_qi_feng_ge = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'style', true, lai_yuan_biao_qian_te_zheng)
  const duan_qi_qing_xu = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'mood', true, lai_yuan_biao_qian_te_zheng)
  const duan_qi_yu_zhong = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'language', true, lai_yuan_biao_qian_te_zheng)
  const duan_qi_ci_yuan = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'token', true)
  const duan_qi_ge_shou = ji_suan_te_zheng_pi_pei_fen(ge_qu_te_zheng, yong_hu_hua_xiang, 'artist', true)

  // 分赛道归一化：跨歌手按风格/情绪/语种/词元满分归一化，不因 artist=0 损失 35% 基准分；
  // 同歌手适度约束 artist 权重，并在少历史下阻尼防止“听一首歌全推该歌手”。
  const ge_shou_zu_ni = yong_hu_hua_xiang.isSparseHistory ? 0.55 : 0.78
  const chang_qi_pi_pei_du = shi_fou_zhong_zi_ge_shou
    ? Math.min(1, chang_qi_ge_shou * 0.24 * ge_shou_zu_ni + chang_qi_feng_ge * 0.3 + chang_qi_qing_xu * 0.16 + chang_qi_yu_zhong * 0.18 + chang_qi_zhuan_ji * 0.06 + chang_qi_ci_yuan * 0.06)
    : Math.min(1, chang_qi_feng_ge * 0.44 + chang_qi_qing_xu * 0.22 + chang_qi_yu_zhong * 0.26 + chang_qi_ci_yuan * 0.08)

  const duan_qi_pi_pei_du = shi_fou_zhong_zi_ge_shou
    ? Math.min(1, duan_qi_ge_shou * 0.22 * ge_shou_zu_ni + duan_qi_feng_ge * 0.32 + duan_qi_qing_xu * 0.18 + duan_qi_yu_zhong * 0.2 + duan_qi_ci_yuan * 0.08)
    : Math.min(1, duan_qi_feng_ge * 0.44 + duan_qi_qing_xu * 0.24 + duan_qi_yu_zhong * 0.24 + duan_qi_ci_yuan * 0.08)

  const quan_bu_feng_ge = [...new Set([...ge_qu_te_zheng.styles, ...(lai_yuan_biao_qian_te_zheng?.styles ?? [])])]
  const quan_bu_qing_xu = [...new Set([...ge_qu_te_zheng.moods, ...(lai_yuan_biao_qian_te_zheng?.moods ?? [])])]
  const quan_bu_yu_zhong = [...new Set([ge_qu_te_zheng.language, ...(lai_yuan_biao_qian_te_zheng?.languages ?? [])].filter(Boolean))]
  const shi_duan_chang_jing_du = Math.min(
    1,
    (shi_duan_hua_xiang.topStyles.some(feng_ge => quan_bu_feng_ge.includes(feng_ge)) ? 0.42 : 0) +
    (shi_duan_hua_xiang.topLanguages.some(yu_zhong => quan_bu_yu_zhong.includes(yu_zhong)) ? 0.28 : 0) +
    (shi_duan_hua_xiang.topMoods.some(qing_xu => quan_bu_qing_xu.includes(qing_xu)) ? 0.3 : 0),
  )

  const zhen_xiang_si_du = Math.min(
    1.6,
    an_quan_shu_zhi(hou_xuan_shang_xia_wen.similarScore) * 0.72 +
    Math.min(1, (hou_xuan_shang_xia_wen.similarSeedNames?.length ?? 0) / 2) * 0.35,
  )
  const ge_dan_gong_xian_du = Math.min(
    1.5,
    an_quan_shu_zhi(hou_xuan_shang_xia_wen.cooccurrenceScore) / 6.5 + Math.min(1, hou_xuan_shang_xia_wen.cooccurrenceCount / 3) * 0.48,
  )
  const zhao_hui_xian_yan_du = Math.min(
    1,
    Math.min(1, hou_xuan_shang_xia_wen.hits / 3) * 0.45 +
    Math.min(1, hou_xuan_shang_xia_wen.channels.size / 3) * 0.35 +
    (hou_xuan_shang_xia_wen.bestRank < Number.MAX_SAFE_INTEGER ? Math.max(0, 1 - hou_xuan_shang_xia_wen.bestRank / 20) * 0.2 : 0),
  )

  const shi_fou_tan_suo = Boolean(da_fen_xuan_xiang.isExploration ?? hou_xuan_shang_xia_wen.isExploration)
  const shi_fou_huai_jiu = Boolean(da_fen_xuan_xiang.isNostalgia ?? hou_xuan_shang_xia_wen.isNostalgia)
  const tan_suo_jia_cheng = shi_fou_tan_suo ? Math.max(0.15, yong_hu_hua_xiang.explorationRate) * (yong_hu_hua_xiang.isColdStart ? 3 : 2.2) : 0

  const fen_shu_ming_xi: ScoreBreakdown = {
    longTerm: chang_qi_pi_pei_du * 3.5,
    shortTerm: duan_qi_pi_pei_du * 2.9,
    similarSong: zhen_xiang_si_du * 3.6,
    cooccurrence: ge_dan_gong_xian_du * 2.35,
    timeScene: shi_duan_chang_jing_du * 1.85,
    recallPrior: zhao_hui_xian_yan_du * 1.35,
    versionPenalty: ji_suan_ban_ben_cheng_fa(ge_qu_te_zheng, yong_hu_hua_xiang),
    negativePenalty: ji_suan_fu_xiang_cheng_fa(hou_xuan_ge_qu, ge_qu_te_zheng, yong_hu_hua_xiang),
    fatiguePenalty: ji_suan_pi_lao_cheng_fa(hou_xuan_ge_qu, yong_hu_hua_xiang, dang_qian_shi_jian),
    explorationBoost: tan_suo_jia_cheng,
    total: 0,
  }
  fen_shu_ming_xi.total = shi_fou_ying_ping_bi
    ? Number.NEGATIVE_INFINITY
    : fen_shu_ming_xi.longTerm +
      fen_shu_ming_xi.shortTerm +
      (fen_shu_ming_xi.similarSong ?? 0) +
      fen_shu_ming_xi.cooccurrence +
      fen_shu_ming_xi.timeScene +
      fen_shu_ming_xi.recallPrior +
      fen_shu_ming_xi.explorationBoost -
      fen_shu_ming_xi.versionPenalty -
      fen_shu_ming_xi.negativePenalty -
      fen_shu_ming_xi.fatiguePenalty

  return {
    track: hou_xuan_ge_qu,
    score: fen_shu_ming_xi.total,
    breakdown: fen_shu_ming_xi,
    context: hou_xuan_shang_xia_wen,
    primaryChannel: jue_ding_zhu_zhao_hui_tong_dao(hou_xuan_shang_xia_wen),
    isExploration: shi_fou_tan_suo,
    isNostalgia: shi_fou_huai_jiu,
  }
}

// 批量打分并按精排得分降序排列候选歌曲
export function rankCandidates(hou_xuan_ge_qu_lie_biao: CanonicalTrack[], yong_hu_hua_xiang: RecommendationProfile, pai_xu_xuan_xiang?: RankOptions, shang_xia_wen_ying_she?: ReadonlyMap<string, CandidateContext>): ScoredCandidate[]
export function rankCandidates(hou_xuan_ge_qu_lie_biao: CanonicalTrack[], yong_hu_hua_xiang: RecommendationProfile, tan_suo_id_ji_he?: ReadonlySet<string>, shang_xia_wen_ying_she?: ReadonlyMap<string, CandidateContext>): ScoredCandidate[]
export function rankCandidates(hou_xuan_ge_qu_lie_biao: CanonicalTrack[], yong_hu_hua_xiang: RecommendationProfile, shang_xia_wen_ying_she?: ReadonlyMap<string, CandidateContext>): ScoredCandidate[]
export function rankCandidates(
  hou_xuan_ge_qu_lie_biao: CanonicalTrack[],
  yong_hu_hua_xiang: RecommendationProfile,
  xuan_xiang_huo_tan_suo: RankOptions | ReadonlySet<string> | ReadonlyMap<string, CandidateContext> = {},
  chuan_ru_shang_xia_wen?: ReadonlyMap<string, CandidateContext>,
): ScoredCandidate[] {
  const pai_xu_xuan_xiang: RankOptions = xuan_xiang_huo_tan_suo instanceof Map
    ? { contexts: xuan_xiang_huo_tan_suo }
    : xuan_xiang_huo_tan_suo instanceof Set
      ? { explorationIds: xuan_xiang_huo_tan_suo, contexts: chuan_ru_shang_xia_wen }
      : { ...(xuan_xiang_huo_tan_suo as RankOptions), contexts: chuan_ru_shang_xia_wen ?? (xuan_xiang_huo_tan_suo as RankOptions).contexts }

  const yi_da_fen_lie_biao = hou_xuan_ge_qu_lie_biao.map(ge_qu => {
    const qu_zhong_jian = getTrackDedupeKey(ge_qu)
    const hou_xuan_shang_xia_wen = pai_xu_xuan_xiang.contexts?.get(qu_zhong_jian) ?? pai_xu_xuan_xiang.contexts?.get(ge_qu.id)
    const shi_fou_tan_suo = pai_xu_xuan_xiang.explorationIds?.has(ge_qu.id) ?? hou_xuan_shang_xia_wen?.isExploration
    return scoreCandidate(ge_qu, yong_hu_hua_xiang, { ...pai_xu_xuan_xiang, context: hou_xuan_shang_xia_wen, isExploration: shi_fou_tan_suo })
  }).filter(hou_xuan_xiang => Number.isFinite(hou_xuan_xiang.score))

  yi_da_fen_lie_biao.sort((qian_xiang, hou_xiang) => hou_xiang.score - qian_xiang.score || qian_xiang.track.id.localeCompare(hou_xiang.track.id))
  return pai_xu_xuan_xiang.maxResults ? yi_da_fen_lie_biao.slice(0, pai_xu_xuan_xiang.maxResults) : yi_da_fen_lie_biao
}

export const scoreRecommendedCandidate = scoreCandidate
export const rankRecommendedCandidates = rankCandidates
