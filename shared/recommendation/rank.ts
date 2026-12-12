import { extractTrackFeatures, getTimeBucket, getTrackDedupeKey, normalizeText, splitArtists } from './features'
import type { CandidateContext, CanonicalTrack, RecallChannel, RecommendationProfile, ScoredCandidate, ScoreBreakdown, TimeBucket } from './types'

export interface ScoreOptions {
  now?: number
  timeBucket?: TimeBucket
  dislikeRules?: unknown
  context?: CandidateContext
  isExploration?: boolean
  isNostalgia?: boolean
}

export type RankOptions = ScoreOptions & {
  contexts?: ReadonlyMap<string, CandidateContext>
  explorationIds?: ReadonlySet<string>
  maxResults?: number
}

const channelOrder: RecallChannel[] = ['playlist_cooccurrence', 'item_to_item', 'artist_deep', 'scene_style', 'album', 'nostalgia', 'exploration']

function safeNumber(value: number | undefined): number {
  return Number.isFinite(value) ? value! : 0
}

function mapFeatureMatch(features: ReturnType<typeof extractTrackFeatures>, profile: RecommendationProfile, prefix: string, short = false): number {
  const source = short ? profile.shortTerm : profile.longTerm
  const keys: string[] = []
  if (prefix === 'artist') keys.push(...features.artists.map(item => `artist:${item}`))
  if (prefix === 'style') keys.push(...features.styles.map(item => `style:${item}`))
  if (prefix === 'mood') keys.push(...features.moods.map(item => `mood:${item}`))
  if (prefix === 'language' && features.language) keys.push(`language:${features.language}`)
  if (prefix === 'album' && features.album) keys.push(`album:${features.album}`)
  if (prefix === 'token') keys.push(...features.tokens.map(item => `token:${item}`))
  if (!keys.length) return 0
  const total = keys.reduce((sum, key) => sum + safeNumber(source[key]), 0)
  const peak = Math.max(...Object.entries(source).filter(([key]) => key.startsWith(`${prefix}:`)).map(([, value]) => safeNumber(value)), 0)
  return peak ? Math.min(1, total / peak) : 0
}

function matchesRule(track: CanonicalTrack, rules: unknown): boolean {
  if (!rules) return false
  const text = `${track.name} ${track.singer} ${track.albumName ?? ''}`.toLocaleLowerCase()
  const values = Array.isArray(rules)
    ? rules
    : typeof rules === 'object'
      ? [...Object.keys(rules as Record<string, unknown>), ...Object.values(rules as Record<string, unknown>)]
      : [rules]
  return values.some(value => typeof value === 'string' && value.trim() && text.includes(value.toLocaleLowerCase()))
}

function artistKeys(track: CanonicalTrack): string[] {
  return splitArtists(track.singer).map(normalizeText).filter(Boolean)
}

function versionPenalty(features: ReturnType<typeof extractTrackFeatures>, profile: RecommendationProfile): number {
  const noisy = features.versionFlags.filter(flag => flag !== 'original')
  if (!noisy.length) return 0
  return noisy.reduce((sum, flag) => {
    const preference = profile.versionPreferences[flag] ?? 0
    if (preference >= 0.18) return sum
    return sum + 1.15 + (0.18 - preference) * 3
  }, 0)
}

function negativePenalty(track: CanonicalTrack, features: ReturnType<typeof extractTrackFeatures>, profile: RecommendationProfile): number {
  const artist = artistKeys(track).reduce((sum, key) => sum + (profile.negativeArtists[key] ?? 0), 0)
  const style = features.styles.reduce((sum, key) => sum + (profile.negativeStyles[key] ?? 0), 0)
  return Math.min(5, artist * 0.42 + style * 0.28)
}

function fatiguePenalty(track: CanonicalTrack, profile: RecommendationProfile, now: number): number {
  const key = getTrackDedupeKey(track)
  const impression = profile.recentImpressions[track.id] ?? profile.recentImpressions[key]
  if (!impression || impression.count <= 0) return 0
  const age = Math.max(0, now - impression.shownAt)
  const decay = Math.exp(-age / (36 * 60 * 60 * 1000))
  return Math.min(3, impression.count * 0.42 * decay)
}

function primaryChannel(context: CandidateContext): RecallChannel {
  for (const channel of channelOrder) if (context.channels.has(channel)) return channel
  return context.isNostalgia ? 'nostalgia' : context.isExploration ? 'exploration' : 'scene_style'
}

function emptyContext(options: ScoreOptions): CandidateContext {
  return options.context ?? {
    hits: 0,
    bestRank: Number.MAX_SAFE_INTEGER,
    channels: new Set<RecallChannel>(),
    cooccurrenceCount: 0,
    cooccurrenceScore: 0,
    cooccurrenceSeedNames: [],
    cooccurrencePlaylistCount: 0,
    sourcePlaylistNames: [],
    isNostalgia: Boolean(options.isNostalgia),
    isExploration: Boolean(options.isExploration),
  }
}

export function scoreCandidate(track: CanonicalTrack, profile: RecommendationProfile, context: CandidateContext, options?: ScoreOptions): ScoredCandidate
export function scoreCandidate(track: CanonicalTrack, profile: RecommendationProfile, options?: ScoreOptions): ScoredCandidate
export function scoreCandidate(track: CanonicalTrack, profile: RecommendationProfile, contextOrOptions: CandidateContext | ScoreOptions = {}, suppliedOptions: ScoreOptions = {}): ScoredCandidate {
  const isContext = typeof contextOrOptions === 'object' && contextOrOptions !== null && 'channels' in contextOrOptions
  const options: ScoreOptions = isContext ? { ...suppliedOptions, context: contextOrOptions } : contextOrOptions
  const context = emptyContext(options)
  const features = extractTrackFeatures(track)
  const hardBlocked = profile.blockedTrackIds.includes(track.id) || profile.dislikedTrackIds.includes(track.id) || matchesRule(track, options.dislikeRules)
  const now = options.now ?? Date.now()
  const bucket = options.timeBucket ?? getTimeBucket(now)
  const timeProfile = profile.timeBuckets[bucket]
  const longTerm = Math.min(1, mapFeatureMatch(features, profile, 'artist') * 0.34 +
    mapFeatureMatch(features, profile, 'style') * 0.25 +
    mapFeatureMatch(features, profile, 'mood') * 0.12 +
    mapFeatureMatch(features, profile, 'language') * 0.17 +
    mapFeatureMatch(features, profile, 'album') * 0.07 +
    mapFeatureMatch(features, profile, 'token') * 0.05)
  const shortTerm = Math.min(1, mapFeatureMatch(features, profile, 'artist', true) * 0.35 +
    mapFeatureMatch(features, profile, 'style', true) * 0.25 +
    mapFeatureMatch(features, profile, 'mood', true) * 0.14 +
    mapFeatureMatch(features, profile, 'language', true) * 0.16 +
    mapFeatureMatch(features, profile, 'token', true) * 0.1)
  const timeScene = Math.min(1, (timeProfile.topStyles.some(style => features.styles.includes(style)) ? 0.42 : 0) +
    (timeProfile.topLanguages.includes(features.language) ? 0.28 : 0) +
    (timeProfile.topMoods.some(mood => features.moods.includes(mood)) ? 0.3 : 0))
  const cooccurrence = Math.min(1.5, safeNumber(context.cooccurrenceScore) / 8 + Math.min(1, context.cooccurrenceCount / 4) * 0.42)
  const recallPrior = Math.min(1, Math.min(1, context.hits / 3) * 0.45 +
    Math.min(1, context.channels.size / 3) * 0.35 +
    (context.bestRank < Number.MAX_SAFE_INTEGER ? Math.max(0, 1 - context.bestRank / 20) * 0.2 : 0))
  const isExploration = Boolean(options.isExploration ?? context.isExploration)
  const isNostalgia = Boolean(options.isNostalgia ?? context.isNostalgia)
  const explorationBoost = isExploration ? Math.max(0.15, profile.explorationRate) * (profile.isColdStart ? 3 : 2.1) : 0
  const breakdown: ScoreBreakdown = {
    longTerm: longTerm * 4.1,
    shortTerm: shortTerm * 3.4,
    cooccurrence: cooccurrence * 2.2,
    timeScene: timeScene * 1.8,
    recallPrior: recallPrior * 1.5,
    versionPenalty: versionPenalty(features, profile),
    negativePenalty: negativePenalty(track, features, profile),
    fatiguePenalty: fatiguePenalty(track, profile, now),
    explorationBoost,
    total: 0,
  }
  breakdown.total = hardBlocked ? Number.NEGATIVE_INFINITY : breakdown.longTerm + breakdown.shortTerm + breakdown.cooccurrence + breakdown.timeScene + breakdown.recallPrior + breakdown.explorationBoost - breakdown.versionPenalty - breakdown.negativePenalty - breakdown.fatiguePenalty
  return {
    track,
    score: breakdown.total,
    breakdown,
    context,
    primaryChannel: primaryChannel(context),
    isExploration,
    isNostalgia,
  }
}

export function rankCandidates(tracks: CanonicalTrack[], profile: RecommendationProfile, options?: RankOptions, contexts?: ReadonlyMap<string, CandidateContext>): ScoredCandidate[]
export function rankCandidates(tracks: CanonicalTrack[], profile: RecommendationProfile, explorationIds?: ReadonlySet<string>, contexts?: ReadonlyMap<string, CandidateContext>): ScoredCandidate[]
export function rankCandidates(tracks: CanonicalTrack[], profile: RecommendationProfile, contexts?: ReadonlyMap<string, CandidateContext>): ScoredCandidate[]
export function rankCandidates(tracks: CanonicalTrack[], profile: RecommendationProfile, optionsOrExploration: RankOptions | ReadonlySet<string> | ReadonlyMap<string, CandidateContext> = {}, contexts?: ReadonlyMap<string, CandidateContext>): ScoredCandidate[] {
  const options: RankOptions = optionsOrExploration instanceof Map
    ? { contexts: optionsOrExploration }
    : optionsOrExploration instanceof Set
      ? { explorationIds: optionsOrExploration, contexts }
      : { ...(optionsOrExploration as RankOptions), contexts: contexts ?? (optionsOrExploration as RankOptions).contexts }
  const scored = tracks.map(track => {
    const key = getTrackDedupeKey(track)
    const context = options.contexts?.get(key) ?? options.contexts?.get(track.id)
    const isExploration = options.explorationIds?.has(track.id) ?? context?.isExploration
    return scoreCandidate(track, profile, { ...options, context, isExploration })
  }).filter(item => Number.isFinite(item.score))
  scored.sort((a, b) => b.score - a.score || a.track.id.localeCompare(b.track.id))
  return options.maxResults ? scored.slice(0, options.maxResults) : scored
}

export const scoreRecommendedCandidate = scoreCandidate
export const rankRecommendedCandidates = rankCandidates
