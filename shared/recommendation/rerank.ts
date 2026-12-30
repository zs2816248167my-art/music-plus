import { computeCachedTrackSimilarity, getCachedTrackFeatures, getModePolicy, normalizeText, type CachedTrackFeatures } from './features'
import { rankCandidates } from './rank'
import type { CanonicalTrack, RecommendationMode, RecommendationProfile, ScoredCandidate } from './types'

export interface RerankOptions {
  limit?: number
  daily?: boolean
  mode?: RecommendationMode
  explorationRate?: number
  mmrLambda?: number
  nostalgiaTarget?: number
  seedArtistKeys?: string[]
  isSparseHistory?: boolean
  minArtistGap?: number
  maxSeedArtistCount?: number
  maxSameArtist?: number
}

interface PreparedRerankItem {
  candidate: ScoredCandidate
  features: CachedTrackFeatures
  artists: string[]
  album: string
  primaryStyle: string
  isSeedArtist: boolean
  isCrossArtistSimilar: boolean
  picked: boolean
  recentSims: Float64Array
  syncedPickedCount: number
}

// 按歌曲去重键保留最高分候选
function qu_zhong_hou_xuan_lie_biao(hou_xuan_lie_biao: ScoredCandidate[]): ScoredCandidate[] {
  const zui_you_ying_she = new Map<string, ScoredCandidate>()
  for (let i = 0; i < hou_xuan_lie_biao.length; i++) {
    const hou_xuan_xiang = hou_xuan_lie_biao[i]
    const qu_zhong_jian = getCachedTrackFeatures(hou_xuan_xiang.track).dedupeKey
    const yi_you_xiang = zui_you_ying_she.get(qu_zhong_jian)
    if (!yi_you_xiang || hou_xuan_xiang.score > yi_you_xiang.score) {
      zui_you_ying_she.set(qu_zhong_jian, hou_xuan_xiang)
    }
  }
  return [...zui_you_ying_she.values()]
}

// 检查预计算候选是否违反歌手上限、种子歌手硬配额、间距与连续风格打散约束（零正则与零分配）
function shi_fou_wei_fan_da_san_yue_shu(
  xiang: PreparedRerankItem,
  yi_xuan_lie_biao: PreparedRerankItem[],
  ge_shou_ji_shu: Map<string, number>,
  zhuan_ji_ji_shu: Map<string, number>,
  you_zhong_zi_ge_shou: boolean,
  zhong_zi_ge_shou_yi_xuan_shu: number,
  yue_shu: {
    maxSameArtist: number
    maxSeedArtistCount: number
    minArtistGap: number
    fang_song_zhuan_ji_he_feng_ge: boolean
  },
): boolean {
  const ge_shou_jian_lie_biao = xiang.artists
  // 铁律：任何放宽阶段都不得突破种子歌手总量硬上限和单歌手上限
  if (xiang.isSeedArtist && zhong_zi_ge_shou_yi_xuan_shu >= yue_shu.maxSeedArtistCount) return true
  for (let i = 0; i < ge_shou_jian_lie_biao.length; i++) {
    if ((ge_shou_ji_shu.get(ge_shou_jian_lie_biao[i]) ?? 0) >= yue_shu.maxSameArtist) return true
  }
  // 前 3 首位最多允许 1 首种子歌手，避免首屏被同一歌手占领
  if (yi_xuan_lie_biao.length < 3 && xiang.isSeedArtist && zhong_zi_ge_shou_yi_xuan_shu >= 1 && you_zhong_zi_ge_shou) {
    return true
  }

  const jian_ju = Math.max(1, Number.isFinite(yue_shu.minArtistGap) ? Math.trunc(yue_shu.minArtistGap) : 1)
  const qi_shi = Math.max(0, yi_xuan_lie_biao.length - jian_ju)
  for (let i = qi_shi; i < yi_xuan_lie_biao.length; i++) {
    const yi_xuan_ge_shou = yi_xuan_lie_biao[i].features.artistSet
    for (let j = 0; j < ge_shou_jian_lie_biao.length; j++) {
      if (yi_xuan_ge_shou.has(ge_shou_jian_lie_biao[j])) return true
    }
  }

  if (!yue_shu.fang_song_zhuan_ji_he_feng_ge) {
    if (xiang.album && (zhuan_ji_ji_shu.get(xiang.album) ?? 0) >= 2) return true
    if (xiang.primaryStyle && yi_xuan_lie_biao.length >= 3) {
      const chang_du = yi_xuan_lie_biao.length
      if (
        yi_xuan_lie_biao[chang_du - 1].primaryStyle === xiang.primaryStyle &&
        yi_xuan_lie_biao[chang_du - 2].primaryStyle === xiang.primaryStyle &&
        yi_xuan_lie_biao[chang_du - 3].primaryStyle === xiang.primaryStyle
      ) {
        return true
      }
    }
  }
  return false
}

// 计算最大边界相关性（MMR）重排得分（滑动窗口惰性缓存，同一候选对同一已选曲目绝不重复计算）
function ji_suan_mmr_de_fen(xiang: PreparedRerankItem, yi_xuan_lie_biao: PreparedRerankItem[], ping_heng_xi_shu: number): number {
  const chang_du = yi_xuan_lie_biao.length
  if (!chang_du) return xiang.candidate.score
  const qi_shi = Math.max(0, chang_du - 8)
  if (xiang.syncedPickedCount < chang_du) {
    const bu_suan_qi_shi = Math.max(xiang.syncedPickedCount, qi_shi)
    for (let i = bu_suan_qi_shi; i < chang_du; i++) {
      xiang.recentSims[i & 7] = computeCachedTrackSimilarity(xiang.features, yi_xuan_lie_biao[i].features)
    }
    xiang.syncedPickedCount = chang_du
  }
  let zui_da_xiang_si_du = 0
  for (let i = qi_shi; i < chang_du; i++) {
    const xiang_si_du = xiang.recentSims[i & 7]
    if (xiang_si_du > zui_da_xiang_si_du) zui_da_xiang_si_du = xiang_si_du
  }
  return xiang.candidate.score * ping_heng_xi_shu - zui_da_xiang_si_du * (1 - ping_heng_xi_shu) * 3
}

type CandidateFilter = (xiang: PreparedRerankItem) => boolean
const quan_bu_tong_guo: CandidateFilter = () => true

// 按推荐位次与三档模式槽位配额挑选当前候选子池判定函数（零临时数组克隆）
function xuan_ze_dang_qian_guo_lv_qi(
  zhun_bei_lie_biao: PreparedRerankItem[],
  yi_xuan_lie_biao: PreparedRerankItem[],
  chong_pai_xuan_xiang: RerankOptions,
  mo_shi_ce_lve: ReturnType<typeof getModePolicy>,
  sheng_yu_tan_suo_shu: number,
  sheng_yu_huai_jiu_shu: number,
  yi_xuan_tan_suo_shu: number,
  yi_xuan_huai_jiu_shu: number,
  yi_xuan_kua_ge_shou_xiang_si: number,
): CandidateFilter {
  const jie_guo_shang_xian = chong_pai_xuan_xiang.limit ?? 30
  const tan_suo_bi_li = Math.min(0.5, Math.max(0, chong_pai_xuan_xiang.explorationRate ?? mo_shi_ce_lve.explorationRate))
  const mu_biao_tan_suo_shu = Math.min(sheng_yu_tan_suo_shu, Math.ceil(jie_guo_shang_xian * tan_suo_bi_li))
  const mu_biao_huai_jiu_shu = Math.min(chong_pai_xuan_xiang.nostalgiaTarget ?? 2, sheng_yu_huai_jiu_shu)
  const mu_biao_kua_ge_shou_xiang_si = Math.round(jie_guo_shang_xian * mo_shi_ce_lve.dailyRatios.similar)
  const dang_qian_wei_zhi = yi_xuan_lie_biao.length
  const tan_suo_bu_chang = Math.max(3, Math.floor(jie_guo_shang_xian / Math.max(1, mu_biao_tan_suo_shu)))

  const xu_yao_huai_jiu = dang_qian_wei_zhi >= 6 && yi_xuan_huai_jiu_shu < mu_biao_huai_jiu_shu && (dang_qian_wei_zhi === 7 || dang_qian_wei_zhi === 17)
  const xu_yao_tan_suo =
    dang_qian_wei_zhi >= 3 &&
    yi_xuan_tan_suo_shu < mu_biao_tan_suo_shu &&
    (dang_qian_wei_zhi === 3 || (dang_qian_wei_zhi > 3 && dang_qian_wei_zhi % tan_suo_bu_chang === 0))

  if (xu_yao_huai_jiu && sheng_yu_huai_jiu_shu > 0) return xiang => xiang.candidate.isNostalgia
  if (xu_yao_tan_suo && sheng_yu_tan_suo_shu > 0) return xiang => xiang.candidate.isExploration

  const cun_zai_fu_he = (pan_ding: CandidateFilter) => {
    for (let i = 0; i < zhun_bei_lie_biao.length; i++) {
      const xiang = zhun_bei_lie_biao[i]
      if (!xiang.picked && pan_ding(xiang)) return true
    }
    return false
  }

  // 前 3 首位优先展示非探索的强相关歌曲（跨歌手真相似优先，避免首位被冷门探索占领）
  if (dang_qian_wei_zhi < 3) {
    const kua_ge_shou_fei_tan_suo: CandidateFilter = xiang => !xiang.candidate.isExploration && !xiang.candidate.isNostalgia && xiang.isCrossArtistSimilar
    if ((dang_qian_wei_zhi === 0 || dang_qian_wei_zhi === 1) && cun_zai_fu_he(kua_ge_shou_fei_tan_suo)) return kua_ge_shou_fei_tan_suo
    const fei_tan_suo: CandidateFilter = xiang => !xiang.candidate.isExploration && !xiang.candidate.isNostalgia
    if (cun_zai_fu_he(fei_tan_suo)) return fei_tan_suo
  }

  // 常规槽位优先保障跨歌手真相似/真共现配额
  if (yi_xuan_kua_ge_shou_xiang_si < mu_biao_kua_ge_shou_xiang_si && dang_qian_wei_zhi % 2 === 0) {
    const kua_ge_shou: CandidateFilter = xiang => xiang.isCrossArtistSimilar
    if (cun_zai_fu_he(kua_ge_shou)) return kua_ge_shou
  }

  // 场景/风格扩展优先槽位
  if (dang_qian_wei_zhi % 4 === 1) {
    const chang_jing: CandidateFilter = xiang => xiang.candidate.primaryChannel === 'scene_style' && !xiang.isSeedArtist
    if (cun_zai_fu_he(chang_jing)) return chang_jing
  }

  return quan_bu_tong_guo
}

// 基于三档模式配额、种子歌手硬上限与 MMR 多样性对精排结果进行重排
export function rerankCandidates(hou_xuan_lie_biao: ScoredCandidate[], chong_pai_xuan_xiang?: RerankOptions): ScoredCandidate[]
export function rerankCandidates(hou_xuan_lie_biao: CanonicalTrack[], yong_hu_hua_xiang: RecommendationProfile, chong_pai_xuan_xiang?: RerankOptions): ScoredCandidate[]
export function rerankCandidates(
  hou_xuan_lie_biao: ScoredCandidate[] | CanonicalTrack[],
  xuan_xiang_huo_hua_xiang: RerankOptions | RecommendationProfile = {},
  fu_jia_xuan_xiang: RerankOptions = {},
): ScoredCandidate[] {
  if (hou_xuan_lie_biao.length && !('breakdown' in hou_xuan_lie_biao[0])) {
    const hua_xiang = xuan_xiang_huo_hua_xiang as RecommendationProfile
    return rerankCandidates(rankCandidates(hou_xuan_lie_biao as CanonicalTrack[], hua_xiang), {
      seedArtistKeys: hua_xiang.seedArtistKeys,
      isSparseHistory: hua_xiang.isSparseHistory,
      ...fu_jia_xuan_xiang,
    })
  }
  const chong_pai_xuan_xiang = xuan_xiang_huo_hua_xiang as RerankOptions
  const jie_guo_shang_xian = chong_pai_xuan_xiang.limit ?? 30
  const mo_shi_ce_lve = getModePolicy(chong_pai_xuan_xiang.mode ?? 'balanced', Boolean(chong_pai_xuan_xiang.isSparseHistory))
  const ping_heng_xi_shu = Math.min(1, Math.max(0, chong_pai_xuan_xiang.mmrLambda ?? 0.8))
  const zhong_zi_ge_shou_ji_he = new Set((chong_pai_xuan_xiang.seedArtistKeys ?? []).map(normalizeText).filter(Boolean))
  const you_zhong_zi_ge_shou = zhong_zi_ge_shou_ji_he.size > 0
  const dan_ge_shou_shang_xian = chong_pai_xuan_xiang.maxSameArtist ?? mo_shi_ce_lve.maxSameArtist
  const zhong_zi_ge_shou_shang_xian = chong_pai_xuan_xiang.maxSeedArtistCount ??
    (you_zhong_zi_ge_shou
      ? Math.max(1, Math.floor(jie_guo_shang_xian * mo_shi_ce_lve.seedArtistMaxRatio))
      : jie_guo_shang_xian)
  const zui_xiao_ge_shou_jian_ju = chong_pai_xuan_xiang.minArtistGap ?? mo_shi_ce_lve.minArtistGap

  const qu_zhong_hou = qu_zhong_hou_xuan_lie_biao(hou_xuan_lie_biao as ScoredCandidate[])
    .sort((qian_xiang, hou_xiang) => hou_xiang.score - qian_xiang.score || qian_xiang.track.id.localeCompare(hou_xiang.track.id))

  let sheng_yu_tan_suo_shu = 0
  let sheng_yu_huai_jiu_shu = 0
  const zhun_bei_lie_biao: PreparedRerankItem[] = qu_zhong_hou.map(hou_xuan_xiang => {
    const te_zheng = getCachedTrackFeatures(hou_xuan_xiang.track)
    const shi_zhong_zi = you_zhong_zi_ge_shou && (
      Boolean(hou_xuan_xiang.context.isSeedArtist) ||
      te_zheng.artists.some(jian => zhong_zi_ge_shou_ji_he.has(jian))
    )
    const shi_kua_ge_shou_xiang_si = !shi_zhong_zi && (
      hou_xuan_xiang.primaryChannel === 'similar_song' ||
      hou_xuan_xiang.primaryChannel === 'playlist_cooccurrence' ||
      hou_xuan_xiang.context.channels.has('similar_song') ||
      hou_xuan_xiang.context.channels.has('playlist_cooccurrence')
    )
    if (hou_xuan_xiang.isExploration) sheng_yu_tan_suo_shu += 1
    if (hou_xuan_xiang.isNostalgia) sheng_yu_huai_jiu_shu += 1
    return {
      candidate: hou_xuan_xiang,
      features: te_zheng,
      artists: te_zheng.artists,
      album: te_zheng.album,
      primaryStyle: te_zheng.styles[0] ?? '',
      isSeedArtist: shi_zhong_zi,
      isCrossArtistSimilar: shi_kua_ge_shou_xiang_si,
      picked: false,
      recentSims: new Float64Array(8),
      syncedPickedCount: 0,
    }
  })

  const yi_xuan_lie_biao: PreparedRerankItem[] = []
  const ge_shou_ji_shu = new Map<string, number>()
  const zhuan_ji_ji_shu = new Map<string, number>()
  let zhong_zi_ge_shou_yi_xuan_shu = 0
  let yi_xuan_tan_suo_shu = 0
  let yi_xuan_huai_jiu_shu = 0
  let yi_xuan_kua_ge_shou_xiang_si = 0
  let sheng_yu_shu = zhun_bei_lie_biao.length

  const tiao_xuan_yi_shou = (
    guo_lv_qi: CandidateFilter,
    zui_xiao_ge_shou_jian_ju_2: number,
    fang_ge_qu_zhuan_ji_he_feng_ge: boolean,
  ): PreparedRerankItem | null => {
    let zui_jia_xiang: PreparedRerankItem | null = null
    let zui_jia_de_fen = Number.NEGATIVE_INFINITY
    const yue_shu = {
      maxSameArtist: dan_ge_shou_shang_xian,
      maxSeedArtistCount: zhong_zi_ge_shou_shang_xian,
      minArtistGap: zui_xiao_ge_shou_jian_ju_2,
      fang_song_zhuan_ji_he_feng_ge: fang_ge_qu_zhuan_ji_he_feng_ge,
    }
    for (let i = 0; i < zhun_bei_lie_biao.length; i++) {
      const xiang = zhun_bei_lie_biao[i]
      if (xiang.picked || !guo_lv_qi(xiang)) continue
      if (shi_fou_wei_fan_da_san_yue_shu(xiang, yi_xuan_lie_biao, ge_shou_ji_shu, zhuan_ji_ji_shu, you_zhong_zi_ge_shou, zhong_zi_ge_shou_yi_xuan_shu, yue_shu)) continue
      const mmr_de_fen = ji_suan_mmr_de_fen(xiang, yi_xuan_lie_biao, ping_heng_xi_shu)
      if (mmr_de_fen > zui_jia_de_fen) {
        zui_jia_de_fen = mmr_de_fen
        zui_jia_xiang = xiang
      }
    }
    return zui_jia_xiang
  }

  const fei_zhong_zi_guo_lv: CandidateFilter = xiang => !xiang.isSeedArtist

  while (sheng_yu_shu > 0 && yi_xuan_lie_biao.length < jie_guo_shang_xian) {
    const dang_qian_guo_lv = xuan_ze_dang_qian_guo_lv_qi(
      zhun_bei_lie_biao,
      yi_xuan_lie_biao,
      chong_pai_xuan_xiang,
      mo_shi_ce_lve,
      sheng_yu_tan_suo_shu,
      sheng_yu_huai_jiu_shu,
      yi_xuan_tan_suo_shu,
      yi_xuan_huai_jiu_shu,
      yi_xuan_kua_ge_shou_xiang_si,
    )
    let xuan_zhong_xiang = tiao_xuan_yi_shou(dang_qian_guo_lv, zui_xiao_ge_shou_jian_ju, false)
    if (!xuan_zhong_xiang && dang_qian_guo_lv !== quan_bu_tong_guo) {
      xuan_zhong_xiang = tiao_xuan_yi_shou(quan_bu_tong_guo, zui_xiao_ge_shou_jian_ju, false)
    }
    // 候选池紧张时：仅对非种子歌手逐步放宽间距至 1 及放宽专辑/风格连续约束，绝不突破种子歌手总量硬上限
    if (!xuan_zhong_xiang) {
      xuan_zhong_xiang = tiao_xuan_yi_shou(fei_zhong_zi_guo_lv, 1, true)
    }
    if (!xuan_zhong_xiang) {
      xuan_zhong_xiang = tiao_xuan_yi_shou(quan_bu_tong_guo, 1, true)
    }
    if (!xuan_zhong_xiang) break

    xuan_zhong_xiang.picked = true
    sheng_yu_shu -= 1
    if (xuan_zhong_xiang.candidate.isExploration) {
      sheng_yu_tan_suo_shu -= 1
      yi_xuan_tan_suo_shu += 1
    }
    if (xuan_zhong_xiang.candidate.isNostalgia) {
      sheng_yu_huai_jiu_shu -= 1
      yi_xuan_huai_jiu_shu += 1
    }
    if (xuan_zhong_xiang.isCrossArtistSimilar) yi_xuan_kua_ge_shou_xiang_si += 1
    if (xuan_zhong_xiang.isSeedArtist) zhong_zi_ge_shou_yi_xuan_shu += 1
    yi_xuan_lie_biao.push(xuan_zhong_xiang)

    for (let i = 0; i < xuan_zhong_xiang.artists.length; i++) {
      const ge_shou_jian = xuan_zhong_xiang.artists[i]
      ge_shou_ji_shu.set(ge_shou_jian, (ge_shou_ji_shu.get(ge_shou_jian) ?? 0) + 1)
    }
    if (xuan_zhong_xiang.album) zhuan_ji_ji_shu.set(xuan_zhong_xiang.album, (zhuan_ji_ji_shu.get(xuan_zhong_xiang.album) ?? 0) + 1)
  }
  return yi_xuan_lie_biao.map(xiang => xiang.candidate)
}

// 兼容已打分候选或原始歌曲列表的重排入口
export function rerankTracks(
  ge_qu_lie_biao: ScoredCandidate[] | CanonicalTrack[],
  yong_hu_hua_xiang?: RecommendationProfile,
  chong_pai_xuan_xiang: RerankOptions = {},
): ScoredCandidate[] {
  if (!ge_qu_lie_biao.length || 'breakdown' in ge_qu_lie_biao[0]) {
    return rerankCandidates(ge_qu_lie_biao as ScoredCandidate[], chong_pai_xuan_xiang)
  }
  if (!yong_hu_hua_xiang) return []
  return rerankCandidates(rankCandidates(ge_qu_lie_biao as CanonicalTrack[], yong_hu_hua_xiang), {
    seedArtistKeys: yong_hu_hua_xiang.seedArtistKeys,
    isSparseHistory: yong_hu_hua_xiang.isSparseHistory,
    ...chong_pai_xuan_xiang,
  })
}

export const rerankDailyCandidates = (hou_xuan_lie_biao: ScoredCandidate[], chong_pai_xuan_xiang: RerankOptions = {}) =>
  rerankCandidates(hou_xuan_lie_biao, { daily: true, limit: 30, ...chong_pai_xuan_xiang })
export const dedupeCandidates = qu_zhong_hou_xuan_lie_biao
export const rerankRecommendations = rerankCandidates
export const rerankDaily = rerankDailyCandidates
