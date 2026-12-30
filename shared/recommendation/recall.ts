import {
  getModePolicy,
  getTimeBucket,
  getTrackDedupeKey,
  isArtistCollectionPlaylist,
  isSingleArtistDominatedTracks,
  normalizeText,
  splitArtists,
} from './features'
import { enrichProfileWithOfficialTags } from './profile'
import type {
  CanonicalPlaylist,
  CanonicalTrack,
  CandidateContext,
  RecallChannel,
  RecallPlan,
  RecommendationMode,
  RecommendationProfile,
  RecommendationProvider,
} from './types'

export interface RecallOptions {
  now?: number
  timeBucket?: ReturnType<typeof getTimeBucket>
  page?: number
  limitPerQuery?: number
  maxResults?: number
  mode?: RecommendationMode
  budgetMs?: number
}

export interface RecallResult {
  tracks: CanonicalTrack[]
  contexts: Map<string, CandidateContext>
  enrichedProfile?: RecommendationProfile
}

const yu_zhong_cha_xun_ci: Record<string, string> = {
  zh: '华语',
  yue: '粤语',
  en: '欧美',
  ja: '日语',
  ko: '韩语',
  ru: '俄语',
}

const feng_ge_cha_xun_ci: Record<string, string> = {
  rnb: 'R&B',
  rap: '说唱',
  rock: '摇滚',
  electronic: '电子',
  folk: '民谣',
  jazz: '爵士',
  classical: '古典',
  anime: 'ACG',
  instrumental: '纯音乐',
  ost: '影视原声',
  guofeng: '国风',
  metal: '金属',
  country: '乡村',
  pop: '流行',
}

const qing_xu_cha_xun_ci: Record<string, string> = {
  chill: '治愈',
  sad: '伤感',
  energetic: '节奏',
  night: '深夜',
  nostalgic: '怀旧',
  focus: '专注',
  romantic: '浪漫',
}

const shi_duan_mo_ren_cha_xun: Record<ReturnType<typeof getTimeBucket>, string> = {
  morning: '清晨 轻松',
  daytime: '专注 轻快',
  evening: '日落 舒缓',
  late_night: '深夜 治愈',
}

// 限时执行异步任务，超时返回兜底值且立即清理定时器
async function dai_chao_shi_zhi_xing<T>(yi_bu_ren_wu: () => Promise<T>, chao_shi_hao_miao: number, dou_di_zhi: T): Promise<T> {
  let ding_shi_qi: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      yi_bu_ren_wu().catch(() => dou_di_zhi),
      new Promise<T>(resolve => {
        ding_shi_qi = setTimeout(() => { resolve(dou_di_zhi) }, Math.max(150, chao_shi_hao_miao))
      }),
    ])
  } finally {
    if (ding_shi_qi !== undefined) clearTimeout(ding_shi_qi)
  }
}

// 有限并发调度器：平滑瞬时请求洪峰与端侧解析压力，同时保持顺序与结果一致
async function bing_fa_zhi_xing<T, R>(
  lie_biao: T[],
  zui_da_bing_fa: number,
  zhi_xing_qi: (xiang: T, suo_yin: number) => Promise<R>,
): Promise<R[]> {
  if (!lie_biao.length) return []
  const jie_guo = new Array<R>(lie_biao.length)
  let xia_yi_suo_yin = 0
  const gong_zuo_shu = Math.max(1, Math.min(zui_da_bing_fa, lie_biao.length))
  await Promise.all(Array.from({ length: gong_zuo_shu }, async() => {
    while (xia_yi_suo_yin < lie_biao.length) {
      const dang_qian = xia_yi_suo_yin++
      jie_guo[dang_qian] = await zhi_xing_qi(lie_biao[dang_qian], dang_qian)
    }
  }))
  return jie_guo
}

// 去重添加单条召回查询计划
function tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao: RecallPlan[], zhao_hui_tong_dao: RecallChannel, cha_xun_ci: string, ye_ma = 1, mei_ye_shu_liang = 15): void {
  const qu_kong_cha_xun_ci = cha_xun_ci.trim()
  if (qu_kong_cha_xun_ci && !ji_hua_lie_biao.some(ji_hua => ji_hua.channel === zhao_hui_tong_dao && ji_hua.query === qu_kong_cha_xun_ci)) {
    ji_hua_lie_biao.push({ channel: zhao_hui_tong_dao, query: qu_kong_cha_xun_ci, page: ye_ma, limit: mei_ye_shu_liang })
  }
}

// 挑选跨歌手多样化的高参与种子歌曲（避免全部种子来自同一歌手）
function xuan_ze_zhong_zi_ge_qu(yong_hu_hua_xiang: RecommendationProfile, shang_xian = 3): CanonicalTrack[] {
  const yuan_shi_zhong_zi = yong_hu_hua_xiang.seedTracks ?? []
  if (!yuan_shi_zhong_zi.length) return []
  const yi_xuan_ge_qu: CanonicalTrack[] = []
  const yi_xuan_ge_shou = new Set<string>()
  for (const xiang of yuan_shi_zhong_zi) {
    const zhu_ge_shou = normalizeText(splitArtists(xiang.track.singer)[0])
    if (!yi_xuan_ge_shou.has(zhu_ge_shou)) {
      yi_xuan_ge_qu.push(xiang.track)
      if (zhu_ge_shou) yi_xuan_ge_shou.add(zhu_ge_shou)
      if (yi_xuan_ge_qu.length >= shang_xian) return yi_xuan_ge_qu
    }
  }
  for (const xiang of yuan_shi_zhong_zi) {
    if (!yi_xuan_ge_qu.some(ge_qu => getTrackDedupeKey(ge_qu) === getTrackDedupeKey(xiang.track))) {
      yi_xuan_ge_qu.push(xiang.track)
      if (yi_xuan_ge_qu.length >= shang_xian) break
    }
  }
  return yi_xuan_ge_qu
}

// 基于用户画像与当前时段生成多通道召回计划（以跨歌手、风格/情绪、歌单合辑与探索为主，严控歌手直搜）
export function buildRecallPlan(yong_hu_hua_xiang: RecommendationProfile, zhao_hui_xuan_xiang: RecallOptions = {}): RecallPlan[] {
  const dang_qian_shi_jian_duan = zhao_hui_xuan_xiang.timeBucket ?? getTimeBucket(zhao_hui_xuan_xiang.now ?? Date.now())
  const mo_shi_ce_lve = getModePolicy(zhao_hui_xuan_xiang.mode ?? 'balanced', Boolean(yong_hu_hua_xiang.isSparseHistory))
  const ye_ma = zhao_hui_xuan_xiang.page ?? 1
  const ji_hua_lie_biao: RecallPlan[] = []

  const shou_xuan_yu_zhong_biao_shi = yong_hu_hua_xiang.timeBuckets[dang_qian_shi_jian_duan].topLanguages[0] ?? yong_hu_hua_xiang.languages[0]?.id ?? ''
  const yu_zhong_ci = yu_zhong_cha_xun_ci[shou_xuan_yu_zhong_biao_shi] ?? ''

  // 1. 风格/情绪场景扩展通道（跨歌手核心搜索通道）
  const chang_jing_feng_ge_lie_biao = [
    ...new Set([
      ...yong_hu_hua_xiang.timeBuckets[dang_qian_shi_jian_duan].topStyles.slice(0, 2),
      ...yong_hu_hua_xiang.styles.slice(0, 3).map(feng_ge_xiang => feng_ge_xiang.id),
    ]),
  ]
  for (const feng_ge_biao_shi_2 of chang_jing_feng_ge_lie_biao.slice(0, 3)) {
    const feng_ge_ci = feng_ge_cha_xun_ci[feng_ge_biao_shi_2] ?? feng_ge_biao_shi_2
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'scene_style', [yu_zhong_ci, feng_ge_ci].filter(Boolean).join(' '), ye_ma, 15)
  }
  const qing_xu_biao_shi = yong_hu_hua_xiang.timeBuckets[dang_qian_shi_jian_duan].topMoods[0] ?? yong_hu_hua_xiang.moods[0]?.id
  if (qing_xu_biao_shi) {
    const qing_xu_ci = qing_xu_cha_xun_ci[qing_xu_biao_shi] ?? qing_xu_biao_shi
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'scene_style', [yu_zhong_ci, qing_xu_ci, '精选'].filter(Boolean).join(' '), ye_ma, 15)
  } else if (!chang_jing_feng_ge_lie_biao.length) {
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'scene_style', [yu_zhong_ci, shi_duan_mo_ren_cha_xun[dang_qian_shi_jian_duan]].filter(Boolean).join(' '), ye_ma, 15)
  }

  // 2. 歌单共现通道查询词（只使用风格/情绪/语种合辑词，禁止使用种子歌手名防止命中歌手全集）
  for (const feng_ge_biao_shi of chang_jing_feng_ge_lie_biao.slice(0, 2)) {
    const feng_ge_ci = feng_ge_cha_xun_ci[feng_ge_biao_shi] ?? feng_ge_biao_shi
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'playlist_cooccurrence', [yu_zhong_ci, feng_ge_ci].filter(Boolean).join(' '), ye_ma, 10)
  }
  if (qing_xu_biao_shi) {
    const qing_xu_ci = qing_xu_cha_xun_ci[qing_xu_biao_shi] ?? qing_xu_biao_shi
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'playlist_cooccurrence', [yu_zhong_ci, qing_xu_ci].filter(Boolean).join(' '), ye_ma, 10)
  }
  if (!ji_hua_lie_biao.some(ji_hua => ji_hua.channel === 'playlist_cooccurrence')) {
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'playlist_cooccurrence', yu_zhong_ci ? `${yu_zhong_ci} 精选` : '华语 精选', ye_ma, 10)
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'playlist_cooccurrence', shi_duan_mo_ren_cha_xun[dang_qian_shi_jian_duan], ye_ma, 10)
  }

  // 3. 探索新声通道
  tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'exploration', yu_zhong_ci ? `热门${yu_zhong_ci}` : '热门歌曲', ye_ma, 15)
  tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'exploration', '新歌推荐', ye_ma, 15)
  tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'exploration', yu_zhong_ci ? `${yu_zhong_ci} 宝藏歌曲` : '宝藏歌曲', ye_ma, 12)

  // 4. 克制的同歌手深挖通道（严控数量与条数：大胆破圈模式不主动搜歌手；少历史最多 1 位且仅 6 首）
  if (mo_shi_ce_lve.mode !== 'discovery' && yong_hu_hua_xiang.artists.length) {
    const ge_shou_shang_xian = yong_hu_hua_xiang.isSparseHistory ? 1 : (mo_shi_ce_lve.mode === 'taste' ? 2 : 1)
    const mei_ge_shou_tiao_shu = yong_hu_hua_xiang.isSparseHistory ? 6 : 8
    for (const ge_shou_xiang of yong_hu_hua_xiang.artists.slice(0, ge_shou_shang_xian)) {
      tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'artist_deep', ge_shou_xiang.name, ye_ma, mei_ge_shou_tiao_shu)
    }
  }

  return ji_hua_lie_biao.slice(0, 14)
}

// 复用已计算的去重键获取或初始化候选歌曲上下文
function huo_qu_hou_xuan_shang_xia_wen(
  shang_xia_wen_ying_she: Map<string, CandidateContext>,
  qu_zhong_jian: string,
  zhao_hui_tong_dao: RecallChannel,
  pai_ming_wei_zhi: number,
): CandidateContext {
  const dang_qian_shang_xia_wen = shang_xia_wen_ying_she.get(qu_zhong_jian) ?? {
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
    isNostalgia: false,
    isExploration: false,
  }
  dang_qian_shang_xia_wen.hits += 1
  dang_qian_shang_xia_wen.bestRank = Math.min(dang_qian_shang_xia_wen.bestRank, pai_ming_wei_zhi)
  dang_qian_shang_xia_wen.channels.add(zhao_hui_tong_dao)
  shang_xia_wen_ying_she.set(qu_zhong_jian, dang_qian_shang_xia_wen)
  return dang_qian_shang_xia_wen
}

// 执行多通道并发候选歌曲召回（真相似曲 + 真跨歌手歌单共现 + 官方标签反哺 + 限时预算）
export async function runMultiChannelRecall(
  shu_ju_ti_gong_fang: RecommendationProvider,
  yong_hu_hua_xiang: RecommendationProfile,
  zhao_hui_xuan_xiang: RecallOptions = {},
): Promise<RecallResult> {
  const dang_qian_shi_jian = zhao_hui_xuan_xiang.now ?? Date.now()
  const dang_qian_shi_jian_duan = zhao_hui_xuan_xiang.timeBucket ?? getTimeBucket(dang_qian_shi_jian)
  const zong_yu_suan_hao_miao = Math.max(800, zhao_hui_xuan_xiang.budgetMs ?? 2500)
  const kai_shi_shi_jian = Date.now()
  const sheng_yu_yu_suan = (zui_da_dan_bu: number) => Math.max(250, Math.min(zui_da_dan_bu, zong_yu_suan_hao_miao - (Date.now() - kai_shi_shi_jian)))

  const hou_xuan_ge_qu_ying_she = new Map<string, CanonicalTrack>()
  const shang_xia_wen_ying_she = new Map<string, CandidateContext>()
  const ping_bi_ge_qu_biao_shi_ji_he = new Set(yong_hu_hua_xiang.blockedTrackIds)
  const zui_jin_ge_qu_jian_ji_he = new Set(yong_hu_hua_xiang.recentTrackKeys)
  const zhong_zi_ge_shou_jian_ji_he = new Set(
    yong_hu_hua_xiang.seedArtistKeys ?? yong_hu_hua_xiang.artists.map(ge_shou => normalizeText(ge_shou.name)).filter(Boolean),
  )
  const zhong_zi_ge_shou_ming_lie_biao = yong_hu_hua_xiang.artists.map(ge_shou => ge_shou.name)
  const zhong_zi_ge_qu_lie_biao = xuan_ze_zhong_zi_ge_qu(yong_hu_hua_xiang, 3)

  const shi_fou_zhong_zi_ge_shou = (ge_qu: CanonicalTrack): boolean => {
    if (!zhong_zi_ge_shou_jian_ji_he.size) return false
    return splitArtists(ge_qu.singer).map(normalizeText).some(jian => zhong_zi_ge_shou_jian_ji_he.has(jian))
  }

  const tian_jia_hou_xuan_ge_qu = (
    hou_xuan_ge_qu: CanonicalTrack,
    zhao_hui_tong_dao: RecallChannel,
    pai_ming_wei_zhi: number,
    fu_jia_shang_xia_wen?: Partial<CandidateContext>,
    yi_you_qu_zhong_jian?: string,
  ) => {
    if (!hou_xuan_ge_qu?.id || !hou_xuan_ge_qu.name || !hou_xuan_ge_qu.singer) return
    if (ping_bi_ge_qu_biao_shi_ji_he.has(hou_xuan_ge_qu.id)) return
    const qu_zhong_jian = yi_you_qu_zhong_jian ?? getTrackDedupeKey(hou_xuan_ge_qu)
    if (zui_jin_ge_qu_jian_ji_he.has(qu_zhong_jian)) return
    if (!hou_xuan_ge_qu_ying_she.has(qu_zhong_jian)) {
      hou_xuan_ge_qu_ying_she.set(qu_zhong_jian, hou_xuan_ge_qu)
    }
    const shang_xia_wen = huo_qu_hou_xuan_shang_xia_wen(shang_xia_wen_ying_she, qu_zhong_jian, zhao_hui_tong_dao, pai_ming_wei_zhi)
    shang_xia_wen.isSeedArtist = shi_fou_zhong_zi_ge_shou(hou_xuan_ge_qu)
    if (fu_jia_shang_xia_wen) {
      if (fu_jia_shang_xia_wen.similarScore) {
        shang_xia_wen.similarScore = (shang_xia_wen.similarScore ?? 0) + fu_jia_shang_xia_wen.similarScore
      }
      if (fu_jia_shang_xia_wen.similarSeedNames?.length) {
        shang_xia_wen.similarSeedNames = [...new Set([...(shang_xia_wen.similarSeedNames ?? []), ...fu_jia_shang_xia_wen.similarSeedNames])].slice(0, 3)
      }
      if (fu_jia_shang_xia_wen.sourceTags?.length) {
        shang_xia_wen.sourceTags = [...new Set([...(shang_xia_wen.sourceTags ?? []), ...fu_jia_shang_xia_wen.sourceTags])].slice(0, 6)
      }
      if (fu_jia_shang_xia_wen.cooccurrenceCount) {
        shang_xia_wen.cooccurrenceCount = Math.max(shang_xia_wen.cooccurrenceCount, fu_jia_shang_xia_wen.cooccurrenceCount)
      }
      if (fu_jia_shang_xia_wen.cooccurrenceScore) {
        shang_xia_wen.cooccurrenceScore = Math.max(shang_xia_wen.cooccurrenceScore, fu_jia_shang_xia_wen.cooccurrenceScore)
      }
      if (fu_jia_shang_xia_wen.cooccurrencePlaylistCount) {
        shang_xia_wen.cooccurrencePlaylistCount = Math.max(shang_xia_wen.cooccurrencePlaylistCount, fu_jia_shang_xia_wen.cooccurrencePlaylistCount)
      }
      if (fu_jia_shang_xia_wen.cooccurrenceSeedNames?.length) {
        shang_xia_wen.cooccurrenceSeedNames = [...new Set([...shang_xia_wen.cooccurrenceSeedNames, ...fu_jia_shang_xia_wen.cooccurrenceSeedNames])].slice(0, 3)
      }
      if (fu_jia_shang_xia_wen.sourcePlaylistNames?.length) {
        shang_xia_wen.sourcePlaylistNames = [...new Set([...shang_xia_wen.sourcePlaylistNames, ...fu_jia_shang_xia_wen.sourcePlaylistNames])].slice(0, 3)
      }
      if (fu_jia_shang_xia_wen.isNostalgia) shang_xia_wen.isNostalgia = true
      if (fu_jia_shang_xia_wen.isExploration && !shang_xia_wen.channels.has('similar_song') && !shang_xia_wen.channels.has('playlist_cooccurrence')) {
        shang_xia_wen.isExploration = true
      }
      shang_xia_wen.channels.add(zhao_hui_tong_dao)
    }
  }

  // 阶段 1（并发）：真实相似歌曲 + 真实包含歌单（获取官方标签） + 榜单 + 怀旧种子
  const guan_fang_biao_qian_quan_zhong = new Map<string, number>()
  const zhong_zi_biao_qian_ying_she = new Map<string, Set<string>>()
  const zhen_shi_ge_dan_chi: Array<{ playlist: CanonicalPlaylist, seedName: string }> = []
  const xiang_si_hou_xuan_zhong_zi_guan_lian: Array<{ key: string, seedKey: string }> = []

  const xiang_si_ge_qu_ren_wu = (async() => {
    if (!shu_ju_ti_gong_fang.getSimilarSongs || !zhong_zi_ge_qu_lie_biao.length) return
    const jie_guo_er_wei = await Promise.all(
      zhong_zi_ge_qu_lie_biao.map(async zhong_zi => ({
        seed: zhong_zi,
        tracks: await dai_chao_shi_zhi_xing(async() => shu_ju_ti_gong_fang.getSimilarSongs!(zhong_zi, 15), Math.min(1500, zong_yu_suan_hao_miao * 0.65), []),
      })),
    )
    for (const { seed: zhong_zi_3, tracks: qu_mu_lie_biao_2 } of jie_guo_er_wei) {
      const zhong_zi_jian = getTrackDedupeKey(zhong_zi_3)
      qu_mu_lie_biao_2.forEach((ge_qu, pai_ming) => {
        const wei_zhi_fen = 1.6 / (1 + pai_ming * 0.16)
        const kua_ge_shou_bei_lv = shi_fou_zhong_zi_ge_shou(ge_qu) ? 0.45 : 1.0
        const qu_zhong_jian = getTrackDedupeKey(ge_qu)
        tian_jia_hou_xuan_ge_qu(ge_qu, 'similar_song', pai_ming, {
          similarSeedNames: [zhong_zi_3.name],
          similarScore: wei_zhi_fen * kua_ge_shou_bei_lv,
        }, qu_zhong_jian)
        xiang_si_hou_xuan_zhong_zi_guan_lian.push({ key: qu_zhong_jian, seedKey: zhong_zi_jian })
      })
    }
  })()

  const xiang_si_ge_dan_yuan_shu_ju_ren_wu = (async() => {
    if (!shu_ju_ti_gong_fang.getSimilarPlaylists || !zhong_zi_ge_qu_lie_biao.length) return
    const jie_guo_er_wei = await Promise.all(
      zhong_zi_ge_qu_lie_biao.map(async zhong_zi => ({
        seed: zhong_zi,
        playlists: await dai_chao_shi_zhi_xing(async() => shu_ju_ti_gong_fang.getSimilarPlaylists!(zhong_zi, 6), Math.min(1300, zong_yu_suan_hao_miao * 0.55), []),
      })),
    )
    const yi_jian_ge_dan = new Set<string>()
    for (const { seed: zhong_zi_2, playlists: ge_dan_lie_biao } of jie_guo_er_wei) {
      const zhong_zi_jian = getTrackDedupeKey(zhong_zi_2)
      const zhong_zi_biao_qian_ji = zhong_zi_biao_qian_ying_she.get(zhong_zi_jian) ?? new Set<string>()
      zhong_zi_biao_qian_ying_she.set(zhong_zi_jian, zhong_zi_biao_qian_ji)
      for (const ge_dan of ge_dan_lie_biao) {
        if (!ge_dan?.id || !ge_dan.name) continue
        // 用真实歌单官方标签反哺画像（即使歌单后续被筛选，其官方标签也能帮助理解种子风格）
        const biao_qian_quan = Math.max(1, Math.log1p(Math.max(0, ge_dan.playCount ?? 1000)))
        for (const biao_qian of ge_dan.tags ?? []) {
          const qu_kong = biao_qian.trim()
          if (qu_kong) {
            guan_fang_biao_qian_quan_zhong.set(qu_kong, (guan_fang_biao_qian_quan_zhong.get(qu_kong) ?? 0) + biao_qian_quan)
            zhong_zi_biao_qian_ji.add(qu_kong)
          }
        }
        if (isArtistCollectionPlaylist(ge_dan, zhong_zi_ge_shou_ming_lie_biao)) continue
        const wei_yi_jian = `${ge_dan.source}:${ge_dan.id}`
        if (!yi_jian_ge_dan.has(wei_yi_jian)) {
          yi_jian_ge_dan.add(wei_yi_jian)
          zhen_shi_ge_dan_chi.push({ playlist: ge_dan, seedName: zhong_zi_2.name })
        }
      }
    }
  })()

  const bang_dan_ren_wu = (async() => {
    if (!shu_ju_ti_gong_fang.getChartTracks) return
    const bang_dan_ge_qu = await dai_chao_shi_zhi_xing(
      async() => shu_ju_ti_gong_fang.getChartTracks!(zhao_hui_xuan_xiang.maxResults ?? 60),
      Math.min(1500, zong_yu_suan_hao_miao * 0.65),
      [],
    )
    bang_dan_ge_qu.forEach((ge_qu, pai_ming) => {
      tian_jia_hou_xuan_ge_qu(ge_qu, 'exploration', pai_ming, { isExploration: true })
    })
  })()

  for (const huai_jiu_ge_qu of yong_hu_hua_xiang.nostalgiaSeeds) {
    tian_jia_hou_xuan_ge_qu(huai_jiu_ge_qu, 'nostalgia', 0, { isNostalgia: true })
  }

  // 等待第一阶段的相似歌单元数据返回，以便官方标签反哺画像并驱动阶段 2 精准扩展
  await xiang_si_ge_dan_yuan_shu_ju_ren_wu
  const fan_bu_hua_xiang = enrichProfileWithOfficialTags(yong_hu_hua_xiang, guan_fang_biao_qian_quan_zhong, dang_qian_shi_jian_duan)
  const zhao_hui_ji_hua_lie_biao = buildRecallPlan(fan_bu_hua_xiang, zhao_hui_xuan_xiang)

  // 阶段 2（全部并发）：真跨歌手歌单曲目 Swing 共现 + 场景/标签扩展 + 克制同歌手 + 探索词
  const ge_dan_gong_xian_ren_wu = (async() => {
    if (!shu_ju_ti_gong_fang.getPlaylistTracks) return
    let hou_xuan_ge_dan_xiang = [...zhen_shi_ge_dan_chi]
    // 仅当真实 simiPlaylist 不足 2 个时，按风格/情绪/语种搜索非歌手合辑歌单补齐
    if (hou_xuan_ge_dan_xiang.length < 2 && shu_ju_ti_gong_fang.searchPlaylists) {
      const gong_xian_ji_hua = zhao_hui_ji_hua_lie_biao.filter(ji_hua => ji_hua.channel === 'playlist_cooccurrence').slice(0, 2)
      const sou_suo_jie_guo = await Promise.all(
        gong_xian_ji_hua.map(async ji_hua => dai_chao_shi_zhi_xing(
          async() => shu_ju_ti_gong_fang.searchPlaylists!(ji_hua.query, 1, 8),
          sheng_yu_yu_suan(1000),
          [],
        )),
      )
      const yi_you_jian = new Set(hou_xuan_ge_dan_xiang.map(xiang => `${xiang.playlist.source}:${xiang.playlist.id}`))
      const mo_ren_zhong_zi_ming = zhong_zi_ge_qu_lie_biao[0]?.name ?? ''
      for (const ge_dan of sou_suo_jie_guo.flat()) {
        if (!ge_dan?.id || !ge_dan.name) continue
        if (isArtistCollectionPlaylist(ge_dan, zhong_zi_ge_shou_ming_lie_biao)) continue
        const jian = `${ge_dan.source}:${ge_dan.id}`
        if (!yi_you_jian.has(jian)) {
          yi_you_jian.add(jian)
          hou_xuan_ge_dan_xiang.push({ playlist: ge_dan, seedName: mo_ren_zhong_zi_ming })
        }
      }
    }
    const jing_xuan_ge_dan = hou_xuan_ge_dan_xiang
      .sort((qian_xiang, hou_xiang) => (Number.isFinite(hou_xiang.playlist.playCount) ? hou_xiang.playlist.playCount! : 0) - (Number.isFinite(qian_xiang.playlist.playCount) ? qian_xiang.playlist.playCount! : 0))
      .slice(0, 4)
    if (!jing_xuan_ge_dan.length) return

    const ge_dan_qu_mu_er_wei = await bing_fa_zhi_xing(
      jing_xuan_ge_dan,
      2,
      async xiang => ({
        ...xiang,
        tracks: await dai_chao_shi_zhi_xing(async() => shu_ju_ti_gong_fang.getPlaylistTracks!(xiang.playlist, 60), sheng_yu_yu_suan(1400), []),
      }),
    )

    const gong_xian_tong_ji_ying_she = new Map<string, {
      qu_zhong_jian: string
      track: CanonicalTrack
      count: number
      score: number
      names: string[]
      seedNames: string[]
      tags: string[]
    }>()

    for (const { playlist: ge_dan_2, seedName: zhong_zi_ming_cheng, tracks: qu_mu_lie_biao } of ge_dan_qu_mu_er_wei) {
      if (!qu_mu_lie_biao.length) continue
      // 拉到曲目后二次质检：单歌手占比 > 45% 的歌单视为歌手合集，直接剔除
      if (isSingleArtistDominatedTracks(qu_mu_lie_biao, 0.45)) continue
      const an_quan_bo_fang_liang = Number.isFinite(ge_dan_2.playCount) ? Math.max(0, ge_dan_2.playCount!) : 0
      const an_quan_qu_mu_zong_shu = Number.isFinite(ge_dan_2.total) ? Math.max(1, ge_dan_2.total!) : qu_mu_lie_biao.length
      const ge_dan_ji_chu_quan_zhong = Math.max(0.4, Math.log1p(an_quan_bo_fang_liang) / Math.log2(2 + an_quan_qu_mu_zong_shu))
      const ge_dan_biao_qian = ge_dan_2.tags ?? []

      qu_mu_lie_biao.forEach((ge_qu, pai_ming) => {
        if (!ge_qu?.id || ping_bi_ge_qu_biao_shi_ji_he.has(ge_qu.id)) return
        const qu_zhong_jian = getTrackDedupeKey(ge_qu)
        if (zui_jin_ge_qu_jian_ji_he.has(qu_zhong_jian)) return
        const kua_ge_shou_xi_shu = shi_fou_zhong_zi_ge_shou(ge_qu) ? 0.25 : 1.0
        const tong_ji_xiang = gong_xian_tong_ji_ying_she.get(qu_zhong_jian) ?? {
          qu_zhong_jian,
          track: ge_qu,
          count: 0,
          score: 0,
          names: [],
          seedNames: [],
          tags: [],
        }
        tong_ji_xiang.count += 1
        tong_ji_xiang.score += ge_dan_ji_chu_quan_zhong * (1 / (1 + pai_ming * 0.08)) * kua_ge_shou_xi_shu
        if (ge_dan_2.name && !tong_ji_xiang.names.includes(ge_dan_2.name)) tong_ji_xiang.names.push(ge_dan_2.name)
        if (zhong_zi_ming_cheng && !tong_ji_xiang.seedNames.includes(zhong_zi_ming_cheng)) tong_ji_xiang.seedNames.push(zhong_zi_ming_cheng)
        for (const biao_qian of ge_dan_biao_qian) {
          if (biao_qian && !tong_ji_xiang.tags.includes(biao_qian)) tong_ji_xiang.tags.push(biao_qian)
        }
        gong_xian_tong_ji_ying_she.set(qu_zhong_jian, tong_ji_xiang)
      })
    }

    const pai_xu_gong_xian = [...gong_xian_tong_ji_ying_she.values()]
      .sort((qian_xiang, hou_xiang) => hou_xiang.score - qian_xiang.score)
      .slice(0, zhao_hui_xuan_xiang.maxResults ?? 120)

    for (const tong_ji_xiang of pai_xu_gong_xian) {
      tian_jia_hou_xuan_ge_qu(
        tong_ji_xiang.track,
        'playlist_cooccurrence',
        0,
        {
          cooccurrenceCount: tong_ji_xiang.count,
          cooccurrenceScore: tong_ji_xiang.score,
          cooccurrenceSeedNames: tong_ji_xiang.seedNames.slice(0, 3),
          cooccurrencePlaylistCount: tong_ji_xiang.count,
          sourcePlaylistNames: tong_ji_xiang.names.slice(0, 3),
          sourceTags: tong_ji_xiang.tags.slice(0, 5),
        },
        tong_ji_xiang.qu_zhong_jian,
      )
    }
  })()

  const sou_suo_tong_dao_ren_wu = (async() => {
    const sou_suo_ji_hua = zhao_hui_ji_hua_lie_biao.filter(
      ji_hua => ji_hua.channel === 'scene_style' || ji_hua.channel === 'artist_deep' || ji_hua.channel === 'exploration',
    )
    await bing_fa_zhi_xing(sou_suo_ji_hua, 4, async ji_hua => {
      const jie_guo = await dai_chao_shi_zhi_xing(
        async() => shu_ju_ti_gong_fang.searchSongs(ji_hua.query, ji_hua.page ?? 1, ji_hua.limit ?? zhao_hui_xuan_xiang.limitPerQuery ?? 15),
        sheng_yu_yu_suan(1400),
        [],
      )
      jie_guo.forEach((ge_qu, pai_ming) => {
        tian_jia_hou_xuan_ge_qu(
          ge_qu,
          ji_hua.channel,
          pai_ming,
          ji_hua.channel === 'exploration' ? { isExploration: true } : undefined,
        )
      })
    })
  })()

  await Promise.allSettled([xiang_si_ge_qu_ren_wu, bang_dan_ren_wu, ge_dan_gong_xian_ren_wu, sou_suo_tong_dao_ren_wu])

  // 将种子的官方歌单标签同步透传给对应 simiSong 候选，避免跨歌手真相似曲因自身歌名无风格词而被单歌单共现反超
  for (const { key: jian_ming, seedKey: zhong_zi_jian_ming } of xiang_si_hou_xuan_zhong_zi_guan_lian) {
    const shang_xia_wen = shang_xia_wen_ying_she.get(jian_ming)
    const zhong_zi_biao_qian = zhong_zi_biao_qian_ying_she.get(zhong_zi_jian_ming)
    if (shang_xia_wen && zhong_zi_biao_qian?.size) {
      shang_xia_wen.sourceTags = [...new Set([...(shang_xia_wen.sourceTags ?? []), ...zhong_zi_biao_qian])].slice(0, 6)
    }
  }

  // 冷启动或全路空结果兜底：仅走热门合辑歌单，绝不回退到种子歌手搜索
  if (!hou_xuan_ge_qu_ying_she.size && shu_ju_ti_gong_fang.getHotPlaylists && shu_ju_ti_gong_fang.getPlaylistTracks) {
    const re_men_ge_dan_lie_biao = await dai_chao_shi_zhi_xing(async() => shu_ju_ti_gong_fang.getHotPlaylists?.(4) ?? Promise.resolve([]), 1200, [])
    const ge_dan_qu_mu_lie_biao = await Promise.all(
      re_men_ge_dan_lie_biao
        .filter(ge_dan => !isArtistCollectionPlaylist(ge_dan, zhong_zi_ge_shou_ming_lie_biao))
        .slice(0, 4)
        .map(async ge_dan => dai_chao_shi_zhi_xing(async() => shu_ju_ti_gong_fang.getPlaylistTracks?.(ge_dan, 40) ?? Promise.resolve([]), 1200, [])),
    )
    ge_dan_qu_mu_lie_biao.flat().forEach((ge_qu, pai_ming) => {
      tian_jia_hou_xuan_ge_qu(ge_qu, 'exploration', pai_ming, { isExploration: true })
    })
  }

  return {
    tracks: [...hou_xuan_ge_qu_ying_she.values()],
    contexts: new Map(shang_xia_wen_ying_she),
    enrichedProfile: fan_bu_hua_xiang,
  }
}
