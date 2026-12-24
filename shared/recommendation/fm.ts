import { extractTrackFeatures, getTrackDedupeKey } from './features'
import type { CanonicalTrack, FMFeedbackEvent, FMState } from './types'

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

export interface FMQueueOptions { limit?: number, explorationJump?: number }

// 创建初始空白私人 FM 状态
function chuang_jian_kong_fm_zhuang_tai(): FMState {
  return { artistBoosts: {}, styleBoosts: {}, moodBoosts: {}, languageBoosts: {}, seenTrackIds: [], consecutiveSkips: 0 }
}

// 累加字典中的动态增益权重
function lei_jia_zeng_yi(zeng_yi_zi_dian: Record<string, number>, te_zheng_jian: string, bian_hua_liang: number): void {
  if (!te_zheng_jian) return
  zeng_yi_zi_dian[te_zheng_jian] = (zeng_yi_zi_dian[te_zheng_jian] ?? 0) + bian_hua_liang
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
  if (fan_kui_shi_jian === 'play_start') {
    fm_zhuang_tai.consecutiveSkips = 0
  } else if (fan_kui_shi_jian === 'complete' || fan_kui_shi_jian === 'like') {
    if (mu_biao_ge_qu) {
      const te_zheng_jian = ti_qu_fm_te_zheng_jian(mu_biao_ge_qu)
      const zheng_xiang_zeng_liang = fan_kui_shi_jian === 'like' ? 1.8 : 1
      te_zheng_jian.artists.forEach(ge_shou_jian => { lei_jia_zeng_yi(fm_zhuang_tai.artistBoosts, ge_shou_jian, zheng_xiang_zeng_liang) })
      te_zheng_jian.styles.forEach(feng_ge_jian => { lei_jia_zeng_yi(fm_zhuang_tai.styleBoosts, feng_ge_jian, zheng_xiang_zeng_liang * 0.8) })
      te_zheng_jian.moods.forEach(qing_xu_jian => { lei_jia_zeng_yi(fm_zhuang_tai.moodBoosts, qing_xu_jian, zheng_xiang_zeng_liang * 0.55) })
      if (te_zheng_jian.language) lei_jia_zeng_yi(fm_zhuang_tai.languageBoosts, te_zheng_jian.language, zheng_xiang_zeng_liang * 0.55)
    }
    fm_zhuang_tai.consecutiveSkips = 0
  } else if (fan_kui_shi_jian === 'skip_fast' || fan_kui_shi_jian === 'dislike') {
    if (mu_biao_ge_qu) {
      const te_zheng_jian = ti_qu_fm_te_zheng_jian(mu_biao_ge_qu)
      const fu_xiang_zeng_liang = fan_kui_shi_jian === 'dislike' ? -2.5 : -1.2
      te_zheng_jian.artists.forEach(ge_shou_jian => { lei_jia_zeng_yi(fm_zhuang_tai.artistBoosts, ge_shou_jian, fu_xiang_zeng_liang) })
      te_zheng_jian.styles.forEach(feng_ge_jian => { lei_jia_zeng_yi(fm_zhuang_tai.styleBoosts, feng_ge_jian, fu_xiang_zeng_liang * 0.9) })
      te_zheng_jian.moods.forEach(qing_xu_jian => { lei_jia_zeng_yi(fm_zhuang_tai.moodBoosts, qing_xu_jian, fu_xiang_zeng_liang * 0.65) })
      if (te_zheng_jian.language) lei_jia_zeng_yi(fm_zhuang_tai.languageBoosts, te_zheng_jian.language, fu_xiang_zeng_liang * 0.35)
    }
    fm_zhuang_tai.consecutiveSkips += 1
  }
  if (fm_hui_hua && (fan_kui_shi_jian === 'skip_fast' || fan_kui_shi_jian === 'dislike')) {
    rerankFMQueue(fm_hui_hua.queue, fm_zhuang_tai)
  }
  return mu_biao_dui_xiang
}

// 计算单首歌曲在当前 FM 会话状态下的动态排序得分
function ji_suan_fm_ge_qu_de_fen(ge_qu: CanonicalTrack, fm_zhuang_tai: FMState, dui_lie_xuan_xiang: FMQueueOptions): number {
  const te_zheng_jian = ti_qu_fm_te_zheng_jian(ge_qu)
  const ji_chu_zeng_yi =
    te_zheng_jian.artists.reduce((lei_ji, ge_shou_jian) => lei_ji + (fm_zhuang_tai.artistBoosts[ge_shou_jian] ?? 0), 0) +
    te_zheng_jian.styles.reduce((lei_ji, feng_ge_jian) => lei_ji + (fm_zhuang_tai.styleBoosts[feng_ge_jian] ?? 0), 0) +
    te_zheng_jian.moods.reduce((lei_ji, qing_xu_jian) => lei_ji + (fm_zhuang_tai.moodBoosts[qing_xu_jian] ?? 0), 0) +
    (te_zheng_jian.language ? fm_zhuang_tai.languageBoosts[te_zheng_jian.language] ?? 0 : 0)
  const yi_ting_cheng_fa = fm_zhuang_tai.seenTrackIds.includes(ge_qu.id) ? 2 : 0
  const tan_suo_tiao_yue = fm_zhuang_tai.consecutiveSkips >= 2 ? (dui_lie_xuan_xiang.explorationJump ?? 2.2) : 0
  const tong_cu_cheng_fa = fm_zhuang_tai.consecutiveSkips >= 2
    ? te_zheng_jian.styles.reduce((lei_ji, feng_ge_jian) => lei_ji + Math.max(0, fm_zhuang_tai.styleBoosts[feng_ge_jian] ?? 0), 0) * 0.8
    : 0
  return ji_chu_zeng_yi - yi_ting_cheng_fa - tong_cu_cheng_fa + (tan_suo_tiao_yue && !ji_chu_zeng_yi ? tan_suo_tiao_yue : 0)
}

// 根据最新 FM 状态重排待播队列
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

  const qu_zhong_ying_she = new Map<string, CanonicalTrack>()
  yuan_shi_dui_lie.forEach(ge_qu => {
    if (!ge_qu?.id || !ge_qu.name || !ge_qu.singer) return
    const qu_zhong_jian = getTrackDedupeKey(ge_qu)
    if (!qu_zhong_ying_she.has(qu_zhong_jian)) qu_zhong_ying_she.set(qu_zhong_jian, ge_qu)
  })

  const pai_xu_jie_guo = [...qu_zhong_ying_she.values()].sort(
    (qian_ge_qu, hou_ge_qu) => ji_suan_fm_ge_qu_de_fen(hou_ge_qu, fm_zhuang_tai, dui_lie_xuan_xiang) - ji_suan_fm_ge_qu_de_fen(qian_ge_qu, fm_zhuang_tai, dui_lie_xuan_xiang) || qian_ge_qu.id.localeCompare(hou_ge_qu.id),
  )
  const xian_liang_jie_guo = dui_lie_xuan_xiang.limit ? pai_xu_jie_guo.slice(0, dui_lie_xuan_xiang.limit) : pai_xu_jie_guo
  if (fm_hui_hua) fm_hui_hua.queue = [...xian_liang_jie_guo]
  return xian_liang_jie_guo
}

export const createPrivateFMSession = createFMSession
export const updateFMFeedback = applyFMFeedback
