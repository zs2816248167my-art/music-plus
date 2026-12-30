import { getCachedTrackFeatures, getTimeBucket, mapOfficialTagsToFeatures, normalizeText } from './features'
import type { CanonicalTrack, RecommendationProfile, RecommendationReason, ScoredCandidate, TimeBucket } from './types'

export interface ReasonOptions { now?: number, timeBucket?: TimeBucket }

// 风格、语种与时段展示名称映射表
const feng_ge_xian_shi_biao_qian: Record<string, string> = {
  rnb: 'R&B',
  rap: '说唱',
  rock: '摇滚',
  electronic: '电子',
  folk: '民谣',
  jazz: '爵士',
  classical: '古典',
  anime: 'ACG',
  instrumental: '纯音乐',
  pop: '流行',
  metal: '金属',
  country: '乡村',
  guofeng: '国风',
  ost: '影视原声',
  chill: '氛围',
}

const yu_zhong_xian_shi_biao_qian: Record<string, string> = { zh: '华语', yue: '粤语', en: '欧美', ja: '日语', ko: '韩语', ru: '俄语' }
const shi_jian_duan_xian_shi_biao_qian: Record<TimeBucket, string> = { morning: '早晨', daytime: '白天', evening: '傍晚', late_night: '深夜' }

// 判断输入是否为已打分候选对象
function zhuan_wei_da_fen_hou_xuan(shu_ru_xiang: CanonicalTrack | ScoredCandidate): ScoredCandidate | undefined {
  return 'track' in shu_ru_xiang && 'breakdown' in shu_ru_xiang ? shu_ru_xiang : undefined
}

// 按推荐理由编码去重追加
function zhui_jia_tui_jian_li_you(li_you_lie_biao: RecommendationReason[], xin_li_you: RecommendationReason): void {
  if (!li_you_lie_biao.some(li_you => li_you.code === xin_li_you.code)) li_you_lie_biao.push(xin_li_you)
}

// 为候选歌曲生成最多两条高权重可解释推荐理由
export function getRecommendationReasons(
  shu_ru_xiang: CanonicalTrack | ScoredCandidate,
  yong_hu_hua_xiang: RecommendationProfile,
  li_you_xuan_xiang: ReasonOptions = {},
): RecommendationReason[] {
  const da_fen_hou_xuan = zhuan_wei_da_fen_hou_xuan(shu_ru_xiang)
  const mu_biao_ge_qu = da_fen_hou_xuan?.track ?? (shu_ru_xiang as CanonicalTrack)
  const ge_qu_te_zheng = getCachedTrackFeatures(mu_biao_ge_qu)
  const lai_yuan_biao_qian = da_fen_hou_xuan?.context.sourceTags?.length
    ? mapOfficialTagsToFeatures(da_fen_hou_xuan.context.sourceTags)
    : undefined
  const quan_bu_feng_ge = [...new Set([...ge_qu_te_zheng.styles, ...(lai_yuan_biao_qian?.styles ?? [])])]
  const dang_qian_shi_jian_duan = li_you_xuan_xiang.timeBucket ?? getTimeBucket(li_you_xuan_xiang.now ?? Date.now())
  const dang_qian_chang_jing = yong_hu_hua_xiang.timeBuckets[dang_qian_shi_jian_duan]
  const li_you_wei_du_lie_biao: Array<{ key: string, weight: number, make: () => RecommendationReason | undefined }> = []

  // 1. 真实跨歌手相似曲理由（最高解释性）
  if (da_fen_hou_xuan && (da_fen_hou_xuan.context.similarSeedNames?.length ?? 0) > 0) {
    const zhong_zi_ge_ming = da_fen_hou_xuan.context.similarSeedNames![0]
    li_you_wei_du_lie_biao.push({
      key: 'similar_song',
      weight: (da_fen_hou_xuan.breakdown.similarSong ?? 0) + 1.8,
      make: () => ({
        code: 'similar_song',
        text: `与你常听的《${zhong_zi_ge_ming}》听感相似`,
        legacyKey: 'ui_recommend_reason_style',
      }),
    })
  }

  // 2. 真实歌单共现理由（严格区分真实种子歌名 vs 精选歌单名，杜绝把歌手名写成《周杰伦》）
  if (da_fen_hou_xuan && (da_fen_hou_xuan.context.cooccurrenceCount > 0 || da_fen_hou_xuan.context.cooccurrenceScore > 0)) {
    const zhong_zi_ge_ming = da_fen_hou_xuan.context.cooccurrenceSeedNames[0]
    const ge_dan_ming = da_fen_hou_xuan.context.sourcePlaylistNames[0]
    const gong_xian_ge_dan_shu = da_fen_hou_xuan.context.cooccurrencePlaylistCount || da_fen_hou_xuan.context.cooccurrenceCount
    const zhong_zi_ge_shou_ji_he = new Set(yong_hu_hua_xiang.artists.map(xiang => normalizeText(xiang.name)))
    const shi_fou_zhen_ge_ming = Boolean(zhong_zi_ge_ming && !zhong_zi_ge_shou_ji_he.has(normalizeText(zhong_zi_ge_ming)))
    li_you_wei_du_lie_biao.push({
      key: 'cooccurrence',
      weight: da_fen_hou_xuan.breakdown.cooccurrence + 1.2,
      make: () => ({
        code: 'playlist_cooccurrence',
        text: shi_fou_zhen_ge_ming
          ? `与你常听的《${zhong_zi_ge_ming}》同现 ${gong_xian_ge_dan_shu} 个精选歌单`
          : ge_dan_ming
            ? `来自同品味精选歌单《${ge_dan_ming.slice(0, 14)}》`
            : `出现在 ${gong_xian_ge_dan_shu} 个同品味精选歌单`,
        legacyKey: 'ui_recommend_reason_style',
      }),
    })
  }

  const ming_zhong_ge_shou = yong_hu_hua_xiang.artists.find(ge_shou_xiang => ge_qu_te_zheng.artists.includes(normalizeText(ge_shou_xiang.name)))
  if (ming_zhong_ge_shou) {
    li_you_wei_du_lie_biao.push({
      key: 'artist',
      weight: da_fen_hou_xuan?.breakdown.longTerm ?? ming_zhong_ge_shou.weight,
      make: () => ({ code: 'artist_match', text: `因为你常听${ming_zhong_ge_shou.name}`, legacyKey: 'ui_recommend_reason_artist' }),
    })
  }

  const ming_zhong_feng_ge = yong_hu_hua_xiang.styles.find(feng_ge_xiang => quan_bu_feng_ge.includes(feng_ge_xiang.id))
  if (ming_zhong_feng_ge) {
    li_you_wei_du_lie_biao.push({
      key: 'style',
      weight: (da_fen_hou_xuan?.breakdown.longTerm ?? ming_zhong_feng_ge.weight) + 0.4,
      make: () => ({
        code: 'style_match',
        text: `符合你的${feng_ge_xian_shi_biao_qian[ming_zhong_feng_ge.id] ?? ming_zhong_feng_ge.id}口味`,
        legacyKey: 'ui_recommend_reason_style',
      }),
    })
  }

  const ming_zhong_yu_zhong = yong_hu_hua_xiang.languages.find(yu_zhong_xiang => yu_zhong_xiang.id === ge_qu_te_zheng.language)
  if (ming_zhong_yu_zhong) {
    li_you_wei_du_lie_biao.push({
      key: 'language',
      weight: (da_fen_hou_xuan?.breakdown.longTerm ?? ming_zhong_yu_zhong.weight) * 0.85,
      make: () => ({
        code: 'language_match',
        text: `符合你的${yu_zhong_xian_shi_biao_qian[ming_zhong_yu_zhong.id] ?? ming_zhong_yu_zhong.id}口味`,
        legacyKey: 'ui_recommend_reason_language',
      }),
    })
  }

  const chang_jing_feng_ge = dang_qian_chang_jing.topStyles.find(feng_ge_biao_shi => quan_bu_feng_ge.includes(feng_ge_biao_shi))
  if (chang_jing_feng_ge) {
    li_you_wei_du_lie_biao.push({
      key: 'scene',
      weight: da_fen_hou_xuan?.breakdown.timeScene ?? 0.5,
      make: () => ({
        code: 'time_scene',
        text: `${shi_jian_duan_xian_shi_biao_qian[dang_qian_shi_jian_duan]}常听${feng_ge_xian_shi_biao_qian[chang_jing_feng_ge] ?? chang_jing_feng_ge} · 为此刻挑选`,
        legacyKey: 'ui_recommend_reason_style',
      }),
    })
  }

  if (da_fen_hou_xuan?.isNostalgia) {
    li_you_wei_du_lie_biao.push({
      key: 'nostalgia',
      weight: 2.2,
      make: () => ({ code: 'nostalgia', text: '好久没听，重温这首红心老歌' }),
    })
  }

  if (da_fen_hou_xuan?.isExploration) {
    const kou_wei_biao_qian = ming_zhong_feng_ge
      ? feng_ge_xian_shi_biao_qian[ming_zhong_feng_ge.id] ?? ming_zhong_feng_ge.id
      : ming_zhong_yu_zhong
        ? yu_zhong_xian_shi_biao_qian[ming_zhong_yu_zhong.id] ?? ming_zhong_yu_zhong.id
        : '音乐'
    li_you_wei_du_lie_biao.push({
      key: 'exploration',
      weight: da_fen_hou_xuan.breakdown.explorationBoost + 0.35,
      make: () => ({
        code: 'exploration',
        text: `发现新声 · 符合你的${kou_wei_biao_qian}口味`,
        legacyKey: ming_zhong_feng_ge ? 'ui_recommend_reason_style' : ming_zhong_yu_zhong ? 'ui_recommend_reason_language' : undefined,
      }),
    })
  }

  li_you_wei_du_lie_biao.sort((qian_xiang, hou_xiang) => hou_xiang.weight - qian_xiang.weight)
  const zui_zhong_li_you_lie_biao: RecommendationReason[] = []
  for (const wei_du_xiang of li_you_wei_du_lie_biao) {
    const sheng_cheng_li_you = wei_du_xiang.make()
    if (sheng_cheng_li_you) zhui_jia_tui_jian_li_you(zui_zhong_li_you_lie_biao, sheng_cheng_li_you)
    if (zui_zhong_li_you_lie_biao.length >= 2) break
  }
  if (!zui_zhong_li_you_lie_biao.length && ge_qu_te_zheng.language) {
    zui_zhong_li_you_lie_biao.push({
      code: 'language_match',
      text: `符合你的${yu_zhong_xian_shi_biao_qian[ge_qu_te_zheng.language] ?? ge_qu_te_zheng.language}口味`,
      legacyKey: 'ui_recommend_reason_language',
    })
  }
  return zui_zhong_li_you_lie_biao.slice(0, 2)
}

export const buildRecommendationReasons = getRecommendationReasons
export const getReasonsForCandidate = getRecommendationReasons
