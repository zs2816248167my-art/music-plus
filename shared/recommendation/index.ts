import { buildUserProfile } from './profile'
import { buildRecallPlan, runMultiChannelRecall } from './recall'
import { rankCandidates } from './rank'
import { rerankCandidates } from './rerank'
import { getRecommendationReasons } from './reasons'
import { rankPlaylists } from './playlists'
import { extractTrackFeatures, normalizeText } from './features'
import type { CanonicalPlaylist, CanonicalTrack, ListeningSignal, RecommendationFeedbackState, RecommendationProvider, RecommendedTrackResult, TimeBucket } from './types'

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
  page?: number
  limit?: number
  maxResults?: number
}

export interface RecommendationFeedbackAction {
  type: 'dislike_track' | 'dislike_artist' | 'skip' | 'impression' | 'exploration_success' | 'exploration_failure'
  track?: CanonicalTrack
  artist?: string
  now?: number
}

export function createEmptyFeedbackState(now = 0): RecommendationFeedbackState {
  return { dislikedTrackIds: [], dislikedArtists: {}, skippedTracks: {}, recentImpressions: {}, explorationSuccessCount: 0, explorationTotalCount: 0, updatedAt: now }
}

export function recordFeedbackAction(state: RecommendationFeedbackState, action: RecommendationFeedbackAction): RecommendationFeedbackState
export function recordFeedbackAction(state: RecommendationFeedbackState, type: RecommendationFeedbackAction['type'], track?: CanonicalTrack, now?: number): RecommendationFeedbackState
export function recordFeedbackAction(state: RecommendationFeedbackState, actionOrType: RecommendationFeedbackAction | RecommendationFeedbackAction['type'], trackArg?: CanonicalTrack, nowArg?: number): RecommendationFeedbackState {
  const action: RecommendationFeedbackAction = typeof actionOrType === 'string' ? { type: actionOrType, track: trackArg, now: nowArg } : actionOrType
  const now = action.now ?? Date.now()
  const next: RecommendationFeedbackState = {
    dislikedTrackIds: [...state.dislikedTrackIds],
    dislikedArtists: Object.fromEntries(Object.entries(state.dislikedArtists).map(([key, value]) => [key, { ...value }])),
    skippedTracks: Object.fromEntries(Object.entries(state.skippedTracks).map(([key, value]) => [key, { ...value }])),
    recentImpressions: Object.fromEntries(Object.entries(state.recentImpressions).map(([key, value]) => [key, { ...value }])),
    explorationSuccessCount: state.explorationSuccessCount ?? 0,
    explorationTotalCount: state.explorationTotalCount ?? 0,
    updatedAt: Math.max(state.updatedAt, now),
  }
  const track = action.track
  if (action.type === 'dislike_track' && track?.id && !next.dislikedTrackIds.includes(track.id)) next.dislikedTrackIds = [...next.dislikedTrackIds, track.id].slice(-500)
  if (action.type === 'dislike_artist') {
    const artist = action.artist ?? track?.singer?.split(/[、&,，,]/)[0] ?? ''
    const key = normalizeText(artist)
    if (key) {
      const previous = next.dislikedArtists[key]
      next.dislikedArtists[key] = { name: previous?.name ?? artist, weight: (previous?.weight ?? 0) + 1, updatedAt: now }
    }
  }
  if (action.type === 'skip' && track?.id) {
    const features = extractTrackFeatures(track)
    const previous = next.skippedTracks[track.id]
    next.skippedTracks[track.id] = {
      id: track.id,
      source: track.source,
      name: track.name,
      singer: track.singer,
      styles: features.styles,
      language: features.language,
      count: (previous?.count ?? 0) + 1,
      updatedAt: now,
    }
  }
  if (action.type === 'impression' && track?.id) {
    const previous = next.recentImpressions[track.id]
    next.recentImpressions[track.id] = { id: track.id, source: track.source, shownAt: now, count: (previous?.count ?? 0) + 1 }
  }
  if (action.type === 'exploration_success') {
    next.explorationSuccessCount = (next.explorationSuccessCount ?? 0) + 1
    next.explorationTotalCount = (next.explorationTotalCount ?? 0) + 1
  }
  if (action.type === 'exploration_failure') next.explorationTotalCount = (next.explorationTotalCount ?? 0) + 1
  return next
}

function resolveRequest(first: RecommendationProvider | ListeningSignal[], second: RecommendationProvider | ListeningSignal[]): { provider: RecommendationProvider, signals: ListeningSignal[] } {
  if (Array.isArray(first)) return { signals: first, provider: second as RecommendationProvider }
  return { provider: first, signals: second as ListeningSignal[] }
}

export async function recommendTracks(first: RecommendationProvider | ListeningSignal[], second: RecommendationProvider | ListeningSignal[], options: RecommendationRequestOptions = {}): Promise<Array<RecommendedTrackResult<CanonicalTrack>>> {
  const { provider, signals } = resolveRequest(first, second)
  const profile = buildUserProfile(signals, { feedback: options.feedback, dislikeRules: options.dislikeRules, now: options.now, timeBucket: options.timeBucket })
  const recalled = await runMultiChannelRecall(provider, profile, { now: options.now, timeBucket: options.timeBucket, page: options.page, maxResults: options.maxResults })
  const ranked = rankCandidates(recalled.tracks, profile, { now: options.now, timeBucket: options.timeBucket, dislikeRules: options.dislikeRules, contexts: recalled.contexts })
  const reranked = rerankCandidates(ranked, { limit: options.limit ?? DEFAULT_DAILY_LIMIT, explorationRate: profile.explorationRate })
  return reranked.map(item => ({
    track: item.track,
    score: item.score,
    primaryChannel: item.primaryChannel,
    reasons: getRecommendationReasons(item, profile, { now: options.now, timeBucket: options.timeBucket }),
    isExploration: item.isExploration,
    isNostalgia: item.isNostalgia,
  }))
}

export async function recommendPlaylists(first: RecommendationProvider | ListeningSignal[], second: RecommendationProvider | ListeningSignal[], options: RecommendationRequestOptions = {}): Promise<CanonicalPlaylist[]> {
  const { provider, signals } = resolveRequest(first, second)
  const profile = buildUserProfile(signals, { feedback: options.feedback, dislikeRules: options.dislikeRules, now: options.now, timeBucket: options.timeBucket })
  const playlists = new Map<string, CanonicalPlaylist>()
  if (provider.searchPlaylists) {
    const plans = buildRecallPlan(profile, { now: options.now, timeBucket: options.timeBucket, page: options.page })
    const selected = plans.filter(plan => plan.channel === 'playlist_cooccurrence' || plan.channel === 'scene_style' || plan.channel === 'artist_deep' || plan.channel === 'album').slice(0, 8)
    const results = await Promise.allSettled(selected.map(async plan => provider.searchPlaylists!(plan.query, plan.page ?? 1, plan.limit ?? 15)))
    results.forEach(result => {
      if (result.status !== 'fulfilled') return
      for (const playlist of result.value) if (playlist?.id && playlist.name) playlists.set(`${playlist.source}:${playlist.id}`, playlist)
    })
  }
  if (!playlists.size && provider.getHotPlaylists) {
    const hot = await provider.getHotPlaylists(options.maxResults ?? 30)
    hot.forEach(playlist => playlists.set(`${playlist.source}:${playlist.id}`, playlist))
  }
  return rankPlaylists([...playlists.values()], profile, { dislikeRules: options.dislikeRules, limit: options.limit ?? DEFAULT_DAILY_LIMIT })
}

export const recommendSongs = recommendTracks
