import { buildUserProfile } from './profile'
import { buildRecallPlan, runMultiChannelRecall } from './recall'
import { rankCandidates } from './rank'
import { rerankCandidates } from './rerank'
import { getRecommendationReasons } from './reasons'
import { rankPlaylists } from './playlists'
import { extractTrackFeatures, normalizeRecommendationMode, normalizeText } from './features'
import type {
  CanonicalPlaylist,
  CanonicalTrack,
  ListeningSignal,
  RecommendationFeedbackState,
  RecommendationMode,
  RecommendationProvider,
  RecommendedTrackResult,
  TimeBucket,
} from './types'

export * from './types'
export * from './features'
export * from './profile'
export * from './recall'
export * from './rank'
export * from './rerank'
export * from './reasons'
export * from './playlists'
export * from './fm'

export const DEFAULT_DAILY_LIMIT = 30

export interface RecommendationRequestOptions {
  now?: number
  timeBucket?: TimeBucket
  feedback?: RecommendationFeedbackState
  dislikeRules?: unknown
  mode?: RecommendationMode
  page?: number
  limit?: number
  maxResults?: number
  budgetMs?: number
}

export interface RecommendationFeedbackAction {
  type: 'dislike_track' | 'dislike_artist' | 'skip' | 'impression' | 'exploration_success' | 'exploration_failure' | 'set_mode'
  track?: CanonicalTrack
  artist?: string
  mode?: RecommendationMode
  now?: number
}

// 创建初始空白推荐反馈状态
export function createEmptyFeedbackState(dang_qian_shi_jian = 0): RecommendationFeedbackState {
  return {
    mode: 'balanced',
    dislikedTrackIds: [],
    dislikedArtists: {},
    skippedTracks: {},
    recentImpressions: {},
    explorationSuccessCount: 0,
    explorationTotalCount: 0,
    updatedAt: dang_qian_shi_jian,
  }
}

// 记录用户对推荐结果的单次反馈动作并返回新状态
export function recordFeedbackAction(fan_kui_zhuang_tai: RecommendationFeedbackState, fan_kui_dong_zuo: RecommendationFeedbackAction): RecommendationFeedbackState
export function recordFeedbackAction(fan_kui_zhuang_tai: RecommendationFeedbackState, dong_zuo_lei_xing: RecommendationFeedbackAction['type'], mu_biao_ge_qu?: CanonicalTrack, dang_qian_shi_jian?: number): RecommendationFeedbackState
export function recordFeedbackAction(
  fan_kui_zhuang_tai: RecommendationFeedbackState,
  dong_zuo_huo_lei_xing: RecommendationFeedbackAction | RecommendationFeedbackAction['type'],
  ge_qu_can_shu?: CanonicalTrack,
  shi_jian_can_shu?: number,
): RecommendationFeedbackState {
  const fan_kui_dong_zuo: RecommendationFeedbackAction = typeof dong_zuo_huo_lei_xing === 'string'
    ? { type: dong_zuo_huo_lei_xing, track: ge_qu_can_shu, now: shi_jian_can_shu }
    : dong_zuo_huo_lei_xing
  const dang_qian_shi_jian = fan_kui_dong_zuo.now ?? Date.now()
  const xia_yi_zhuang_tai: RecommendationFeedbackState = {
    mode: normalizeRecommendationMode(fan_kui_zhuang_tai.mode),
    dislikedTrackIds: [...fan_kui_zhuang_tai.dislikedTrackIds],
    dislikedArtists: Object.fromEntries(Object.entries(fan_kui_zhuang_tai.dislikedArtists).map(([jian, zhi]) => [jian, { ...zhi }])),
    skippedTracks: Object.fromEntries(Object.entries(fan_kui_zhuang_tai.skippedTracks).map(([jian, zhi]) => [jian, { ...zhi }])),
    recentImpressions: Object.fromEntries(Object.entries(fan_kui_zhuang_tai.recentImpressions).map(([jian, zhi]) => [jian, { ...zhi }])),
    explorationSuccessCount: fan_kui_zhuang_tai.explorationSuccessCount ?? 0,
    explorationTotalCount: fan_kui_zhuang_tai.explorationTotalCount ?? 0,
    updatedAt: Math.max(fan_kui_zhuang_tai.updatedAt, dang_qian_shi_jian),
  }
  const mu_biao_ge_qu = fan_kui_dong_zuo.track
  if (fan_kui_dong_zuo.type === 'set_mode' && fan_kui_dong_zuo.mode) {
    xia_yi_zhuang_tai.mode = normalizeRecommendationMode(fan_kui_dong_zuo.mode)
  }
  if (fan_kui_dong_zuo.type === 'dislike_track' && mu_biao_ge_qu?.id && !xia_yi_zhuang_tai.dislikedTrackIds.includes(mu_biao_ge_qu.id)) {
    xia_yi_zhuang_tai.dislikedTrackIds = [...xia_yi_zhuang_tai.dislikedTrackIds, mu_biao_ge_qu.id].slice(-500)
  }
  if (fan_kui_dong_zuo.type === 'dislike_artist') {
    const yuan_shi_ge_shou = fan_kui_dong_zuo.artist ?? mu_biao_ge_qu?.singer?.split(/[、&,，,]/)[0] ?? ''
    const ge_shou_jian = normalizeText(yuan_shi_ge_shou)
    if (ge_shou_jian) {
      const yi_you_ge_shou = xia_yi_zhuang_tai.dislikedArtists[ge_shou_jian]
      xia_yi_zhuang_tai.dislikedArtists[ge_shou_jian] = {
        name: yi_you_ge_shou?.name ?? yuan_shi_ge_shou,
        weight: (yi_you_ge_shou?.weight ?? 0) + 1,
        updatedAt: dang_qian_shi_jian,
      }
    }
  }
  if (fan_kui_dong_zuo.type === 'skip' && mu_biao_ge_qu?.id) {
    const ge_qu_te_zheng = extractTrackFeatures(mu_biao_ge_qu)
    const yi_you_ji_lu = xia_yi_zhuang_tai.skippedTracks[mu_biao_ge_qu.id]
    xia_yi_zhuang_tai.skippedTracks[mu_biao_ge_qu.id] = {
      id: mu_biao_ge_qu.id,
      source: mu_biao_ge_qu.source,
      name: mu_biao_ge_qu.name,
      singer: mu_biao_ge_qu.singer,
      styles: ge_qu_te_zheng.styles,
      language: ge_qu_te_zheng.language,
      count: (yi_you_ji_lu?.count ?? 0) + 1,
      updatedAt: dang_qian_shi_jian,
    }
  }
  if (fan_kui_dong_zuo.type === 'impression' && mu_biao_ge_qu?.id) {
    const yi_you_pu_guang = xia_yi_zhuang_tai.recentImpressions[mu_biao_ge_qu.id]
    xia_yi_zhuang_tai.recentImpressions[mu_biao_ge_qu.id] = {
      id: mu_biao_ge_qu.id,
      source: mu_biao_ge_qu.source,
      shownAt: dang_qian_shi_jian,
      count: (yi_you_pu_guang?.count ?? 0) + 1,
    }
  }
  if (fan_kui_dong_zuo.type === 'exploration_success') {
    xia_yi_zhuang_tai.explorationSuccessCount = (xia_yi_zhuang_tai.explorationSuccessCount ?? 0) + 1
    xia_yi_zhuang_tai.explorationTotalCount = (xia_yi_zhuang_tai.explorationTotalCount ?? 0) + 1
  }
  if (fan_kui_dong_zuo.type === 'exploration_failure') {
    xia_yi_zhuang_tai.explorationTotalCount = (xia_yi_zhuang_tai.explorationTotalCount ?? 0) + 1
  }
  return xia_yi_zhuang_tai
}

// 兼容(provider, signals)与(signals, provider)两种入参顺序
function jie_xi_tui_jian_ru_can(
  di_yi_can_shu: RecommendationProvider | ListeningSignal[],
  di_er_can_shu: RecommendationProvider | ListeningSignal[],
): { shu_ju_ti_gong_fang: RecommendationProvider, ting_ge_xin_hao_lie_biao: ListeningSignal[] } {
  if (Array.isArray(di_yi_can_shu)) {
    return { ting_ge_xin_hao_lie_biao: di_yi_can_shu, shu_ju_ti_gong_fang: di_er_can_shu as RecommendationProvider }
  }
  return { shu_ju_ti_gong_fang: di_yi_can_shu, ting_ge_xin_hao_lie_biao: di_er_can_shu as ListeningSignal[] }
}

// 在异步推荐流水线阶段间让出一次宏任务，确保手机端触摸点击事件不被连续同步计算抢占
const rang_chu_shi_jian_xun_huan = async(): Promise<void> => new Promise(resolve => { setTimeout(resolve, 0) })

// 端到端执行歌曲推荐流水线（画像 -> 真相似与跨歌手召回 + 官方标签反哺 -> 分赛道精排 -> 三档配额重排 -> 理由生成）
export async function recommendTracks(
  di_yi_can_shu: RecommendationProvider | ListeningSignal[],
  di_er_can_shu: RecommendationProvider | ListeningSignal[],
  qing_qiu_xuan_xiang: RecommendationRequestOptions = {},
): Promise<Array<RecommendedTrackResult<CanonicalTrack>>> {
  const { shu_ju_ti_gong_fang, ting_ge_xin_hao_lie_biao } = jie_xi_tui_jian_ru_can(di_yi_can_shu, di_er_can_shu)
  const dang_qian_mo_shi = normalizeRecommendationMode(qing_qiu_xuan_xiang.mode ?? qing_qiu_xuan_xiang.feedback?.mode)
  const yong_hu_hua_xiang = buildUserProfile(ting_ge_xin_hao_lie_biao, {
    feedback: qing_qiu_xuan_xiang.feedback,
    dislikeRules: qing_qiu_xuan_xiang.dislikeRules,
    now: qing_qiu_xuan_xiang.now,
    timeBucket: qing_qiu_xuan_xiang.timeBucket,
    mode: dang_qian_mo_shi,
  })
  const zhao_hui_jie_guo = await runMultiChannelRecall(shu_ju_ti_gong_fang, yong_hu_hua_xiang, {
    now: qing_qiu_xuan_xiang.now,
    timeBucket: qing_qiu_xuan_xiang.timeBucket,
    page: qing_qiu_xuan_xiang.page,
    maxResults: qing_qiu_xuan_xiang.maxResults,
    mode: dang_qian_mo_shi,
    budgetMs: qing_qiu_xuan_xiang.budgetMs,
  })
  const jia_qiang_hua_xiang = zhao_hui_jie_guo.enrichedProfile ?? yong_hu_hua_xiang
  await rang_chu_shi_jian_xun_huan()
  const jing_pai_jie_guo = rankCandidates(zhao_hui_jie_guo.tracks, jia_qiang_hua_xiang, {
    now: qing_qiu_xuan_xiang.now,
    timeBucket: qing_qiu_xuan_xiang.timeBucket,
    dislikeRules: qing_qiu_xuan_xiang.dislikeRules,
    contexts: zhao_hui_jie_guo.contexts,
  })
  await rang_chu_shi_jian_xun_huan()
  const chong_pai_jie_guo = rerankCandidates(jing_pai_jie_guo, {
    limit: qing_qiu_xuan_xiang.limit ?? DEFAULT_DAILY_LIMIT,
    mode: dang_qian_mo_shi,
    explorationRate: jia_qiang_hua_xiang.explorationRate,
    seedArtistKeys: jia_qiang_hua_xiang.seedArtistKeys,
    isSparseHistory: jia_qiang_hua_xiang.isSparseHistory,
  })
  return chong_pai_jie_guo.map(hou_xuan_xiang => ({
    track: hou_xuan_xiang.track,
    score: hou_xuan_xiang.score,
    primaryChannel: hou_xuan_xiang.primaryChannel,
    reasons: getRecommendationReasons(hou_xuan_xiang, jia_qiang_hua_xiang, { now: qing_qiu_xuan_xiang.now, timeBucket: qing_qiu_xuan_xiang.timeBucket }),
    isExploration: hou_xuan_xiang.isExploration,
    isNostalgia: hou_xuan_xiang.isNostalgia,
  }))
}

// 端到端执行推荐歌单流水线（优先真实包含歌单，结合风格/情绪扩展并剔除歌手个人合集）
export async function recommendPlaylists(
  di_yi_can_shu: RecommendationProvider | ListeningSignal[],
  di_er_can_shu: RecommendationProvider | ListeningSignal[],
  qing_qiu_xuan_xiang: RecommendationRequestOptions = {},
): Promise<CanonicalPlaylist[]> {
  const { shu_ju_ti_gong_fang, ting_ge_xin_hao_lie_biao } = jie_xi_tui_jian_ru_can(di_yi_can_shu, di_er_can_shu)
  const dang_qian_mo_shi = normalizeRecommendationMode(qing_qiu_xuan_xiang.mode ?? qing_qiu_xuan_xiang.feedback?.mode)
  const yong_hu_hua_xiang = buildUserProfile(ting_ge_xin_hao_lie_biao, {
    feedback: qing_qiu_xuan_xiang.feedback,
    dislikeRules: qing_qiu_xuan_xiang.dislikeRules,
    now: qing_qiu_xuan_xiang.now,
    timeBucket: qing_qiu_xuan_xiang.timeBucket,
    mode: dang_qian_mo_shi,
  })
  const hou_xuan_ge_dan_ying_she = new Map<string, CanonicalPlaylist>()

  const dai_chao_shi_ge_dan = async <T>(ren_wu: () => Promise<T>, chao_shi_ms: number, dou_di: T): Promise<T> => {
    let ding_shi_qi: ReturnType<typeof setTimeout> | undefined
    try {
      return await Promise.race([
        ren_wu().catch(() => dou_di),
        new Promise<T>(resolve => {
          ding_shi_qi = setTimeout(() => { resolve(dou_di) }, chao_shi_ms)
        }),
      ])
    } finally {
      if (ding_shi_qi !== undefined) clearTimeout(ding_shi_qi)
    }
  }
  const ge_dan_yu_suan = Math.max(800, qing_qiu_xuan_xiang.budgetMs ?? 2400)

  // 优先调用真实 simiPlaylist 获取高质量合辑歌单
  if (shu_ju_ti_gong_fang.getSimilarPlaylists && yong_hu_hua_xiang.seedTracks?.length) {
    const zhong_zi_lie_biao = yong_hu_hua_xiang.seedTracks.slice(0, 3)
    const xiang_si_jie_guo = await Promise.allSettled(
      zhong_zi_lie_biao.map(async zhong_zi => dai_chao_shi_ge_dan(
        async() => shu_ju_ti_gong_fang.getSimilarPlaylists!(zhong_zi.track, 6),
        Math.min(1500, ge_dan_yu_suan),
        [],
      )),
    )
    xiang_si_jie_guo.forEach(dan_xiang => {
      if (dan_xiang.status !== 'fulfilled') return
      for (const ge_dan of dan_xiang.value) {
        if (ge_dan?.id && ge_dan.name) hou_xuan_ge_dan_ying_she.set(`${ge_dan.source}:${ge_dan.id}`, ge_dan)
      }
    })
  }

  if (shu_ju_ti_gong_fang.searchPlaylists) {
    const zhao_hui_ji_hua_lie_biao = buildRecallPlan(yong_hu_hua_xiang, {
      now: qing_qiu_xuan_xiang.now,
      timeBucket: qing_qiu_xuan_xiang.timeBucket,
      page: qing_qiu_xuan_xiang.page,
      mode: dang_qian_mo_shi,
    })
    const shai_xuan_ji_hua = zhao_hui_ji_hua_lie_biao
      .filter(ji_hua => ji_hua.channel === 'playlist_cooccurrence' || ji_hua.channel === 'scene_style')
      .slice(0, 4)
    const sou_suo_jie_guo_lie_biao = await Promise.allSettled(
      shai_xuan_ji_hua.map(async ji_hua => dai_chao_shi_ge_dan(
        async() => shu_ju_ti_gong_fang.searchPlaylists!(ji_hua.query, ji_hua.page ?? 1, ji_hua.limit ?? 15),
        Math.min(1600, ge_dan_yu_suan),
        [],
      )),
    )
    sou_suo_jie_guo_lie_biao.forEach(dan_xiang_jie_guo => {
      if (dan_xiang_jie_guo.status !== 'fulfilled') return
      for (const ge_dan of dan_xiang_jie_guo.value) {
        if (ge_dan?.id && ge_dan.name) hou_xuan_ge_dan_ying_she.set(`${ge_dan.source}:${ge_dan.id}`, ge_dan)
      }
    })
  }
  if (!hou_xuan_ge_dan_ying_she.size && shu_ju_ti_gong_fang.getHotPlaylists) {
    const re_men_ge_dan = await dai_chao_shi_ge_dan(
      async() => shu_ju_ti_gong_fang.getHotPlaylists!(qing_qiu_xuan_xiang.maxResults ?? 30),
      Math.min(1600, ge_dan_yu_suan),
      [],
    )
    re_men_ge_dan.forEach(ge_dan => hou_xuan_ge_dan_ying_she.set(`${ge_dan.source}:${ge_dan.id}`, ge_dan))
  }
  await rang_chu_shi_jian_xun_huan()
  return rankPlaylists([...hou_xuan_ge_dan_ying_she.values()], yong_hu_hua_xiang, {
    dislikeRules: qing_qiu_xuan_xiang.dislikeRules,
    limit: qing_qiu_xuan_xiang.limit ?? DEFAULT_DAILY_LIMIT,
  })
}

export const recommendSongs = recommendTracks
