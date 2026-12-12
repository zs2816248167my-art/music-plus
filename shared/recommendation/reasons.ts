import { extractTrackFeatures, getTimeBucket, normalizeText } from './features'
import type { CanonicalTrack, RecommendationProfile, RecommendationReason, ScoredCandidate, TimeBucket } from './types'

export interface ReasonOptions { now?: number, timeBucket?: TimeBucket }

const styleLabels: Record<string, string> = {
  rnb: 'R&B', rap: '说唱', rock: '摇滚', electronic: '电子', folk: '民谣', jazz: '爵士', classical: '古典', anime: 'ACG', instrumental: '纯音乐', pop: '流行', metal: '金属', country: '乡村', guofeng: '国风', ost: '影视原声', chill: '氛围',
}

const languageLabels: Record<string, string> = { zh: '华语', yue: '粤语', en: '欧美', ja: '日语', ko: '韩语', ru: '俄语' }
const bucketLabels: Record<TimeBucket, string> = { morning: '早晨', daytime: '白天', evening: '傍晚', late_night: '深夜' }

function asCandidate(input: CanonicalTrack | ScoredCandidate): ScoredCandidate | undefined {
  return 'track' in input && 'breakdown' in input ? input : undefined
}

function pushReason(list: RecommendationReason[], reason: RecommendationReason): void {
  if (!list.some(item => item.code === reason.code)) list.push(reason)
}

export function getRecommendationReasons(input: CanonicalTrack | ScoredCandidate, profile: RecommendationProfile, options: ReasonOptions = {}): RecommendationReason[] {
  const candidate = asCandidate(input)
  const track = candidate?.track ?? input as CanonicalTrack
  const features = extractTrackFeatures(track)
  const bucket = options.timeBucket ?? getTimeBucket(options.now ?? Date.now())
  const currentScene = profile.timeBuckets[bucket]
  const dimensions: Array<{ key: string, weight: number, make: () => RecommendationReason | undefined }> = []
  const artist = profile.artists.find(item => features.artists.includes(normalizeText(item.name)))
  if (artist) dimensions.push({ key: 'artist', weight: candidate?.breakdown.longTerm ?? artist.weight, make: () => ({ code: 'artist_match', text: `因为你常听${artist.name}`, legacyKey: 'ui_recommend_reason_artist' }) })
  const language = profile.languages.find(item => item.id === features.language)
  if (language) dimensions.push({ key: 'language', weight: candidate?.breakdown.longTerm ?? language.weight, make: () => ({ code: 'language_match', text: `符合你的${languageLabels[language.id] ?? language.id}口味`, legacyKey: 'ui_recommend_reason_language' }) })
  const style = profile.styles.find(item => features.styles.includes(item.id))
  if (style) dimensions.push({ key: 'style', weight: candidate?.breakdown.longTerm ?? style.weight, make: () => ({ code: 'style_match', text: `符合你的${styleLabels[style.id] ?? style.id}口味`, legacyKey: 'ui_recommend_reason_style' }) })
  const sceneStyle = currentScene.topStyles.find(item => features.styles.includes(item))
  if (sceneStyle) dimensions.push({ key: 'scene', weight: candidate?.breakdown.timeScene ?? 0.5, make: () => ({ code: 'time_scene', text: `${bucketLabels[bucket]}常听${styleLabels[sceneStyle] ?? sceneStyle} · 为此刻挑选`, legacyKey: 'ui_recommend_reason_style' }) })
  if (candidate && (candidate.context.cooccurrenceCount > 0 || candidate.context.cooccurrenceScore > 0)) {
    const seed = candidate.context.cooccurrenceSeedNames[0] ?? '你的红心歌曲'
    const count = candidate.context.cooccurrencePlaylistCount || candidate.context.cooccurrenceCount
    dimensions.push({ key: 'cooccurrence', weight: candidate.breakdown.cooccurrence + 1, make: () => ({ code: 'playlist_cooccurrence', text: `与你常听的《${seed}》同现 ${count} 个精选歌单` }) })
  }
  if (candidate?.isNostalgia) dimensions.push({ key: 'nostalgia', weight: 2, make: () => ({ code: 'nostalgia', text: '好久没听，重温这首红心老歌' }) })
  if (candidate?.isExploration) {
    const label = style ? styleLabels[style.id] ?? style.id : language ? languageLabels[language.id] ?? language.id : '音乐'
    dimensions.push({ key: 'exploration', weight: candidate.breakdown.explorationBoost + 0.2, make: () => ({ code: 'exploration', text: `发现新声 · 符合你的${label}口味`, legacyKey: style ? 'ui_recommend_reason_style' : language ? 'ui_recommend_reason_language' : undefined }) })
  }
  dimensions.sort((a, b) => b.weight - a.weight)
  const result: RecommendationReason[] = []
  for (const dimension of dimensions) {
    const reason = dimension.make()
    if (reason) pushReason(result, reason)
    if (result.length >= 2) break
  }
  if (!result.length && features.language) result.push({ code: 'language_match', text: `符合你的${languageLabels[features.language] ?? features.language}口味`, legacyKey: 'ui_recommend_reason_language' })
  return result.slice(0, 2)
}

export const buildRecommendationReasons = getRecommendationReasons
export const getReasonsForCandidate = getRecommendationReasons
