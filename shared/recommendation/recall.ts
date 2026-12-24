import { getTimeBucket, getTrackDedupeKey } from './features'
import type { CanonicalTrack, CandidateContext, RecallChannel, RecallPlan, RecommendationProfile, RecommendationProvider } from './types'

export interface RecallOptions {
  now?: number
  timeBucket?: ReturnType<typeof getTimeBucket>
  page?: number
  limitPerQuery?: number
  maxResults?: number
}

export interface RecallResult {
  tracks: CanonicalTrack[]
  contexts: Map<string, CandidateContext>
}

// 去重添加单条召回查询计划
function tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao: RecallPlan[], zhao_hui_tong_dao: RecallChannel, cha_xun_ci: string, ye_ma = 1, mei_ye_shu_liang = 15): void {
  const qu_kong_cha_xun_ci = cha_xun_ci.trim()
  if (qu_kong_cha_xun_ci && !ji_hua_lie_biao.some(ji_hua => ji_hua.channel === zhao_hui_tong_dao && ji_hua.query === qu_kong_cha_xun_ci)) {
    ji_hua_lie_biao.push({ channel: zhao_hui_tong_dao, query: qu_kong_cha_xun_ci, page: ye_ma, limit: mei_ye_shu_liang })
  }
}

// 基于用户画像与当前时段生成多通道召回计划
export function buildRecallPlan(yong_hu_hua_xiang: RecommendationProfile, zhao_hui_xuan_xiang: RecallOptions = {}): RecallPlan[] {
  const dang_qian_shi_jian_duan = zhao_hui_xuan_xiang.timeBucket ?? getTimeBucket(zhao_hui_xuan_xiang.now ?? Date.now())
  const ji_hua_lie_biao: RecallPlan[] = []
  for (const ge_shou_xiang of yong_hu_hua_xiang.artists.slice(0, 4)) {
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'artist_deep', ge_shou_xiang.name, zhao_hui_xuan_xiang.page ?? 1)
  }
  const chang_jing_feng_ge_lie_biao = yong_hu_hua_xiang.timeBuckets[dang_qian_shi_jian_duan].topStyles
    .slice(0, 2)
    .concat(yong_hu_hua_xiang.styles.slice(0, 2).map(feng_ge_xiang => feng_ge_xiang.id))
  for (const feng_ge_id of chang_jing_feng_ge_lie_biao) {
    const shou_xuan_yu_zhong = yong_hu_hua_xiang.timeBuckets[dang_qian_shi_jian_duan].topLanguages[0] ?? yong_hu_hua_xiang.languages[0]?.id ?? ''
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'scene_style', [feng_ge_id, shou_xuan_yu_zhong].filter(Boolean).join(' '))
  }
  for (const zui_jin_jian of yong_hu_hua_xiang.recentTrackKeys.slice(0, 3)) {
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'item_to_item', zui_jin_jian.replace('::', ' '))
  }
  for (const zhuan_ji_xiang of yong_hu_hua_xiang.albums.slice(0, 2)) {
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'album', zhuan_ji_xiang.name)
  }
  for (const ci_yuan_xiang of yong_hu_hua_xiang.tokens.slice(0, 2)) {
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'exploration', ci_yuan_xiang.id)
  }
  const zhu_yao_yu_zhong = yong_hu_hua_xiang.languages[0]?.id ?? ''
  tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'exploration', zhu_yao_yu_zhong ? `热门${zhu_yao_yu_zhong}` : '热门歌曲')
  tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'exploration', '新歌推荐')
  for (const ge_shou_xiang of yong_hu_hua_xiang.artists.slice(0, 2)) {
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'playlist_cooccurrence', ge_shou_xiang.name)
  }
  for (const feng_ge_xiang of yong_hu_hua_xiang.styles.slice(0, 2)) {
    tian_jia_zhao_hui_ji_hua(ji_hua_lie_biao, 'playlist_cooccurrence', feng_ge_xiang.id)
  }
  return ji_hua_lie_biao.slice(0, 20)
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
    isNostalgia: false,
    isExploration: false,
  }
  dang_qian_shang_xia_wen.hits += 1
  dang_qian_shang_xia_wen.bestRank = Math.min(dang_qian_shang_xia_wen.bestRank, pai_ming_wei_zhi)
  dang_qian_shang_xia_wen.channels.add(zhao_hui_tong_dao)
  shang_xia_wen_ying_she.set(qu_zhong_jian, dang_qian_shang_xia_wen)
  return dang_qian_shang_xia_wen
}

// 执行多通道并发候选歌曲召回
export async function runMultiChannelRecall(
  shu_ju_ti_gong_fang: RecommendationProvider,
  yong_hu_hua_xiang: RecommendationProfile,
  zhao_hui_xuan_xiang: RecallOptions = {},
): Promise<RecallResult> {
  const zhao_hui_ji_hua_lie_biao = buildRecallPlan(yong_hu_hua_xiang, zhao_hui_xuan_xiang)
  const hou_xuan_ge_qu_ying_she = new Map<string, CanonicalTrack>()
  const shang_xia_wen_ying_she = new Map<string, CandidateContext>()

  // 预先构建 Set 用于 O(1) 过滤屏蔽与近期已听歌曲
  const ping_bi_ge_qu_id_ji_he = new Set(yong_hu_hua_xiang.blockedTrackIds)
  const zui_jin_ge_qu_jian_ji_he = new Set(yong_hu_hua_xiang.recentTrackKeys)

  const tian_jia_hou_xuan_ge_qu = (
    hou_xuan_ge_qu: CanonicalTrack,
    zhao_hui_tong_dao: RecallChannel,
    pai_ming_wei_zhi: number,
    fu_jia_shang_xia_wen?: Partial<CandidateContext>,
    yi_you_qu_zhong_jian?: string,
  ) => {
    if (!hou_xuan_ge_qu?.id || !hou_xuan_ge_qu.name || !hou_xuan_ge_qu.singer) return
    if (ping_bi_ge_qu_id_ji_he.has(hou_xuan_ge_qu.id)) return
    const qu_zhong_jian = yi_you_qu_zhong_jian ?? getTrackDedupeKey(hou_xuan_ge_qu)
    if (zui_jin_ge_qu_jian_ji_he.has(qu_zhong_jian)) return
    if (!hou_xuan_ge_qu_ying_she.has(qu_zhong_jian)) {
      hou_xuan_ge_qu_ying_she.set(qu_zhong_jian, hou_xuan_ge_qu)
    }
    const shang_xia_wen = huo_qu_hou_xuan_shang_xia_wen(shang_xia_wen_ying_she, qu_zhong_jian, zhao_hui_tong_dao, pai_ming_wei_zhi)
    if (fu_jia_shang_xia_wen) {
      Object.assign(shang_xia_wen, fu_jia_shang_xia_wen)
      shang_xia_wen.channels.add(zhao_hui_tong_dao)
    }
  }

  const an_quan_zhi_xing = async <T>(yi_bu_ren_wu: () => Promise<T>, dou_di_zhi: T): Promise<T> => {
    try {
      return await yi_bu_ren_wu()
    } catch {
      return dou_di_zhi
    }
  }

  const tong_dao_ren_wu_jie_guo = await Promise.allSettled([
    (async() => {
      const chang_gui_ji_hua = zhao_hui_ji_hua_lie_biao.filter(
        ji_hua => ji_hua.channel === 'artist_deep' || ji_hua.channel === 'scene_style' || ji_hua.channel === 'item_to_item' || ji_hua.channel === 'album',
      )
      for (const ji_hua of chang_gui_ji_hua) {
        const sou_suo_jie_guo = await an_quan_zhi_xing(
          async() => shu_ju_ti_gong_fang.searchSongs(ji_hua.query, ji_hua.page ?? 1, ji_hua.limit ?? zhao_hui_xuan_xiang.limitPerQuery ?? 15),
          [],
        )
        sou_suo_jie_guo.forEach((ge_qu, pai_ming) => { tian_jia_hou_xuan_ge_qu(ge_qu, ji_hua.channel, pai_ming) })
      }
    })(),
    (async() => {
      if (!shu_ju_ti_gong_fang.searchPlaylists || !shu_ju_ti_gong_fang.getPlaylistTracks) return
      const gong_xian_ji_hua = zhao_hui_ji_hua_lie_biao.filter(ji_hua => ji_hua.channel === 'playlist_cooccurrence')
      const ge_dan_sou_suo_jie_guo = await Promise.all(
        gong_xian_ji_hua.map(async ji_hua => an_quan_zhi_xing(async() => shu_ju_ti_gong_fang.searchPlaylists!(ji_hua.query, 1, 10), [])),
      )
      const jing_xuan_ge_dan_lie_biao = [...new Map(ge_dan_sou_suo_jie_guo.flat().map(ge_dan => [`${ge_dan.source}:${ge_dan.id}`, ge_dan])).values()]
        .sort((qian_ge_dan, hou_ge_dan) => (Number.isFinite(hou_ge_dan.playCount) ? hou_ge_dan.playCount! : 0) - (Number.isFinite(qian_ge_dan.playCount) ? qian_ge_dan.playCount! : 0))
        .slice(0, 4)
      const zhong_zi_ming_cheng_lie_biao = gong_xian_ji_hua.map(ji_hua => ji_hua.query)
      const ge_dan_ge_qu_er_wei_lie_biao = await Promise.all(
        jing_xuan_ge_dan_lie_biao.map(async ge_dan => an_quan_zhi_xing(async() => shu_ju_ti_gong_fang.getPlaylistTracks!(ge_dan, 80), [])),
      )
      const gong_xian_tong_ji_ying_she = new Map<string, { qu_zhong_jian: string, track: CanonicalTrack, count: number, score: number, names: string[] }>()
      ge_dan_ge_qu_er_wei_lie_biao.forEach((ge_qu_lie_biao, ge_dan_xia_biao) => {
        const suo_shu_ge_dan = jing_xuan_ge_dan_lie_biao[ge_dan_xia_biao]
        const an_quan_bo_fang_liang = Number.isFinite(suo_shu_ge_dan.playCount) ? Math.max(0, suo_shu_ge_dan.playCount!) : 0
        const an_quan_qu_mu_zong_shu = Number.isFinite(suo_shu_ge_dan.total) ? Math.max(1, suo_shu_ge_dan.total!) : 100
        const ge_dan_ji_chu_quan_zhong = Math.log1p(an_quan_bo_fang_liang) / Math.log2(2 + an_quan_qu_mu_zong_shu)

        ge_qu_lie_biao.forEach((ge_qu, pai_ming) => {
          if (ping_bi_ge_qu_id_ji_he.has(ge_qu.id)) return
          const qu_zhong_jian = getTrackDedupeKey(ge_qu)
          if (zui_jin_ge_qu_jian_ji_he.has(qu_zhong_jian)) return
          const tong_ji_xiang = gong_xian_tong_ji_ying_she.get(qu_zhong_jian) ?? { qu_zhong_jian, track: ge_qu, count: 0, score: 0, names: [] }
          tong_ji_xiang.count += 1
          tong_ji_xiang.score += ge_dan_ji_chu_quan_zhong * (1 / (1 + pai_ming * 0.08))
          if (suo_shu_ge_dan.name && !tong_ji_xiang.names.includes(suo_shu_ge_dan.name)) {
            tong_ji_xiang.names.push(suo_shu_ge_dan.name)
          }
          gong_xian_tong_ji_ying_she.set(qu_zhong_jian, tong_ji_xiang)
        })
      })
      const pai_xu_gong_xian_lie_biao = [...gong_xian_tong_ji_ying_she.values()]
        .sort((qian_xiang, hou_xiang) => hou_xiang.score - qian_xiang.score)
        .slice(0, zhao_hui_xuan_xiang.maxResults ?? 120)
      for (const tong_ji_xiang of pai_xu_gong_xian_lie_biao) {
        tian_jia_hou_xuan_ge_qu(
          tong_ji_xiang.track,
          'playlist_cooccurrence',
          0,
          {
            cooccurrenceCount: tong_ji_xiang.count,
            cooccurrenceScore: tong_ji_xiang.score,
            cooccurrenceSeedNames: zhong_zi_ming_cheng_lie_biao.slice(0, 3),
            cooccurrencePlaylistCount: tong_ji_xiang.count,
            sourcePlaylistNames: tong_ji_xiang.names.slice(0, 3),
          },
          tong_ji_xiang.qu_zhong_jian,
        )
      }
    })(),
    (async() => {
      for (const huai_jiu_ge_qu of yong_hu_hua_xiang.nostalgiaSeeds) {
        tian_jia_hou_xuan_ge_qu(huai_jiu_ge_qu, 'nostalgia', 0, { isNostalgia: true })
      }
    })(),
    (async() => {
      const bang_dan_ge_qu_lie_biao = shu_ju_ti_gong_fang.getChartTracks
        ? await an_quan_zhi_xing(async() => shu_ju_ti_gong_fang.getChartTracks!(zhao_hui_xuan_xiang.maxResults ?? 60), [])
        : []
      const tan_suo_ji_hua_lie_biao = zhao_hui_ji_hua_lie_biao.filter(ji_hua => ji_hua.channel === 'exploration')
      for (const bang_dan_ge_qu of bang_dan_ge_qu_lie_biao) {
        tian_jia_hou_xuan_ge_qu(bang_dan_ge_qu, 'exploration', 0, { isExploration: true })
      }
      for (const ji_hua of tan_suo_ji_hua_lie_biao.slice(0, 3)) {
        const sou_suo_jie_guo = await an_quan_zhi_xing(
          async() => shu_ju_ti_gong_fang.searchSongs(ji_hua.query, 1, ji_hua.limit ?? zhao_hui_xuan_xiang.limitPerQuery ?? 15),
          [],
        )
        sou_suo_jie_guo.forEach((ge_qu, pai_ming) => { tian_jia_hou_xuan_ge_qu(ge_qu, 'exploration', pai_ming, { isExploration: true }) })
      }
    })(),
  ])
  void tong_dao_ren_wu_jie_guo

  if (!hou_xuan_ge_qu_ying_she.size && shu_ju_ti_gong_fang.getHotPlaylists && shu_ju_ti_gong_fang.getPlaylistTracks) {
    const re_men_ge_dan_lie_biao = await an_quan_zhi_xing(async() => shu_ju_ti_gong_fang.getHotPlaylists?.(4) ?? Promise.resolve([]), [])
    const ge_dan_qu_mu_lie_biao = await Promise.all(
      re_men_ge_dan_lie_biao.slice(0, 4).map(async ge_dan => an_quan_zhi_xing(async() => shu_ju_ti_gong_fang.getPlaylistTracks?.(ge_dan, 40) ?? Promise.resolve([]), [])),
    )
    ge_dan_qu_mu_lie_biao.flat().forEach((ge_qu, pai_ming) => { tian_jia_hou_xuan_ge_qu(ge_qu, 'exploration', pai_ming, { isExploration: true }) })
  }

  return { tracks: [...hou_xuan_ge_qu_ying_she.values()], contexts: new Map(shang_xia_wen_ying_she) }
}
