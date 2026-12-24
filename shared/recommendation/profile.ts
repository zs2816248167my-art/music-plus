import type { RecommendationFeedbackState } from '../sync/types'
import { extractTrackFeatures, getTimeBucket, getTrackDedupeKey, normalizeText, parseDurationSec, splitArtists } from './features'
import type { CanonicalTrack, ListeningSignal, RecommendationProfile, TimeBucket, VersionFlag } from './types'

const yi_tian_hao_miao = 86_400_000
const shi_jian_duan_lie_biao: TimeBucket[] = ['morning', 'daytime', 'evening', 'late_night']
const ban_ben_biao_qian_lie_biao: VersionFlag[] = ['live', 'dj', 'instrumental', 'cover', 'remix', 'speedup', 'original']

type jian_rong_ting_ge_xin_hao = ListeningSignal & { music?: CanonicalTrack, track?: CanonicalTrack, playedAt?: number }

// 统一兼容新旧听歌信号结构
function zhuan_huan_ting_ge_xin_hao(yuan_shi_shu_ru: jian_rong_ting_ge_xin_hao): ListeningSignal {
  const ge_qu = yuan_shi_shu_ru.track ?? yuan_shi_shu_ru.music
  if (!ge_qu) throw new TypeError('听歌记录缺少 track')
  return { ...yuan_shi_shu_ru, track: ge_qu, playedAt: Number(yuan_shi_shu_ru.playedAt ?? 0) }
}

// 基于已标准化信号与歌曲时长计算听歌有效性与完播证据（避免重复提取完整特征）
function ji_suan_ting_ge_zheng_ju(ting_ge_xin_hao: ListeningSignal) {
  const ge_qu_shi_chang = parseDurationSec(ting_ge_xin_hao.track.interval)
  const shi_fou_shi_ce = (ting_ge_xin_hao.measuredSessions ?? 0) > 0
  const hui_hua_ci_shu = Math.max(1, shi_fou_shi_ce ? ting_ge_xin_hao.measuredSessions ?? 1 : ting_ge_xin_hao.playCount ?? 1)
  const shou_ting_miao_shu = Math.max(0, shi_fou_shi_ce ? ting_ge_xin_hao.measuredListenedSeconds ?? 0 : ting_ge_xin_hao.listenedSeconds ?? 0)
  const wan_bo_bi_li = Math.min(1, Math.max(0, shi_fou_shi_ce
    ? (ting_ge_xin_hao.listenedRatioTotal ?? 0) / hui_hua_ci_shu
    : ge_qu_shi_chang ? shou_ting_miao_shu / (hui_hua_ci_shu * ge_qu_shi_chang) : 0))
  const wan_bo_ci_shu = Math.max(0, ting_ge_xin_hao.completedCount ?? 0)
  const ping_jun_miao_shu = shou_ting_miao_shu / hui_hua_ci_shu
  const shi_fou_xi_ai = Boolean(ting_ge_xin_hao.isFavorite ?? ting_ge_xin_hao.inUserPlaylist)
  const shi_fou_wu_xiao_duan_bo = ge_qu_shi_chang > 0 ? wan_bo_bi_li < 0.2 && ping_jun_miao_shu < 30 : ping_jun_miao_shu < 30
  return {
    sessions: hui_hua_ci_shu,
    seconds: shou_ting_miao_shu,
    ratio: wan_bo_bi_li,
    averageSeconds: ping_jun_miao_shu,
    completed: wan_bo_ci_shu,
    favorite: shi_fou_xi_ai,
    eligible: shi_fou_xi_ai || !shi_fou_wu_xiao_duan_bo,
    isFastSkip: shi_fou_wu_xiao_duan_bo && !shi_fou_xi_ai,
  }
}

// 计算单条听歌记录的有效听歌证据
export function getListeningEvidence(yuan_shi_shu_ru: jian_rong_ting_ge_xin_hao) {
  return ji_suan_ting_ge_zheng_ju(zhuan_huan_ting_ge_xin_hao(yuan_shi_shu_ru))
}

// 累加映射表中的特征权重
function lei_jia_quan_zhong(quan_zhong_ying_she: Map<string, number>, te_zheng_jian: string, zeng_liang: number): void {
  if (te_zheng_jian) quan_zhong_ying_she.set(te_zheng_jian, (quan_zhong_ying_she.get(te_zheng_jian) ?? 0) + zeng_liang)
}

// 按权重降序截取前 N 个特征项
function pai_xu_quan_zhong_lie_biao(quan_zhong_ying_she: Map<string, number>, shang_xian = 12): Array<{ id: string, weight: number }> {
  return [...quan_zhong_ying_she.entries()]
    .map(([te_zheng_id, quan_zhong]) => ({ id: te_zheng_id, weight: quan_zhong }))
    .sort((qian_xiang, hou_xiang) => hou_xiang.weight - qian_xiang.weight)
    .slice(0, shang_xian)
}

// 预解析屏蔽规则列表，避免循环内重复解析对象键与大小写转换
function jie_xi_ping_bi_gui_ze(ping_bi_gui_ze: unknown): string[] {
  if (!ping_bi_gui_ze) return []
  const yuan_shi_lie_biao = Array.isArray(ping_bi_gui_ze)
    ? ping_bi_gui_ze
    : typeof ping_bi_gui_ze === 'object'
      ? Object.keys(ping_bi_gui_ze as Record<string, unknown>)
      : [ping_bi_gui_ze]
  return yuan_shi_lie_biao
    .filter((gui_ze_xiang): gui_ze_xiang is string => typeof gui_ze_xiang === 'string')
    .map(gui_ze_xiang => gui_ze_xiang.toLocaleLowerCase())
}

// 判断歌曲是否命中预解析的屏蔽规则
function ming_zhong_ping_bi_gui_ze(ge_qu: CanonicalTrack, gui_ze_lie_biao: string[]): boolean {
  if (!gui_ze_lie_biao.length) return false
  const pi_pei_wen_ben = `${ge_qu.name}@${ge_qu.singer} ${ge_qu.name} ${ge_qu.singer}`.toLocaleLowerCase()
  return gui_ze_lie_biao.some(gui_ze_ci => pi_pei_wen_ben.includes(gui_ze_ci))
}

// 初始化各时段特征统计桶
function chuang_jian_kong_shi_jian_tong(): Record<TimeBucket, { styles: Map<string, number>, languages: Map<string, number>, moods: Map<string, number> }> {
  return Object.fromEntries(
    shi_jian_duan_lie_biao.map(shi_jian_duan => [shi_jian_duan, { styles: new Map(), languages: new Map(), moods: new Map() }]),
  ) as Record<TimeBucket, { styles: Map<string, number>, languages: Map<string, number>, moods: Map<string, number> }>
}

// 根据用户历史听歌信号与反馈构建用户推荐画像
export function buildUserProfile(
  shu_ru_xin_hao_lie_biao: jian_rong_ting_ge_xin_hao[],
  pei_zhi_xuan_xiang: { feedback?: RecommendationFeedbackState, dislikeRules?: unknown, now?: number, timeBucket?: TimeBucket } = {},
): RecommendationProfile {
  const dang_qian_shi_jian = pei_zhi_xuan_xiang.now ?? Date.now()
  const fan_kui_zhuang_tai = pei_zhi_xuan_xiang.feedback
  const chang_qi_xing_qu = new Map<string, number>()
  const duan_qi_xing_qu = new Map<string, number>()
  const ge_shou_quan_zhong = new Map<string, { name: string, weight: number }>()
  const yu_zhong_quan_zhong = new Map<string, number>()
  const feng_ge_quan_zhong = new Map<string, number>()
  const qing_xu_quan_zhong = new Map<string, number>()
  const zhuan_ji_quan_zhong = new Map<string, number>()
  const ci_yuan_quan_zhong = new Map<string, number>()
  const ban_ben_zong_quan_zhong = new Map<VersionFlag, number>(ban_ben_biao_qian_lie_biao.map(ban_ben => [ban_ben, 0]))
  const shi_jian_tong_ji = chuang_jian_kong_shi_jian_tong()
  const huai_jiu_zhong_zi_lie_biao: Array<{ track: CanonicalTrack, weight: number, ageDays: number }> = []
  const zui_jin_ge_qu_id_lie_biao: string[] = []
  const zui_jin_ge_qu_jian_lie_biao: string[] = []

  const biao_zhun_xin_hao_lie_biao = shu_ru_xin_hao_lie_biao
    .map(zhuan_huan_ting_ge_xin_hao)
    .filter(xin_hao => xin_hao.track.id && xin_hao.track.name)

  // 首轮遍历直接复用有效听歌记录计数，避免末尾二次全量遍历与重复计算
  let you_xiao_xin_hao_shu_liang = 0

  for (const ting_ge_xin_hao of biao_zhun_xin_hao_lie_biao) {
    const ting_ge_zheng_ju = ji_suan_ting_ge_zheng_ju(ting_ge_xin_hao)
    if (!ting_ge_zheng_ju.eligible) continue
    you_xiao_xin_hao_shu_liang += 1

    const ju_jin_tian_shu = Math.max(0, (dang_qian_shi_jian - ting_ge_xin_hao.playedAt) / yi_tian_hao_miao)
    const chang_qi_shuai_jian = Math.exp(-ju_jin_tian_shu * Math.LN2 / 45)
    const duan_qi_shuai_jian = Math.exp(-ju_jin_tian_shu * Math.LN2 / 3)
    const wan_bo_jia_cheng = ting_ge_zheng_ju.ratio >= 0.85 ? 1.4 : ting_ge_zheng_ju.ratio >= 0.65 ? 0.65 : 0
    const chong_bo_jia_cheng = Math.log1p(ting_ge_zheng_ju.sessions) * 0.55
    const ji_chu_fen = 1 + chong_bo_jia_cheng + wan_bo_jia_cheng + (ting_ge_zheng_ju.favorite ? 2.6 : 0) + (ting_ge_xin_hao.inUserPlaylist ? 1.4 : 0)
    const chang_qi_quan_zhong = ji_chu_fen * chang_qi_shuai_jian
    const duan_qi_quan_zhong = ji_chu_fen * duan_qi_shuai_jian
    const ge_qu_te_zheng = extractTrackFeatures(ting_ge_xin_hao.track)

    for (const yuan_shi_ge_shou of splitArtists(ting_ge_xin_hao.track.singer)) {
      const ge_shou_jian = normalizeText(yuan_shi_ge_shou)
      const xian_you_ge_shou = ge_shou_quan_zhong.get(ge_shou_jian)
      ge_shou_quan_zhong.set(ge_shou_jian, {
        name: xian_you_ge_shou?.name ?? yuan_shi_ge_shou,
        weight: (xian_you_ge_shou?.weight ?? 0) + chang_qi_quan_zhong,
      })
      lei_jia_quan_zhong(chang_qi_xing_qu, `artist:${ge_shou_jian}`, chang_qi_quan_zhong)
      lei_jia_quan_zhong(duan_qi_xing_qu, `artist:${ge_shou_jian}`, duan_qi_quan_zhong)
    }
    if (ge_qu_te_zheng.language) {
      lei_jia_quan_zhong(yu_zhong_quan_zhong, ge_qu_te_zheng.language, chang_qi_quan_zhong)
      lei_jia_quan_zhong(chang_qi_xing_qu, `language:${ge_qu_te_zheng.language}`, chang_qi_quan_zhong)
      lei_jia_quan_zhong(duan_qi_xing_qu, `language:${ge_qu_te_zheng.language}`, duan_qi_quan_zhong)
    }
    for (const feng_ge_id of ge_qu_te_zheng.styles) {
      lei_jia_quan_zhong(feng_ge_quan_zhong, feng_ge_id, chang_qi_quan_zhong)
      lei_jia_quan_zhong(chang_qi_xing_qu, `style:${feng_ge_id}`, chang_qi_quan_zhong)
      lei_jia_quan_zhong(duan_qi_xing_qu, `style:${feng_ge_id}`, duan_qi_quan_zhong)
    }
    for (const qing_xu_id of ge_qu_te_zheng.moods) {
      lei_jia_quan_zhong(qing_xu_quan_zhong, qing_xu_id, chang_qi_quan_zhong)
      lei_jia_quan_zhong(chang_qi_xing_qu, `mood:${qing_xu_id}`, chang_qi_quan_zhong)
      lei_jia_quan_zhong(duan_qi_xing_qu, `mood:${qing_xu_id}`, duan_qi_quan_zhong)
    }
    if (ge_qu_te_zheng.album) lei_jia_quan_zhong(zhuan_ji_quan_zhong, ge_qu_te_zheng.album, chang_qi_quan_zhong)
    for (const ci_yuan of ge_qu_te_zheng.tokens) lei_jia_quan_zhong(ci_yuan_quan_zhong, ci_yuan, chang_qi_quan_zhong * 0.18)
    for (const ban_ben_biao_qian of ge_qu_te_zheng.versionFlags) {
      ban_ben_zong_quan_zhong.set(ban_ben_biao_qian, (ban_ben_zong_quan_zhong.get(ban_ben_biao_qian) ?? 0) + chang_qi_quan_zhong)
    }

    const suo_shu_shi_jian_duan = getTimeBucket(ting_ge_xin_hao.playedAt)
    for (const feng_ge_id of ge_qu_te_zheng.styles) lei_jia_quan_zhong(shi_jian_tong_ji[suo_shu_shi_jian_duan].styles, feng_ge_id, chang_qi_quan_zhong)
    if (ge_qu_te_zheng.language) lei_jia_quan_zhong(shi_jian_tong_ji[suo_shu_shi_jian_duan].languages, ge_qu_te_zheng.language, chang_qi_quan_zhong)
    for (const qing_xu_id of ge_qu_te_zheng.moods) lei_jia_quan_zhong(shi_jian_tong_ji[suo_shu_shi_jian_duan].moods, qing_xu_id, chang_qi_quan_zhong)

    zui_jin_ge_qu_id_lie_biao.push(ting_ge_xin_hao.track.id)
    zui_jin_ge_qu_jian_lie_biao.push(getTrackDedupeKey(ting_ge_xin_hao.track))
    if (ju_jin_tian_shu >= 30 && (ting_ge_zheng_ju.favorite || ting_ge_zheng_ju.ratio >= 0.75)) {
      huai_jiu_zhong_zi_lie_biao.push({ track: ting_ge_xin_hao.track, weight: chang_qi_quan_zhong, ageDays: ju_jin_tian_shu })
    }
  }

  const ping_bi_id_ji_he = new Set(fan_kui_zhuang_tai?.dislikedTrackIds ?? [])
  const fu_xiang_ge_shou_ying_she: Record<string, number> = {}
  const fu_xiang_feng_ge_ying_she: Record<string, number> = {}
  for (const [ge_shou_jian, ge_shou_xiang] of Object.entries(fan_kui_zhuang_tai?.dislikedArtists ?? {})) {
    fu_xiang_ge_shou_ying_she[normalizeText(ge_shou_jian)] = ge_shou_xiang.weight
  }
  for (const tiao_guo_xiang of Object.values(fan_kui_zhuang_tai?.skippedTracks ?? {})) {
    if (tiao_guo_xiang.count >= 2) {
      for (const ge_shou_ming of splitArtists(tiao_guo_xiang.singer)) {
        const gui_yi_ge_shou = normalizeText(ge_shou_ming)
        fu_xiang_ge_shou_ying_she[gui_yi_ge_shou] = Math.max(fu_xiang_ge_shou_ying_she[gui_yi_ge_shou] ?? 0, tiao_guo_xiang.count)
      }
      for (const feng_ge_ming of tiao_guo_xiang.styles ?? []) {
        const gui_yi_feng_ge = normalizeText(feng_ge_ming)
        fu_xiang_feng_ge_ying_she[gui_yi_feng_ge] = Math.max(fu_xiang_feng_ge_ying_she[gui_yi_feng_ge] ?? 0, tiao_guo_xiang.count)
      }
    }
  }

  const ping_bi_gui_ze_ci_lie_biao = jie_xi_ping_bi_gui_ze(pei_zhi_xuan_xiang.dislikeRules)
  if (ping_bi_gui_ze_ci_lie_biao.length > 0) {
    for (const ting_ge_xin_hao of biao_zhun_xin_hao_lie_biao) {
      if (ming_zhong_ping_bi_gui_ze(ting_ge_xin_hao.track, ping_bi_gui_ze_ci_lie_biao)) {
        ping_bi_id_ji_he.add(ting_ge_xin_hao.track.id)
      }
    }
  }

  const ban_ben_quan_zhong_zong_he = [...ban_ben_zong_quan_zhong.values()].reduce((lei_ji_he, dan_xiang_zhi) => lei_ji_he + dan_xiang_zhi, 0)
  const ban_ben_pian_hao = Object.fromEntries(
    ban_ben_biao_qian_lie_biao.map(ban_ben => [ban_ben, ban_ben_quan_zhong_zong_he ? (ban_ben_zong_quan_zhong.get(ban_ben) ?? 0) / ban_ben_quan_zhong_zong_he : 0]),
  ) as Record<VersionFlag, number>

  const ge_shi_duan_hua_xiang = Object.fromEntries(
    shi_jian_duan_lie_biao.map(shi_jian_duan => [shi_jian_duan, {
      topStyles: pai_xu_quan_zhong_lie_biao(shi_jian_tong_ji[shi_jian_duan].styles, 3).map(xiang => xiang.id),
      topLanguages: pai_xu_quan_zhong_lie_biao(shi_jian_tong_ji[shi_jian_duan].languages, 3).map(xiang => xiang.id),
      topMoods: pai_xu_quan_zhong_lie_biao(shi_jian_tong_ji[shi_jian_duan].moods, 3).map(xiang => xiang.id),
    }]),
  ) as RecommendationProfile['timeBuckets']

  const tan_suo_cheng_gong_shu = fan_kui_zhuang_tai?.explorationSuccessCount ?? 0
  const tan_suo_zong_shu = fan_kui_zhuang_tai?.explorationTotalCount ?? 0
  const tan_suo_cheng_gong_lv = tan_suo_zong_shu ? tan_suo_cheng_gong_shu / tan_suo_zong_shu : 0.5
  const shi_fou_leng_qi_dong = you_xiao_xin_hao_shu_liang === 0
  const tan_suo_bi_li = shi_fou_leng_qi_dong ? 0.35 : Math.min(0.25, Math.max(0.12, 0.18 + (0.5 - tan_suo_cheng_gong_lv) * 0.12))
  const dang_qian_shi_jian_duan = pei_zhi_xuan_xiang.timeBucket ?? getTimeBucket(dang_qian_shi_jian)
  const dang_qian_shi_duan_hua_xiang = ge_shi_duan_hua_xiang[dang_qian_shi_jian_duan]

  return {
    isColdStart: shi_fou_leng_qi_dong,
    totalSignals: biao_zhun_xin_hao_lie_biao.length,
    longTerm: Object.fromEntries(chang_qi_xing_qu),
    shortTerm: Object.fromEntries(duan_qi_xing_qu),
    artists: [...ge_shou_quan_zhong.values()].sort((qian_xiang, hou_xiang) => hou_xiang.weight - qian_xiang.weight).slice(0, 20),
    languages: pai_xu_quan_zhong_lie_biao(yu_zhong_quan_zhong, 8),
    styles: pai_xu_quan_zhong_lie_biao(feng_ge_quan_zhong, 14),
    moods: pai_xu_quan_zhong_lie_biao(qing_xu_quan_zhong, 10),
    albums: pai_xu_quan_zhong_lie_biao(zhuan_ji_quan_zhong, 10).map(xiang => ({ name: xiang.id, weight: xiang.weight })),
    tokens: pai_xu_quan_zhong_lie_biao(ci_yuan_quan_zhong, 32),
    versionPreferences: ban_ben_pian_hao,
    timeBuckets: { ...ge_shi_duan_hua_xiang, [dang_qian_shi_jian_duan]: dang_qian_shi_duan_hua_xiang },
    negativeArtists: fu_xiang_ge_shou_ying_she,
    negativeStyles: fu_xiang_feng_ge_ying_she,
    blockedTrackIds: [...ping_bi_id_ji_he].slice(0, 500),
    dislikedTrackIds: [...(fan_kui_zhuang_tai?.dislikedTrackIds ?? [])].slice(0, 500),
    recentImpressions: fan_kui_zhuang_tai?.recentImpressions ?? {},
    nostalgiaSeeds: huai_jiu_zhong_zi_lie_biao.sort((qian_xiang, hou_xiang) => hou_xiang.weight - qian_xiang.weight).map(xiang => xiang.track).slice(0, 20),
    explorationRate: tan_suo_bi_li,
    recentTrackIds: [...new Set(zui_jin_ge_qu_id_lie_biao)].slice(0, 200),
    recentTrackKeys: [...new Set(zui_jin_ge_qu_jian_lie_biao)].slice(0, 200),
    feedbackUpdatedAt: fan_kui_zhuang_tai?.updatedAt ?? 0,
  }
}
