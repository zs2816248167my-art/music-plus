// 推荐引擎核心类型与数据结构契约定义
import type { RecommendationMode } from '../sync/types'

export interface CanonicalTrack {
  id: string
  source: string
  name: string
  singer: string
  albumName?: string
  interval?: string | number
  img?: string
  raw?: unknown
}

export interface CanonicalPlaylist {
  id: string
  source: string
  name: string
  author?: string
  desc?: string
  cover?: string
  playCount?: number
  total?: number
  tags?: string[]
  raw?: unknown
}

export interface ListeningSignal {
  track: CanonicalTrack
  playedAt: number
  playCount?: number
  listenedSeconds?: number
  measuredSessions?: number
  measuredListenedSeconds?: number
  listenedRatioTotal?: number
  completedCount?: number
  isFavorite?: boolean
  inUserPlaylist?: boolean
  isSearchPlay?: boolean
}

export type TimeBucket = 'morning' | 'daytime' | 'evening' | 'late_night'
export type VersionFlag = 'live' | 'dj' | 'instrumental' | 'cover' | 'remix' | 'speedup' | 'original'
export type RecallChannel = 'similar_song' | 'playlist_cooccurrence' | 'artist_deep' | 'scene_style' | 'nostalgia' | 'exploration' | 'item_to_item' | 'album'

export interface CandidateContext {
  hits: number
  bestRank: number
  channels: Set<RecallChannel>
  cooccurrenceCount: number
  cooccurrenceScore: number
  cooccurrenceSeedNames: string[]
  cooccurrencePlaylistCount: number
  sourcePlaylistNames: string[]
  similarSeedNames?: string[]
  similarScore?: number
  sourceTags?: string[]
  isSeedArtist?: boolean
  isNostalgia: boolean
  isExploration: boolean
}

export interface RecommendationReason {
  code: string
  text: string
  legacyKey?: 'ui_recommend_reason_artist' | 'ui_recommend_reason_language' | 'ui_recommend_reason_style'
}

export interface RecommendedTrackResult<T> {
  track: T
  score: number
  primaryChannel: RecallChannel
  reasons: RecommendationReason[]
  isExploration: boolean
  isNostalgia: boolean
}

export interface RecommendationProvider {
  searchSongs: (query: string, page: number, limit: number) => Promise<CanonicalTrack[]>
  searchPlaylists?: (query: string, page: number, limit: number) => Promise<CanonicalPlaylist[]>
  getPlaylistTracks?: (playlist: CanonicalPlaylist, limit?: number) => Promise<CanonicalTrack[]>
  getSimilarSongs?: (seed: CanonicalTrack, limit?: number) => Promise<CanonicalTrack[]>
  getSimilarPlaylists?: (seed: CanonicalTrack, limit?: number) => Promise<CanonicalPlaylist[]>
  getChartTracks?: (limit?: number) => Promise<CanonicalTrack[]>
  getHotPlaylists?: (limit?: number) => Promise<CanonicalPlaylist[]>
}

export type FMFeedbackEvent = 'complete' | 'skip_fast' | 'like' | 'dislike' | 'play_start'

export interface FMState {
  artistBoosts: Record<string, number>
  styleBoosts: Record<string, number>
  moodBoosts: Record<string, number>
  languageBoosts: Record<string, number>
  seenTrackIds: string[]
  recentArtists?: string[]
  seedArtistKeys?: string[]
  mode?: RecommendationMode
  consecutiveSkips: number
}

export interface TrackFeatureSet {
  artists: string[]
  primaryArtist: string
  album: string
  language: string
  styles: string[]
  moods: string[]
  tokens: string[]
  versionFlags: VersionFlag[]
  durationSec: number
}

export interface TimeBucketProfile {
  topStyles: string[]
  topLanguages: string[]
  topMoods: string[]
}

export interface RecommendationProfile {
  isColdStart: boolean
  isSparseHistory?: boolean
  totalSignals: number
  longTerm: Record<string, number>
  shortTerm: Record<string, number>
  artists: Array<{ name: string, weight: number }>
  seedArtistKeys?: string[]
  seedTracks?: Array<{ track: CanonicalTrack, weight: number }>
  languages: Array<{ id: string, weight: number }>
  styles: Array<{ id: string, weight: number }>
  moods: Array<{ id: string, weight: number }>
  albums: Array<{ name: string, weight: number }>
  tokens: Array<{ id: string, weight: number }>
  inferredTags?: Array<{ tag: string, weight: number }>
  versionPreferences: Record<VersionFlag, number>
  timeBuckets: Record<TimeBucket, TimeBucketProfile>
  negativeArtists: Record<string, number>
  negativeStyles: Record<string, number>
  blockedTrackIds: string[]
  dislikedTrackIds: string[]
  recentImpressions: Record<string, { shownAt: number, count: number }>
  nostalgiaSeeds: CanonicalTrack[]
  explorationRate: number
  recentTrackIds: string[]
  recentTrackKeys: string[]
  feedbackUpdatedAt: number
}

export interface ScoreBreakdown {
  longTerm: number
  shortTerm: number
  similarSong?: number
  cooccurrence: number
  timeScene: number
  recallPrior: number
  versionPenalty: number
  negativePenalty: number
  fatiguePenalty: number
  explorationBoost: number
  total: number
}

export interface ScoredCandidate<T = CanonicalTrack> {
  track: T
  score: number
  breakdown: ScoreBreakdown
  context: CandidateContext
  primaryChannel: RecallChannel
  isExploration: boolean
  isNostalgia: boolean
}

export type {
  RecommendationFeedbackRecord,
  RecommendationFeedbackState,
  RecommendationImpressionRecord,
  RecommendationMode,
} from '../sync/types'

export interface RecallPlan {
  channel: RecallChannel
  query: string
  page?: number
  limit?: number
}
