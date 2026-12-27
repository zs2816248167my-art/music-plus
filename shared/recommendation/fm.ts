import { extractTrackFeatures, getModePolicy, getTrackDedupeKey, normalizeRecommendationMode, normalizeText } from './features'
import type { CanonicalTrack, FMFeedbackEvent, FMState, RecommendationMode } from './types'

export interface FMSession {
  state: FMState
  queue: CanonicalTrack[]
  history: CanonicalTrack[]
}

export type FMFeedbackInput = FMFeedbackEvent | {
  event: FMFeedbackEvent
  track?: CanonicalTrack
  elapsedSeconds?: number
}

export interface FMQueueOptions {
  limit?: number
  explorationJump?: number
  mode?: RecommendationMode
  seedArtistKeys?: string[]
  isSparseHistory?: boolean
}

// 创建初始空白私人 FM 状态
function chuang_jian_kong_fm_zhuang_tai(): FMState {
  return {
    artistBoosts: {},
    styleBoosts: {},
    moodBoosts: {},
    languageBoosts: {},
    seenTrackIds: [],
    recentArtists: [],
    seedArtistKeys: [],
    mode: 'balanced',
    consecutiveSkips: 0,
  }
}

// 累加字典中的动态增益权重并限制上下界（防止单一歌手增益无限膨胀）
function lei_jia_zeng_yi(zeng_yi_zi_dian: Record<string, number>, te_zheng_jian: string, bian_hua_liang: number, xia_jie = -4.5, shang_jie = 3.5): void {
  if (!te_zheng_jian) return
  const xia_yi_zhi = (zeng_yi_zi_dian[te_zheng_jian] ?? 0) + bian_hua_liang
  zeng_yi_zi_dian[te_zheng_jian] = Math.max(xia_jie, Math.min(shang_jie, xia_yi_zhi))
}

// 提取用于 FM 实时反馈调节的特征键集合
function ti_qu_fm_te_zheng_jian(ge_qu: CanonicalTrack) {
  const ge_qu_te_zheng = extractTrackFeatures(ge_qu)
  return {
    artists: ge_qu_te_zheng.artists,
    styles: ge_qu_te_zheng.styles,
    moods: ge_qu_te_zheng.moods,
    language: ge_qu_te_zheng.language,
  }
}

// 将已播放或已下发曲目的歌手追加到跨批次冷却滑窗
export function recordFMRecentArtists(fm_zhuang_tai: FMState, qu_mu_lie_biao: CanonicalTrack[]): void {
  const dang_qian = [...(fm_zhuang_tai.recentArtists ?? [])]
  for (const ge_qu of qu_mu_lie_biao) {
    const te_zheng = ti_qu_fm_te_zheng_jian(ge_qu)
    for (const ge_shou_jian of te_zheng.artists) {
      if (ge_shou_jian) dang_qian.push(ge_shou_jian)
    }
  }
  fm_zhuang_tai.recentArtists = dang_qian.slice(-30)
}

// 创建私人 FM 会话实例
export function createFMSession(chu_shi_dui_lie?: CanonicalTrack[], hui_hua_xuan_xiang?: { state?: Partial<FMState>, history?: CanonicalTrack[] }): FMSession
export function createFMSession(hui_hua_xuan_xiang?: { queue?: CanonicalTrack[], state?: Partial<FMState>, history?: CanonicalTrack[] }): FMSession
export function createFMSession(
  dui_lie_huo_xuan_xiang: CanonicalTrack[] | { queue?: CanonicalTrack[], state?: Partial<FMState>, history?: CanonicalTrack[] } = [],
  fu_jia_xuan_xiang: { state?: Partial<FMState>, history?: CanonicalTrack[] } = {},
): FMSession {
  const bo_fang_dui_lie = Array.isArray(dui_lie_huo_xuan_xiang) ? dui_lie_huo_xuan_xiang : dui_lie_huo_xuan_xiang.queue ?? []
  const hui_hua_xuan_xiang = Array.isArray(dui_lie_huo_xuan_xiang) ? fu_jia_xuan_xiang : dui_lie_huo_xuan_xiang
  const ji_chu_zhuang_tai = chuang_jian_kong_fm_zhuang_tai()
  const fm_zhuang_tai: FMState = {
    ...ji_chu_zhuang_tai,
    ...hui_hua_xuan_xiang.state,
    artistBoosts: { ...ji_chu_zhuang_tai.artistBoosts, ...(hui_hua_xuan_xiang.state?.artistBoosts ?? {}) },
    styleBoosts: { ...ji_chu_zhuang_tai.styleBoosts, ...(hui_hua_xuan_xiang.state?.styleBoosts ?? {}) },
    moodBoosts: { ...ji_chu_zhuang_tai.moodBoosts, ...(hui_hua_xuan_xiang.state?.moodBoosts ?? {}) },
    languageBoosts: { ...ji_chu_zhuang_tai.languageBoosts, ...(hui_hua_xuan_xiang.state?.languageBoosts ?? {}) },
    seenTrackIds: [...(hui_hua_xuan_xiang.state?.seenTrackIds ?? [])],
    recentArtists: [...(hui_hua_xuan_xiang.state?.recentArtists ?? [])],
    seedArtistKeys: [...(hui_hua_xuan_xiang.state?.seedArtistKeys ?? [])],
    mode: normalizeRecommendationMode(hui_hua_xuan_xiang.state?.mode),
    consecutiveSkips: hui_hua_xuan_xiang.state?.consecutiveSkips ?? 0,
  }
  return { state: fm_zhuang_tai, queue: [...bo_fang_dui_lie], history: [...(hui_hua_xuan_xiang.history ?? [])] }
}

// 应用私人 FM 实时播放反馈并按需重排后续队列
export function applyFMFeedback(fm_hui_hua: FMSession, fan_kui_shu_ru: FMFeedbackInput, mu_biao_ge_qu?: CanonicalTrack): FMSession
export function applyFMFeedback(fm_zhuang_tai: FMState, fan_kui_shu_ru: FMFeedbackInput, mu_biao_ge_qu?: CanonicalTrack): FMState
export function applyFMFeedback(
  mu_biao_dui_xiang: FMSession | FMState,
  fan_kui_shu_ru: FMFeedbackInput,
  xian_shi_ge_qu?: CanonicalTrack,
): FMSession | FMState {
  const fm_hui_hua = 'state' in mu_biao_dui_xiang ? mu_biao_dui_xiang : undefined
  const fm_zhuang_tai: FMState = fm_hui_hua ? fm_hui_hua.state : (mu_biao_dui_xiang as FMState)
  const fan_kui_shi_jian = typeof fan_kui_shu_ru === 'string' ? fan_kui_shu_ru : fan_kui_shu_ru.event
  const mu_biao_ge_qu = xian_shi_ge_qu ?? (typeof fan_kui_shu_ru === 'string' ? undefined : fan_kui_shu_ru.track)

  if (mu_biao_ge_qu?.id && !fm_zhuang_tai.seenTrackIds.includes(mu_biao_ge_qu.id)) {
    fm_zhuang_tai.seenTrackIds = [...fm_zhuang_tai.seenTrackIds, mu_biao_ge_qu.id].slice(-200)
  }
  if (mu_biao_ge_qu) {
    recordFMRecentArtists(fm_zhuang_tai, [mu_biao_ge_qu])
  }

  if (fan_kui_shi_jian === 'play_start') {
    fm_zhuang_tai.consecutiveSkips = 0
  } else if (fan_kui_shi_jian === 'complete' || fan_kui_shi_jian === 'like') {
    if (mu_biao_ge_qu) {
      const te_zheng_jian = ti_qu_fm_te_zheng_jian(mu_biao_ge_qu)
      const zheng_xiang_zeng_liang = fan_kui_shi_jian === 'like' ? 1.5 : 0.85
      // 限制歌手正向增益上限（<= 1.8），把更大驱动力交给风格与情绪簇
      te_zheng_jian.artists.forEach(ge_shou_jian => { lei_jia_zeng_yi(fm_zhuang_tai.artistBoosts, ge_shou_jian, zheng_xiang_zeng_liang * 0.65, -4.5, 1.8) })
      te_zheng_jian.styles.forEach(feng_ge_jian => { lei_jia_zeng_yi(fm_zhuang_tai.styleBoosts, feng_ge_jian, zheng_xiang_zeng_liang * 1.05, -4.5, 3.5) })
      te_zheng_jian.moods.forEach(qing_xu_jian => { lei_jia_zeng_yi(fm_zhuang_tai.moodBoosts, qing_xu_jian, zheng_xiang_zeng_liang * 0.8, -4.5, 3.0) })
      if (te_zheng_jian.language) lei_jia_zeng_yi(fm_zhuang_tai.languageBoosts, te_zheng_jian.language, zheng_xiang_zeng_liang * 0.5, -3.0, 2.5)
    }
    fm_zhuang_tai.consecutiveSkips = 0
  } else if (fan_kui_shi_jian === 'skip_fast' || fan_kui_shi_jian === 'dislike') {
    if (mu_biao_ge_qu) {
      const te_zheng_jian = ti_qu_fm_te_zheng_jian(mu_biao_ge_qu)
      const fu_xiang_zeng_liang = fan_kui_shi_jian === 'dislike' ? -2.6 : -1.35
      te_zheng_jian.artists.forEach(ge_shou_jian => { lei_jia_zeng_yi(fm_zhuang_tai.artistBoosts, ge_shou_jian, fu_xiang_zeng_liang, -4.5, 1.8) })
      te_zheng_jian.styles.forEach(feng_ge_jian => { lei_jia_zeng_yi(fm_zhuang_tai.styleBoosts, feng_ge_jian, fu_xiang_zeng_liang * 0.95, -4.5, 3.5) })
      te_zheng_jian.moods.forEach(qing_xu_jian => { lei_jia_zeng_yi(fm_zhuang_tai.moodBoosts, qing_xu_jian, fu_xiang_zeng_liang * 0.7, -4.5, 3.0) })
      if (te_zheng_jian.language) lei_jia_zeng_yi(fm_zhuang_tai.languageBoosts, te_zheng_jian.language, fu_xiang_zeng_liang * 0.35, -3.0, 2.5)
    }
    fm_zhuang_tai.consecutiveSkips += 1
  }
  if (fm_hui_hua && (fan_kui_shi_jian === 'skip_fast' || fan_kui_shi_jian === 'dislike')) {
    rerankFMQueue(fm_hui_hua.queue, fm_zhuang_tai)
  }
  return mu_biao_dui_xiang
}

// 计算单首歌曲在当前 FM 会话状态下的动态排序得分
function ji_suan_fm_ge_qu_de_fen(ge_qu: CanonicalTrack, fm_zhuang_tai: FMState, dui_lie_xuan_xiang: FMQueueOptions, yuan_shi_suo_yin: number): number {
  const te_zheng_jian = ti_qu_fm_te_zheng_jian(ge_qu)
  const ji_chu_zeng_yi =
    te_zheng_jian.artists.reduce((lei_ji, ge_shou_jian) => lei_ji + (fm_zhuang_tai.artistBoosts[ge_shou_jian] ?? 0), 0) +
    te_zheng_jian.styles.reduce((lei_ji, feng_ge_jian) => lei_ji + (fm_zhuang_tai.styleBoosts[feng_ge_jian] ?? 0), 0) +
    te_zheng_jian.moods.reduce((lei_ji, qing_xu_jian) => lei_ji + (fm_zhuang_tai.moodBoosts[qing_xu_jian] ?? 0), 0) +
    (te_zheng_jian.language ? fm_zhuang_tai.languageBoosts[te_zheng_jian.language] ?? 0 : 0)
  const yi_ting_cheng_fa = fm_zhuang_tai.seenTrackIds.includes(ge_qu.id) ? 2.5 : 0
  const tan_suo_tiao_yue = fm_zhuang_tai.consecutiveSkips >= 2 ? (dui_lie_xuan_xiang.explorationJump ?? 2.4) : 0
  const tong_cu_cheng_fa = fm_zhuang_tai.consecutiveSkips >= 2
    ? te_zheng_jian.styles.reduce((lei_ji, feng_ge_jian) => lei_ji + Math.max(0, fm_zhuang_tai.styleBoosts[feng_ge_jian] ?? 0), 0) * 0.9
    : 0
  // 保留轻微原始精排先验，避免同分时全部退化为字母序
  const xian_yan_wei_tiao = Math.max(0, 0.35 - yuan_shi_suo_yin * 0.008)
  return ji_chu_zeng_yi + xian_yan_wei_tiao - yi_ting_cheng_fa - tong_cu_cheng_fa + (tan_suo_tiao_yue && ji_chu_zeng_yi <= 0 ? tan_suo_tiao_yue : 0)
}

// 根据最新 FM 状态重排待播队列（强制执行跨批次歌手冷却、滚动窗口种子歌手上限与邻近防重复）
export function rerankFMQueue(bo_fang_dui_lie: CanonicalTrack[], hui_hua_huo_zhuang_tai: FMSession | FMState, dui_lie_xuan_xiang?: FMQueueOptions): CanonicalTrack[]
export function rerankFMQueue(fm_hui_hua: FMSession, dui_lie_xuan_xiang?: FMQueueOptions): CanonicalTrack[]
export function rerankFMQueue(
  dui_lie_huo_hui_hua: CanonicalTrack[] | FMSession,
  hui_hua_huo_xuan_xiang?: FMSession | FMState | FMQueueOptions,
  fu_jia_xuan_xiang: FMQueueOptions = {},
): CanonicalTrack[] {
  const yuan_shi_dui_lie = Array.isArray(dui_lie_huo_hui_hua) ? dui_lie_huo_hui_hua : dui_lie_huo_hui_hua.queue
  const hui_hua_huo_zhuang_tai = Array.isArray(dui_lie_huo_hui_hua) ? (hui_hua_huo_xuan_xiang as FMSession | FMState) : dui_lie_huo_hui_hua
  const dui_lie_xuan_xiang = Array.isArray(dui_lie_huo_hui_hua) ? fu_jia_xuan_xiang : (hui_hua_huo_xuan_xiang as FMQueueOptions | undefined) ?? {}
  const fm_hui_hua = 'state' in hui_hua_huo_zhuang_tai ? hui_hua_huo_zhuang_tai : undefined
  const fm_zhuang_tai: FMState = fm_hui_hua ? fm_hui_hua.state : (hui_hua_huo_zhuang_tai as FMState)

  const mo_shi = normalizeRecommendationMode(dui_lie_xuan_xiang.mode ?? fm_zhuang_tai.mode)
  const mo_shi_ce_lve = getModePolicy(mo_shi, Boolean(dui_lie_xuan_xiang.isSparseHistory))
  const zhong_zi_ge_shou_ji_he = new Set(
    (dui_lie_xuan_xiang.seedArtistKeys ?? fm_zhuang_tai.seedArtistKeys ?? []).map(normalizeText).filter(Boolean),
  )

  const qu_zhong_ying_she = new Map<string, { track: CanonicalTrack, index: number, artists: string[], score: number, isSeedArtist: boolean }>()
  yuan_shi_dui_lie.forEach((ge_qu, suo_yin) => {
    if (!ge_qu?.id || !ge_qu.name || !ge_qu.singer) return
    const qu_zhong_jian = getTrackDedupeKey(ge_qu)
    if (qu_zhong_ying_she.has(qu_zhong_jian)) return
    const te_zheng = ti_qu_fm_te_zheng_jian(ge_qu)
    qu_zhong_ying_she.set(qu_zhong_jian, {
      track: ge_qu,
      index: suo_yin,
      artists: te_zheng.artists,
      score: ji_suan_fm_ge_qu_de_fen(ge_qu, fm_zhuang_tai, dui_lie_xuan_xiang, suo_yin),
      isSeedArtist: zhong_zi_ge_shou_ji_he.size > 0 && te_zheng.artists.some(jian => zhong_zi_ge_shou_ji_he.has(jian)),
    })
  })

  const sheng_yu = [...qu_zhong_ying_she.values()].sort(
    (qian_xiang, hou_xiang) => hou_xiang.score - qian_xiang.score || qian_xiang.track.id.localeCompare(hou_xiang.track.id),
  )
  const mu_biao_chang_du = dui_lie_xuan_xiang.limit ?? sheng_yu.length
  const yi_xuan: typeof sheng_yu = []
  const hua_chuang_ge_shou = [...(fm_zhuang_tai.recentArtists ?? []).slice(-mo_shi_ce_lve.fmArtistCooldown)]
  const mei_pi_ge_shou_ji_shu = new Map<string, number>()

  while (sheng_yu.length && yi_xuan.length < mu_biao_chang_du) {
    const dang_qian_chuang_kou_qi_dian = Math.floor(yi_xuan.length / 15) * 15
    if (yi_xuan.length === dang_qian_chuang_kou_qi_dian) mei_pi_ge_shou_ji_shu.clear()
    const ben_chuang_zhong_zi_ge_shou_shu = yi_xuan.slice(dang_qian_chuang_kou_qi_dian).filter(xiang => xiang.isSeedArtist).length
    const leng_que_ji_he = new Set(hua_chuang_ge_shou.slice(-mo_shi_ce_lve.fmArtistCooldown))
    const jin_lin_ge_shou = new Set(hua_chuang_ge_shou.slice(-Math.min(2, mo_shi_ce_lve.fmArtistCooldown)))

    const tiao_xuan_xia_biao = (fang_ge_qu_deng_ji: 0 | 1 | 2): number => {
      for (let xia_biao = 0; xia_biao < sheng_yu.length; xia_biao++) {
        const hou_xuan = sheng_yu[xia_biao]
        if (fang_ge_qu_deng_ji < 2 && hou_xuan.isSeedArtist && ben_chuang_zhong_zi_ge_shou_shu >= mo_shi_ce_lve.fmMaxSeedArtistPer15) continue
        if (fang_ge_qu_deng_ji < 2 && hou_xuan.artists.some(jian => (mei_pi_ge_shou_ji_shu.get(jian) ?? 0) >= mo_shi_ce_lve.fmMaxSameArtist)) continue
        if (fang_ge_qu_deng_ji === 0 && hou_xuan.artists.some(jian => leng_que_ji_he.has(jian))) continue
        if (fang_ge_qu_deng_ji === 1 && hou_xuan.artists.some(jian => jin_lin_ge_shou.has(jian))) continue
        return xia_biao
      }
      return -1
    }

    let xuan_zhong_xia_biao = tiao_xuan_xia_biao(0)
    if (xuan_zhong_xia_biao < 0) xuan_zhong_xia_biao = tiao_xuan_xia_biao(1)
    if (xuan_zhong_xia_biao < 0) xuan_zhong_xia_biao = tiao_xuan_xia_biao(2)
    if (xuan_zhong_xia_biao < 0) break

    const [xuan_zhong] = sheng_yu.splice(xuan_zhong_xia_biao, 1)
    yi_xuan.push(xuan_zhong)
    for (const ge_shou_jian of xuan_zhong.artists) {
      hua_chuang_ge_shou.push(ge_shou_jian)
      mei_pi_ge_shou_ji_shu.set(ge_shou_jian, (mei_pi_ge_shou_ji_shu.get(ge_shou_jian) ?? 0) + 1)
    }
  }

  const pai_xu_jie_guo = yi_xuan.map(xiang => xiang.track)
  if (fm_hui_hua) fm_hui_hua.queue = [...pai_xu_jie_guo]
  return pai_xu_jie_guo
}

export const createPrivateFMSession = createFMSession
export const updateFMFeedback = applyFMFeedback
