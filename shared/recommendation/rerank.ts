import { computeTrackSimilarity, extractTrackFeatures, getModePolicy, getTrackDedupeKey, normalizeText, splitArtists } from './features'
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

// 提取候选歌曲的所有归一化歌手键
function huo_qu_ge_shou_jian_lie_biao(hou_xuan_xiang: ScoredCandidate): string[] {
  return splitArtists(hou_xuan_xiang.track.singer).map(normalizeText).filter(Boolean)
}

// 提取候选歌曲的归一化专辑键
function huo_qu_zhuan_ji_jian(hou_xuan_xiang: ScoredCandidate): string {
  return normalizeText(hou_xuan_xiang.track.albumName)
}

// 提取候选歌曲的首要音乐风格键
function huo_qu_zhu_feng_ge_jian(hou_xuan_xiang: ScoredCandidate): string {
  return extractTrackFeatures(hou_xuan_xiang.track).styles[0] ?? ''
}

// 按歌曲去重键保留最高分候选
function qu_zhong_hou_xuan_lie_biao(hou_xuan_lie_biao: ScoredCandidate[]): ScoredCandidate[] {
  const zui_you_ying_she = new Map<string, ScoredCandidate>()
  for (const hou_xuan_xiang of hou_xuan_lie_biao) {
    const qu_zhong_jian = getTrackDedupeKey(hou_xuan_xiang.track)
    const yi_you_xiang = zui_you_ying_she.get(qu_zhong_jian)
    if (!yi_you_xiang || hou_xuan_xiang.score > yi_you_xiang.score) {
      zui_you_ying_she.set(qu_zhong_jian, hou_xuan_xiang)
    }
  }
  return [...zui_you_ying_she.values()]
}

function shi_fou_zhong_zi_ge_shou_hou_xuan(hou_xuan_xiang: ScoredCandidate, zhong_zi_ge_shou_ji_he: ReadonlySet<string>): boolean {
  if (!zhong_zi_ge_shou_ji_he.size) return false
  return Boolean(hou_xuan_xiang.context.isSeedArtist) || huo_qu_ge_shou_jian_lie_biao(hou_xuan_xiang).some(jian => zhong_zi_ge_shou_ji_he.has(jian))
}

function shi_fou_kua_ge_shou_xiang_si(hou_xuan_xiang: ScoredCandidate, zhong_zi_ge_shou_ji_he: ReadonlySet<string>): boolean {
  if (shi_fou_zhong_zi_ge_shou_hou_xuan(hou_xuan_xiang, zhong_zi_ge_shou_ji_he)) return false
  return (
    hou_xuan_xiang.primaryChannel === 'similar_song' ||
    hou_xuan_xiang.primaryChannel === 'playlist_cooccurrence' ||
    hou_xuan_xiang.context.channels.has('similar_song') ||
    hou_xuan_xiang.context.channels.has('playlist_cooccurrence')
  )
}

// 检查候选是否违反歌手上限、种子歌手硬配额、间距与连续风格打散约束
function shi_fou_wei_fan_da_san_yue_shu(
  hou_xuan_xiang: ScoredCandidate,
  yi_xuan_lie_biao: ScoredCandidate[],
  ge_shou_ji_shu: Map<string, number>,
  zhuan_ji_ji_shu: Map<string, number>,
  zhong_zi_ge_shou_ji_he: ReadonlySet<string>,
  zhong_zi_ge_shou_yi_xuan_shu: number,
  yue_shu: {
    maxSameArtist: number
    maxSeedArtistCount: number
    minArtistGap: number
    fang_song_zhuan_ji_he_feng_ge: boolean
  },
): boolean {
  const ge_shou_jian_lie_biao = huo_qu_ge_shou_jian_lie_biao(hou_xuan_xiang)
  const shi_zhong_zi_ge_shou = shi_fou_zhong_zi_ge_shou_hou_xuan(hou_xuan_xiang, zhong_zi_ge_shou_ji_he)
  // 铁律：任何放宽阶段都不得突破种子歌手总量硬上限和单歌手上限
  if (shi_zhong_zi_ge_shou && zhong_zi_ge_shou_yi_xuan_shu >= yue_shu.maxSeedArtistCount) return true
  if (ge_shou_jian_lie_biao.some(ge_shou_jian => (ge_shou_ji_shu.get(ge_shou_jian) ?? 0) >= yue_shu.maxSameArtist)) return true
  // 前 3 首位最多允许 1 首种子歌手，避免首屏被同一歌手占领
  if (yi_xuan_lie_biao.length < 3 && shi_zhong_zi_ge_shou && zhong_zi_ge_shou_yi_xuan_shu >= 1 && zhong_zi_ge_shou_ji_he.size > 0) {
    return true
  }

  const jian_ju = Math.max(1, yue_shu.minArtistGap)
  const lin_jin_yi_xuan = yi_xuan_lie_biao.slice(-jian_ju)
  if (lin_jin_yi_xuan.some(yi_xuan_xiang => huo_qu_ge_shou_jian_lie_biao(yi_xuan_xiang).some(ge_shou_jian => ge_shou_jian_lie_biao.includes(ge_shou_jian)))) {
    return true
  }

  if (!yue_shu.fang_song_zhuan_ji_he_feng_ge) {
    const zhuan_ji_jian = huo_qu_zhuan_ji_jian(hou_xuan_xiang)
    if (zhuan_ji_jian && (zhuan_ji_ji_shu.get(zhuan_ji_jian) ?? 0) >= 2) return true
    const dang_qian_feng_ge = huo_qu_zhu_feng_ge_jian(hou_xuan_xiang)
    if (dang_qian_feng_ge) {
      const mo_wei_feng_ge_lie_biao = yi_xuan_lie_biao.slice(-3).map(huo_qu_zhu_feng_ge_jian)
      if (mo_wei_feng_ge_lie_biao.length === 3 && mo_wei_feng_ge_lie_biao.every(feng_ge => feng_ge === dang_qian_feng_ge)) return true
    }
  }
  return false
}

// 计算最大边界相关性（MMR）重排得分
function ji_suan_mmr_de_fen(hou_xuan_xiang: ScoredCandidate, yi_xuan_lie_biao: ScoredCandidate[], ping_heng_xi_shu: number): number {
  if (!yi_xuan_lie_biao.length) return hou_xuan_xiang.score
  const chuang_kou_yi_xuan = yi_xuan_lie_biao.slice(-8)
  const zui_da_xiang_si_du = Math.max(...chuang_kou_yi_xuan.map(yi_xuan_xiang => computeTrackSimilarity(hou_xuan_xiang.track, yi_xuan_xiang.track)), 0)
  return hou_xuan_xiang.score * ping_heng_xi_shu - zui_da_xiang_si_du * (1 - ping_heng_xi_shu) * 3
}

// 按推荐位次与三档模式槽位配额挑选当前候选子池
function xuan_ze_dang_qian_hou_xuan_chi(
  sheng_yu_lie_biao: ScoredCandidate[],
  yi_xuan_lie_biao: ScoredCandidate[],
  chong_pai_xuan_xiang: RerankOptions,
  zhong_zi_ge_shou_ji_he: ReadonlySet<string>,
  mo_shi_ce_lve: ReturnType<typeof getModePolicy>,
): ScoredCandidate[] {
  const jie_guo_shang_xian = chong_pai_xuan_xiang.limit ?? 30
  const tan_suo_bi_li = Math.min(0.5, Math.max(0, chong_pai_xuan_xiang.explorationRate ?? mo_shi_ce_lve.explorationRate))
  const mu_biao_tan_suo_shu = Math.min(sheng_yu_lie_biao.filter(xiang => xiang.isExploration).length, Math.ceil(jie_guo_shang_xian * tan_suo_bi_li))
  const yi_xuan_tan_suo_shu = yi_xuan_lie_biao.filter(xiang => xiang.isExploration).length
  const mu_biao_huai_jiu_shu = Math.min(chong_pai_xuan_xiang.nostalgiaTarget ?? 2, sheng_yu_lie_biao.filter(xiang => xiang.isNostalgia).length)
  const yi_xuan_huai_jiu_shu = yi_xuan_lie_biao.filter(xiang => xiang.isNostalgia).length
  const mu_biao_kua_ge_shou_xiang_si = Math.round(jie_guo_shang_xian * mo_shi_ce_lve.dailyRatios.similar)
  const yi_xuan_kua_ge_shou_xiang_si = yi_xuan_lie_biao.filter(xiang => shi_fou_kua_ge_shou_xiang_si(xiang, zhong_zi_ge_shou_ji_he)).length
  const dang_qian_wei_zhi = yi_xuan_lie_biao.length
  const tan_suo_bu_chang = Math.max(3, Math.floor(jie_guo_shang_xian / Math.max(1, mu_biao_tan_suo_shu)))

  const xu_yao_huai_jiu = dang_qian_wei_zhi >= 6 && yi_xuan_huai_jiu_shu < mu_biao_huai_jiu_shu && (dang_qian_wei_zhi === 7 || dang_qian_wei_zhi === 17)
  const xu_yao_tan_suo =
    dang_qian_wei_zhi >= 3 &&
    yi_xuan_tan_suo_shu < mu_biao_tan_suo_shu &&
    (dang_qian_wei_zhi === 3 || (dang_qian_wei_zhi > 3 && dang_qian_wei_zhi % tan_suo_bu_chang === 0))

  if (xu_yao_huai_jiu && sheng_yu_lie_biao.some(xiang => xiang.isNostalgia)) return sheng_yu_lie_biao.filter(xiang => xiang.isNostalgia)
  if (xu_yao_tan_suo && sheng_yu_lie_biao.some(xiang => xiang.isExploration)) return sheng_yu_lie_biao.filter(xiang => xiang.isExploration)

  // 前 3 首位优先展示非探索的强相关歌曲（跨歌手真相似优先，避免首位被冷门探索占领）
  if (dang_qian_wei_zhi < 3) {
    const fei_tan_suo_chi = sheng_yu_lie_biao.filter(xiang => !xiang.isExploration && !xiang.isNostalgia)
    const kua_ge_shou_chi = fei_tan_suo_chi.filter(xiang => shi_fou_kua_ge_shou_xiang_si(xiang, zhong_zi_ge_shou_ji_he))
    if (kua_ge_shou_chi.length && (dang_qian_wei_zhi === 0 || dang_qian_wei_zhi === 1)) return kua_ge_shou_chi
    if (fei_tan_suo_chi.length) return fei_tan_suo_chi
  }

  // 常规槽位优先保障跨歌手真相似/真共现配额
  if (yi_xuan_kua_ge_shou_xiang_si < mu_biao_kua_ge_shou_xiang_si && dang_qian_wei_zhi % 2 === 0) {
    const kua_ge_shou_chi = sheng_yu_lie_biao.filter(xiang => shi_fou_kua_ge_shou_xiang_si(xiang, zhong_zi_ge_shou_ji_he))
    if (kua_ge_shou_chi.length) return kua_ge_shou_chi
  }

  // 场景/风格扩展优先槽位
  if (dang_qian_wei_zhi % 4 === 1) {
    const chang_jing_chi = sheng_yu_lie_biao.filter(xiang => xiang.primaryChannel === 'scene_style' && !shi_fou_zhong_zi_ge_shou_hou_xuan(xiang, zhong_zi_ge_shou_ji_he))
    if (chang_jing_chi.length) return chang_jing_chi
  }

  return sheng_yu_lie_biao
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
  const dan_ge_shou_shang_xian = chong_pai_xuan_xiang.maxSameArtist ?? mo_shi_ce_lve.maxSameArtist
  const zhong_zi_ge_shou_shang_xian = chong_pai_xuan_xiang.maxSeedArtistCount ??
    (zhong_zi_ge_shou_ji_he.size
      ? Math.max(1, Math.floor(jie_guo_shang_xian * mo_shi_ce_lve.seedArtistMaxRatio))
      : jie_guo_shang_xian)
  const zui_xiao_ge_shou_jian_ju = chong_pai_xuan_xiang.minArtistGap ?? mo_shi_ce_lve.minArtistGap

  const sheng_yu_lie_biao = qu_zhong_hou_xuan_lie_biao(hou_xuan_lie_biao as ScoredCandidate[])
    .sort((qian_xiang, hou_xiang) => hou_xiang.score - qian_xiang.score || qian_xiang.track.id.localeCompare(hou_xiang.track.id))
  const yi_xuan_lie_biao: ScoredCandidate[] = []
  const ge_shou_ji_shu = new Map<string, number>()
  const zhuan_ji_ji_shu = new Map<string, number>()
  let zhong_zi_ge_shou_yi_xuan_shu = 0

  const tiao_xuan_yi_shou = (
    hou_xuan_chi: ScoredCandidate[],
    zui_xiao_ge_shou_jian_ju_2: number,
    fang_ge_qu_zhuan_ji_he_feng_ge: boolean,
  ): number => {
    let zui_jia_xia_biao = -1
    let zui_jia_de_fen = Number.NEGATIVE_INFINITY
    for (const hou_xuan_xiang of hou_xuan_chi) {
      if (shi_fou_wei_fan_da_san_yue_shu(hou_xuan_xiang, yi_xuan_lie_biao, ge_shou_ji_shu, zhuan_ji_ji_shu, zhong_zi_ge_shou_ji_he, zhong_zi_ge_shou_yi_xuan_shu, {
        maxSameArtist: dan_ge_shou_shang_xian,
        maxSeedArtistCount: zhong_zi_ge_shou_shang_xian,
        minArtistGap: zui_xiao_ge_shou_jian_ju_2,
        fang_song_zhuan_ji_he_feng_ge: fang_ge_qu_zhuan_ji_he_feng_ge,
      })) continue
      const mmr_de_fen = ji_suan_mmr_de_fen(hou_xuan_xiang, yi_xuan_lie_biao, ping_heng_xi_shu)
      if (mmr_de_fen > zui_jia_de_fen) {
        zui_jia_de_fen = mmr_de_fen
        zui_jia_xia_biao = sheng_yu_lie_biao.indexOf(hou_xuan_xiang)
      }
    }
    return zui_jia_xia_biao
  }

  while (sheng_yu_lie_biao.length && yi_xuan_lie_biao.length < jie_guo_shang_xian) {
    const dang_qian_hou_xuan_chi = xuan_ze_dang_qian_hou_xuan_chi(sheng_yu_lie_biao, yi_xuan_lie_biao, chong_pai_xuan_xiang, zhong_zi_ge_shou_ji_he, mo_shi_ce_lve)
    let zui_jia_xia_biao = tiao_xuan_yi_shou(dang_qian_hou_xuan_chi, zui_xiao_ge_shou_jian_ju, false)
    if (zui_jia_xia_biao < 0 && dang_qian_hou_xuan_chi !== sheng_yu_lie_biao) {
      zui_jia_xia_biao = tiao_xuan_yi_shou(sheng_yu_lie_biao, zui_xiao_ge_shou_jian_ju, false)
    }
    // 候选池紧张时：仅对非种子歌手逐步放宽间距至 1 及放宽专辑/风格连续约束，绝不突破种子歌手总量硬上限
    if (zui_jia_xia_biao < 0) {
      const fei_zhong_zi_chi = sheng_yu_lie_biao.filter(xiang => !shi_fou_zhong_zi_ge_shou_hou_xuan(xiang, zhong_zi_ge_shou_ji_he))
      zui_jia_xia_biao = tiao_xuan_yi_shou(fei_zhong_zi_chi, 1, true)
    }
    if (zui_jia_xia_biao < 0) {
      zui_jia_xia_biao = tiao_xuan_yi_shou(sheng_yu_lie_biao, 1, true)
    }
    if (zui_jia_xia_biao < 0) break

    const [xuan_zhong_xiang] = sheng_yu_lie_biao.splice(zui_jia_xia_biao, 1)
    yi_xuan_lie_biao.push(xuan_zhong_xiang)
    if (shi_fou_zhong_zi_ge_shou_hou_xuan(xuan_zhong_xiang, zhong_zi_ge_shou_ji_he)) zhong_zi_ge_shou_yi_xuan_shu += 1
    for (const ge_shou_jian of huo_qu_ge_shou_jian_lie_biao(xuan_zhong_xiang)) {
      ge_shou_ji_shu.set(ge_shou_jian, (ge_shou_ji_shu.get(ge_shou_jian) ?? 0) + 1)
    }
    const zhuan_ji_jian = huo_qu_zhuan_ji_jian(xuan_zhong_xiang)
    if (zhuan_ji_jian) zhuan_ji_ji_shu.set(zhuan_ji_jian, (zhuan_ji_ji_shu.get(zhuan_ji_jian) ?? 0) + 1)
  }
  return yi_xuan_lie_biao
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
