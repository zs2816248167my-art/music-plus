import type {
  PlaylistsDomainData,
  PreferencesDomainData,
  RecommendationFeedbackState,
  RecommendationFeedbackRecord,
  RecommendationImpressionRecord,
  RecentTracksDomainData,
  SettingsDomainData,
  SyncConflictStrategy,
  SyncDomain,
  SyncDomainData,
  SyncSnapshot,
  UserApisDomainData,
} from './types'

// 按唯一键保留首个有效元素并去重
const an_jian_qu_zhong = <T>(yuan_su_lie_biao: T[], huo_qu_jian: (yuan_su: T) => string): T[] => {
  const yi_jian_ji_he = new Set<string>()
  return yuan_su_lie_biao.filter(yuan_su => {
    const jian_zhi = huo_qu_jian(yuan_su)
    if (!jian_zhi || yi_jian_ji_he.has(jian_zhi)) return false
    yi_jian_ji_he.add(jian_zhi)
    return true
  })
}

// 生成歌曲条目的跨音源唯一键
const huo_qu_tiao_mu_jian = (tiao_mu: { id: string, source?: string }): string =>
  tiao_mu.source ? `${tiao_mu.source}:${tiao_mu.id}` : tiao_mu.id

const bao_liu_ge_dan_id_ji = new Set(['default', 'love', 'temp'])

// 合并本地与云端歌单域数据（支持自建歌单删除标记 tombstone，防止多端删歌单后复活）
export function mergePlaylists(ben_di_shu_ju: PlaylistsDomainData, yun_duan_shu_ju: PlaylistsDomainData): PlaylistsDomainData {
  const yi_shan_ge_dan_biao: Record<string, number> = {}
  for (const lai_yuan of [ben_di_shu_ju.deletedPlaylistIds, yun_duan_shu_ju.deletedPlaylistIds]) {
    if (!lai_yuan || typeof lai_yuan !== 'object') continue
    for (const [ge_dan_id, shan_chu_shi_jian] of Object.entries(lai_yuan)) {
      if (!ge_dan_id || bao_liu_ge_dan_id_ji.has(ge_dan_id)) continue
      const shi_jian_chuo = Number(shan_chu_shi_jian)
      if (!Number.isFinite(shi_jian_chuo) || shi_jian_chuo <= 0) continue
      yi_shan_ge_dan_biao[ge_dan_id] = Math.max(yi_shan_ge_dan_biao[ge_dan_id] ?? 0, shi_jian_chuo)
    }
  }

  const shi_fou_yi_shan = (ge_dan_id: string, geng_xin_shi_jian = 0): boolean => {
    if (bao_liu_ge_dan_id_ji.has(ge_dan_id)) return false
    const shan_chu_shi_jian = yi_shan_ge_dan_biao[ge_dan_id]
    if (!shan_chu_shi_jian) return false
    if (geng_xin_shi_jian > shan_chu_shi_jian) {
      delete yi_shan_ge_dan_biao[ge_dan_id]
      return false
    }
    return true
  }

  const he_bing_ge_dan_lie_biao = an_jian_qu_zhong(
    [...ben_di_shu_ju.userList, ...yun_duan_shu_ju.userList],
    ge_dan_xiang => String(ge_dan_xiang.id ?? ge_dan_xiang.name ?? JSON.stringify(ge_dan_xiang)),
  ).filter(ge_dan_xiang => {
    const ge_dan_id = String(ge_dan_xiang.id ?? '')
    const geng_xin_shi_jian = Number(ge_dan_xiang.updatedAt ?? ge_dan_xiang.createdAt ?? 0)
    return !ge_dan_id || !shi_fou_yi_shan(ge_dan_id, Number.isFinite(geng_xin_shi_jian) ? geng_xin_shi_jian : 0)
  })
  const he_bing_ge_qu_ying_she: PlaylistsDomainData['lists'] = {}
  for (const ge_dan_biao_shi of new Set([...Object.keys(ben_di_shu_ju.lists), ...Object.keys(yun_duan_shu_ju.lists)])) {
    if (shi_fou_yi_shan(ge_dan_biao_shi, 0)) continue
    he_bing_ge_qu_ying_she[ge_dan_biao_shi] = an_jian_qu_zhong(
      [...(ben_di_shu_ju.lists[ge_dan_biao_shi] ?? []), ...(yun_duan_shu_ju.lists[ge_dan_biao_shi] ?? [])],
      huo_qu_tiao_mu_jian,
    )
  }
  const he_bing_feng_mian: Record<string, string> = {}
  for (const [ge_dan_biao_shi, feng_mian] of Object.entries({ ...ben_di_shu_ju.playlistCovers, ...yun_duan_shu_ju.playlistCovers })) {
    if (shi_fou_yi_shan(ge_dan_biao_shi, 0)) continue
    he_bing_feng_mian[ge_dan_biao_shi] = feng_mian
  }
  const xian_liang_yi_shan = Object.fromEntries(
    Object.entries(yi_shan_ge_dan_biao)
      .sort((qian, hou) => hou[1] - qian[1])
      .slice(0, 500),
  )
  const he_bing_jie_guo: PlaylistsDomainData = {
    userList: he_bing_ge_dan_lie_biao,
    lists: he_bing_ge_qu_ying_she,
    playlistCovers: he_bing_feng_mian,
    updatedAt: Math.max(ben_di_shu_ju.updatedAt, yun_duan_shu_ju.updatedAt),
  }
  if (Object.keys(xian_liang_yi_shan).length > 0) {
    he_bing_jie_guo.deletedPlaylistIds = xian_liang_yi_shan
  }
  return he_bing_jie_guo
}

// 合并本地与云端最近播放域数据
export function mergeRecentTracks(ben_di_shu_ju: RecentTracksDomainData, yun_duan_shu_ju: RecentTracksDomainData): RecentTracksDomainData {
  const he_bing_zui_jin_ge_qu = an_jian_qu_zhong(
    [...ben_di_shu_ju.recentTracks, ...yun_duan_shu_ju.recentTracks]
      .sort((qian_xiang, hou_xiang) => (hou_xiang.playedAt ?? hou_xiang.time ?? 0) - (qian_xiang.playedAt ?? qian_xiang.time ?? 0)),
    huo_qu_tiao_mu_jian,
  ).slice(0, 200)
  const zui_xin_bo_fang_jin_du = [ben_di_shu_ju.playProgress, yun_duan_shu_ju.playProgress]
    .filter((jin_du_xiang): jin_du_xiang is NonNullable<typeof jin_du_xiang> => jin_du_xiang != null)
    .sort((qian_xiang, hou_xiang) => hou_xiang.updatedAt - qian_xiang.updatedAt)[0] ?? null
  return {
    recentTracks: he_bing_zui_jin_ge_qu,
    listeningDays: an_jian_qu_zhong([...ben_di_shu_ju.listeningDays, ...yun_duan_shu_ju.listeningDays], ri_qi => ri_qi),
    listeningDayData: { ...ben_di_shu_ju.listeningDayData, ...yun_duan_shu_ju.listeningDayData },
    playProgress: zui_xin_bo_fang_jin_du,
    updatedAt: Math.max(ben_di_shu_ju.updatedAt, yun_duan_shu_ju.updatedAt),
  }
}

// 合并本地与云端偏好与搜索历史域数据
export function mergePreferences(ben_di_shu_ju: PreferencesDomainData, yun_duan_shu_ju: PreferencesDomainData): PreferencesDomainData {
  const he_bing_jie_guo: PreferencesDomainData = {
    dislikeList: an_jian_qu_zhong(
      [...ben_di_shu_ju.dislikeList, ...yun_duan_shu_ju.dislikeList].map(gui_ze_wen_ben => gui_ze_wen_ben.trim()).filter(Boolean),
      gui_ze_wen_ben => gui_ze_wen_ben,
    ),
    searchHistory: an_jian_qu_zhong(
      [...ben_di_shu_ju.searchHistory, ...yun_duan_shu_ju.searchHistory].filter(sou_suo_ci => sou_suo_ci.trim()),
      sou_suo_ci => sou_suo_ci,
    ).slice(0, 100),
    updatedAt: Math.max(ben_di_shu_ju.updatedAt, yun_duan_shu_ju.updatedAt),
  }
  if ((ben_di_shu_ju.recommendationFeedback ?? yun_duan_shu_ju.recommendationFeedback) != null) {
    he_bing_jie_guo.recommendationFeedback = he_bing_tui_jian_fan_kui(ben_di_shu_ju.recommendationFeedback, yun_duan_shu_ju.recommendationFeedback)
  }
  return he_bing_jie_guo
}

// 合并推荐反馈状态，按容量上限截断各类反馈记录
function he_bing_tui_jian_fan_kui(ben_di_fan_kui?: RecommendationFeedbackState, yun_duan_fan_kui?: RecommendationFeedbackState): RecommendationFeedbackState {
  const zuo_ce_zhuang_tai = ben_di_fan_kui ?? {
    dislikedTrackIds: [], dislikedArtists: {}, skippedTracks: {}, recentImpressions: {}, updatedAt: 0,
  }
  const you_ce_zhuang_tai = yun_duan_fan_kui ?? {
    dislikedTrackIds: [], dislikedArtists: {}, skippedTracks: {}, recentImpressions: {}, updatedAt: 0,
  }
  const bu_xi_huan_ge_qu_biao_shi_lie_biao = [...new Set([...zuo_ce_zhuang_tai.dislikedTrackIds, ...you_ce_zhuang_tai.dislikedTrackIds].filter(Boolean))].slice(0, 500)
  const bu_xi_huan_ge_shou_ying_she: RecommendationFeedbackState['dislikedArtists'] = {}
  for (const lai_yuan_biao of [zuo_ce_zhuang_tai.dislikedArtists ?? {}, you_ce_zhuang_tai.dislikedArtists ?? {}]) {
    for (const [ge_shou_jian, ge_shou_xiang] of Object.entries(lai_yuan_biao)) {
      if (!ge_shou_xiang) continue
      const yi_you_xiang = bu_xi_huan_ge_shou_ying_she[ge_shou_jian]
      if (!yi_you_xiang || ge_shou_xiang.weight > yi_you_xiang.weight || (ge_shou_xiang.weight === yi_you_xiang.weight && ge_shou_xiang.updatedAt >= yi_you_xiang.updatedAt)) {
        bu_xi_huan_ge_shou_ying_she[ge_shou_jian] = { name: ge_shou_xiang.name, weight: ge_shou_xiang.weight, updatedAt: ge_shou_xiang.updatedAt }
      }
    }
  }
  const xian_liang_ge_shou_ying_she = Object.fromEntries(
    Object.entries(bu_xi_huan_ge_shou_ying_she)
      .sort((qian_xiang, hou_xiang) => hou_xiang[1].weight - qian_xiang[1].weight || hou_xiang[1].updatedAt - qian_xiang[1].updatedAt)
      .slice(0, 200),
  )
  const tiao_guo_ge_qu_ying_she: Record<string, RecommendationFeedbackRecord> = {}
  for (const lai_yuan_biao of [zuo_ce_zhuang_tai.skippedTracks ?? {}, you_ce_zhuang_tai.skippedTracks ?? {}]) {
    for (const [ge_qu_jian, ji_lu_zhi] of Object.entries(lai_yuan_biao)) {
      if (!ji_lu_zhi) continue
      const yi_you_ji_lu = tiao_guo_ge_qu_ying_she[ge_qu_jian]
      tiao_guo_ge_qu_ying_she[ge_qu_jian] = yi_you_ji_lu
        ? {
            ...(yi_you_ji_lu.updatedAt >= ji_lu_zhi.updatedAt ? ji_lu_zhi : yi_you_ji_lu),
            ...(yi_you_ji_lu.updatedAt >= ji_lu_zhi.updatedAt ? yi_you_ji_lu : ji_lu_zhi),
            count: Math.max(yi_you_ji_lu.count, ji_lu_zhi.count),
            updatedAt: Math.max(yi_you_ji_lu.updatedAt, ji_lu_zhi.updatedAt),
          }
        : { ...ji_lu_zhi }
    }
  }
  const xian_liang_tiao_guo_ying_she = Object.fromEntries(
    Object.entries(tiao_guo_ge_qu_ying_she)
      .sort((qian_xiang, hou_xiang) => hou_xiang[1].updatedAt - qian_xiang[1].updatedAt || hou_xiang[1].count - qian_xiang[1].count)
      .slice(0, 300),
  )
  const zui_jin_pu_guang_ying_she: Record<string, RecommendationImpressionRecord> = {}
  for (const lai_yuan_biao of [zuo_ce_zhuang_tai.recentImpressions ?? {}, you_ce_zhuang_tai.recentImpressions ?? {}]) {
    for (const [ge_qu_jian, pu_guang_zhi] of Object.entries(lai_yuan_biao)) {
      if (!pu_guang_zhi) continue
      const yi_you_pu_guang = zui_jin_pu_guang_ying_she[ge_qu_jian]
      zui_jin_pu_guang_ying_she[ge_qu_jian] = yi_you_pu_guang
        ? {
            ...yi_you_pu_guang,
            ...pu_guang_zhi,
            shownAt: Math.max(yi_you_pu_guang.shownAt, pu_guang_zhi.shownAt),
            count: Math.max(yi_you_pu_guang.count, pu_guang_zhi.count),
          }
        : { ...pu_guang_zhi }
    }
  }
  const xian_liang_pu_guang_ying_she = Object.fromEntries(
    Object.entries(zui_jin_pu_guang_ying_she)
      .sort((qian_xiang, hou_xiang) => hou_xiang[1].shownAt - qian_xiang[1].shownAt)
      .slice(0, 400),
  )
  const tui_jian_mo_shi = zuo_ce_zhuang_tai.updatedAt >= you_ce_zhuang_tai.updatedAt
    ? (zuo_ce_zhuang_tai.mode ?? you_ce_zhuang_tai.mode)
    : (you_ce_zhuang_tai.mode ?? zuo_ce_zhuang_tai.mode)
  const he_bing_fan_kui: RecommendationFeedbackState = {
    dislikedTrackIds: bu_xi_huan_ge_qu_biao_shi_lie_biao,
    dislikedArtists: xian_liang_ge_shou_ying_she,
    skippedTracks: xian_liang_tiao_guo_ying_she,
    recentImpressions: xian_liang_pu_guang_ying_she,
    explorationSuccessCount: Math.max(zuo_ce_zhuang_tai.explorationSuccessCount ?? 0, you_ce_zhuang_tai.explorationSuccessCount ?? 0),
    explorationTotalCount: Math.max(zuo_ce_zhuang_tai.explorationTotalCount ?? 0, you_ce_zhuang_tai.explorationTotalCount ?? 0),
    updatedAt: Math.max(zuo_ce_zhuang_tai.updatedAt, you_ce_zhuang_tai.updatedAt),
  }
  if (tui_jian_mo_shi) he_bing_fan_kui.mode = tui_jian_mo_shi
  return he_bing_fan_kui
}

// 合并自定义音源接口列表与选中状态
export function mergeUserApis(ben_di_shu_ju: UserApisDomainData, yun_duan_shu_ju: UserApisDomainData): UserApisDomainData {
  const jie_kou_ying_she = new Map(yun_duan_shu_ju.apis.map(jie_kou_xiang => [jie_kou_xiang.id, jie_kou_xiang]))
  for (const jie_kou_xiang of ben_di_shu_ju.apis) {
    jie_kou_ying_she.set(jie_kou_xiang.id, { ...jie_kou_ying_she.get(jie_kou_xiang.id), ...jie_kou_xiang })
  }
  const xuan_zhong_jie_kou_biao_shi = ben_di_shu_ju.selectedApiId && jie_kou_ying_she.has(ben_di_shu_ju.selectedApiId)
    ? ben_di_shu_ju.selectedApiId
    : yun_duan_shu_ju.selectedApiId
  return {
    apis: [...jie_kou_ying_she.values()],
    selectedApiId: xuan_zhong_jie_kou_biao_shi,
    updatedAt: Math.max(ben_di_shu_ju.updatedAt, yun_duan_shu_ju.updatedAt),
  }
}

// 按更新时间取最新设置域数据
export function mergeSettings(ben_di_shu_ju: SettingsDomainData, yun_duan_shu_ju: SettingsDomainData): SettingsDomainData {
  return ben_di_shu_ju.updatedAt >= yun_duan_shu_ju.updatedAt ? ben_di_shu_ju : yun_duan_shu_ju
}

// 按同步域分发合并逻辑
function he_bing_dan_ge_tong_bu_yu(tong_bu_yu: SyncDomain, ben_di_shu_ju: SyncDomainData, yun_duan_shu_ju: SyncDomainData): SyncDomainData {
  switch (tong_bu_yu) {
    case 'playlists': return mergePlaylists(ben_di_shu_ju as PlaylistsDomainData, yun_duan_shu_ju as PlaylistsDomainData)
    case 'recentTracks': return mergeRecentTracks(ben_di_shu_ju as RecentTracksDomainData, yun_duan_shu_ju as RecentTracksDomainData)
    case 'preferences': return mergePreferences(ben_di_shu_ju as PreferencesDomainData, yun_duan_shu_ju as PreferencesDomainData)
    case 'userApis': return mergeUserApis(ben_di_shu_ju as UserApisDomainData, yun_duan_shu_ju as UserApisDomainData)
    case 'settings': return mergeSettings(ben_di_shu_ju as SettingsDomainData, yun_duan_shu_ju as SettingsDomainData)
  }
}

// 根据冲突策略合并完整同步快照
export function mergeSnapshot(ben_di_kuai_zhao: SyncSnapshot, yun_duan_kuai_zhao: SyncSnapshot, chong_tu_ce_lve: SyncConflictStrategy = 'merge'): SyncSnapshot {
  const he_bing_jie_guo: SyncSnapshot = {}
  const tong_bu_yu_ji_he = new Set([...Object.keys(ben_di_kuai_zhao), ...Object.keys(yun_duan_kuai_zhao)] as SyncDomain[])
  for (const tong_bu_yu of tong_bu_yu_ji_he) {
    const ben_di_yu_shu_ju = ben_di_kuai_zhao[tong_bu_yu]
    const yun_duan_yu_shu_ju = yun_duan_kuai_zhao[tong_bu_yu]
    if (!ben_di_yu_shu_ju) he_bing_jie_guo[tong_bu_yu] = yun_duan_yu_shu_ju
    else if (!yun_duan_yu_shu_ju) he_bing_jie_guo[tong_bu_yu] = ben_di_yu_shu_ju
    else if (chong_tu_ce_lve === 'local') he_bing_jie_guo[tong_bu_yu] = ben_di_yu_shu_ju
    else if (chong_tu_ce_lve === 'cloud') he_bing_jie_guo[tong_bu_yu] = yun_duan_yu_shu_ju
    else he_bing_jie_guo[tong_bu_yu] = he_bing_dan_ge_tong_bu_yu(tong_bu_yu, ben_di_yu_shu_ju, yun_duan_yu_shu_ju)
  }
  return he_bing_jie_guo
}
