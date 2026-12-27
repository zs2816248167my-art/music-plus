// 云同步共享数据结构与接口契约定义
export type SyncDomain = 'playlists' | 'recentTracks' | 'preferences' | 'userApis' | 'settings'

export type SyncConflictStrategy = 'merge' | 'cloud' | 'local'

export type SyncMusicItem = {
  id: string
  source?: string
  name?: string
  singer?: string
} & Record<string, unknown>

export type SyncUserListInfo = Record<string, unknown>

export interface PlaylistsDomainData {
  userList: SyncUserListInfo[]
  lists: Record<string, SyncMusicItem[]>
  playlistCovers: Record<string, string>
  deletedPlaylistIds?: Record<string, number>
  updatedAt: number
}

export interface RecentTrackItem extends SyncMusicItem {
  playedAt?: number
  time?: number
}

export interface PlayProgressSnapshot {
  [key: string]: unknown
  updatedAt: number
}

export interface RecentTracksDomainData {
  recentTracks: RecentTrackItem[]
  listeningDays: string[]
  listeningDayData?: Record<string, unknown>
  playProgress: PlayProgressSnapshot | null
  updatedAt: number
}

export interface RecommendationFeedbackRecord {
  id: string
  source?: string
  name?: string
  singer?: string
  styles?: string[]
  language?: string
  count: number
  updatedAt: number
}

export interface RecommendationImpressionRecord {
  id: string
  source?: string
  shownAt: number
  count: number
}

export type RecommendationMode = 'taste' | 'balanced' | 'discovery'

export interface RecommendationFeedbackState {
  mode?: RecommendationMode
  dislikedTrackIds: string[]
  dislikedArtists: Record<string, { name: string, weight: number, updatedAt: number }>
  skippedTracks: Record<string, RecommendationFeedbackRecord>
  recentImpressions: Record<string, RecommendationImpressionRecord>
  explorationSuccessCount?: number
  explorationTotalCount?: number
  updatedAt: number
}

export interface PreferencesDomainData {
  dislikeList: string[]
  searchHistory: string[]
  recommendationFeedback?: RecommendationFeedbackState
  updatedAt: number
}

export type UserApiItem = {
  id: string
} & Record<string, unknown>

export interface UserApisDomainData {
  apis: UserApiItem[]
  selectedApiId: string | null
  updatedAt: number
}

export interface SettingsDomainData {
  setting: Record<string, unknown>
  theme: unknown | null
  fontSize: number | null
  updatedAt: number
}

export type SyncDomainData = PlaylistsDomainData | RecentTracksDomainData | PreferencesDomainData | UserApisDomainData | SettingsDomainData

export type SyncSnapshot = Partial<Record<SyncDomain, SyncDomainData>>

export interface SyncDomainMeta {
  domain: SyncDomain
  version: number
  hash: string
  updatedAt: number
}

export interface AuthUser {
  id: string
  username: string
  email: string | null
  displayName: string
  createdAt: number
  updatedAt: number
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  tokenType: 'Bearer'
  expiresIn: number
}

export interface AuthResponse extends AuthTokens {
  user: AuthUser
}

export interface SyncMetaResponse {
  domains: Partial<Record<SyncDomain, SyncDomainMeta>>
}

export interface SyncPullResponse {
  snapshot: SyncSnapshot
  domains: Partial<Record<SyncDomain, SyncDomainMeta>>
}

export interface SyncPushRequest {
  domains: SyncSnapshot
  baseVersions: Partial<Record<SyncDomain, number>>
  force?: boolean
}

export interface SyncPushResponse {
  domains: Partial<Record<SyncDomain, SyncDomainMeta>>
}

export interface SyncConflictResponse {
  error: { code: 'SYNC_CONFLICT', message: string }
  conflicts: Partial<Record<SyncDomain, { data: SyncDomainData, meta: SyncDomainMeta }>>
}
