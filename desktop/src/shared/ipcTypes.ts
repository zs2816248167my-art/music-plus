import type { RecommendationFeedbackState, RecommendationMode } from '../../../shared/sync/types'
import type { SyncConflictStrategy, SyncDomain, SyncSnapshot } from '../../../shared/sync/types'
export type { RecommendationMode }

export type MusicSource = 'kw' | 'kg' | 'tx' | 'wy' | 'mg' | 'local'
export type OnlineMusicSource = Exclude<MusicSource, 'local'>
export type AudioQuality = '128k' | '320k' | 'flac' | 'flac24bit'
export interface MusicCacheOptions { refresh?: boolean }
export type PlayMode = 'list' | 'shuffle' | 'order' | 'single' | 'stop'
export type ParticleQuality = 'auto' | 'low' | 'high' | 'off'
export type DesktopTheme = 'light' | 'midnight' | 'aurora' | 'vinyl' | 'cyber'
export type MotionIntensity = 'ultra' | 'balanced' | 'minimal'

export interface TrackQuality {
  type: string
  size?: string
}

export interface TrackMeta {
  originSource?: OnlineMusicSource | string
  originId?: string
  originSongmid?: string | number
  songId?: string | number
  albumName?: string
  picUrl?: string
  albumId?: string | number
  albumMid?: string
  qualitys?: TrackQuality[]
  _qualitys?: Record<string, { size?: string }>
  hash?: string
  strMediaMid?: string
  id?: string | number
  copyrightId?: string
  lrcUrl?: string
  mrcUrl?: string
  trcUrl?: string
  filePath?: string
  ext?: string
}

export interface Track {
  id: string
  songmid?: string | number
  source: MusicSource | string
  name: string
  singer: string
  albumName?: string
  albumId?: string | number
  albumMid?: string
  img?: string
  interval?: string
  url?: string
  lrc?: string
  tlyric?: string
  rlyric?: string
  lxlyric?: string
  hash?: string
  strMediaMid?: string
  songId?: string | number
  copyrightId?: string
  lrcUrl?: string
  mrcUrl?: string
  trcUrl?: string
  filePath?: string
  ext?: string
  types?: TrackQuality[]
  _types?: Record<string, { size?: string }>
  playedAt?: number
  meta?: TrackMeta
  [key: string]: unknown
}

export interface ReactiveVisualsConfig {
  intensity: number
  depth: number
  coverResolution: number
  cinema: number
  cinemaEnabled: boolean
  particleGlow: boolean
  meteorsEnabled?: boolean
  outlineHighlight: boolean
  starRiver: boolean
  particleSize: number
  speed: number
  twist: number
  colorTension: number
  bloom: number
  scatter: number
  backgroundDim: number
  terrainEnabled: boolean
  terrainHeight: number
  terrainDepth: number
  terrainOffset: number
  spectrumEnabled: boolean
  kickAuto: boolean
  kickSensitivity: number
  kickLowHz: number
  kickHighHz: number
  bassWeight: number
  midWeight: number
  trebleWeight: number
}

export interface ImmersiveConfig {
  visualEffectsEnabled: boolean
  lyricMotionEnabled: boolean
  lyricPulseEnabled: boolean
  starPulseEnabled: boolean
  backgroundMotion: boolean
  respectReducedMotion: boolean
  particleQuality: ParticleQuality
  lyricDisplayMode: 'multiple' | 'single'
  lyricColor: string
  lyricFontSize: number
  lyricFontFamily: 'default' | 'serif' | 'mono' | 'rounded'
  lyricAlign: 'left' | 'center' | 'right'
  showTranslation: boolean
  showRoma: boolean
  s2t: boolean
  customWallpaper: string | null
  reactiveVisuals: ReactiveVisualsConfig
}

export interface ListeningEvent {
  trackId: string
  name: string
  singer: string
  albumName?: string
  source: string
  interval?: string
  img?: string
  playedAt: number
  durationSec: number
}

export type ListeningReportPeriod = 'day' | 'week' | 'month' | 'year'

export interface ListeningReport {
  period: ListeningReportPeriod
  startAt: number
  endAt: number
  hasEvents: boolean
  listenedSeconds: number
  playCount: number
  uniqueSongCount: number
  topArtist: { name: string; playCount: number; listenedSeconds: number } | null
  topSong: { track: ListeningEvent; playCount: number; listenedSeconds: number } | null
  topLanguage: { id: string; count: number } | null
  topStyle: { id: string; count: number } | null
  hourDistribution: number[]
  trend: Array<{ date: string; playCount: number; listenedSeconds: number; favoriteSong: string }>
}

export interface TrackListeningSummary {
  firstPlayedAt: number | null
  playCount: number
  listenedSeconds: number
}

export interface DownloadRecord {
  id: string
  track: Track
  filePath: string
  quality: string
  size: number
  receivedBytes: number
  status: 'downloading' | 'completed' | 'failed' | 'canceled'
  progress: number
  createdAt: number
  error?: string
  syncedToLocal?: boolean
}

export interface PlaylistTagItem { id: string; name: string }
export interface PlaylistTagGroup { name: string; list: PlaylistTagItem[] }

export interface CommentReply {
  id: string
  text: string
  userName: string
  avatar?: string
  timeStr?: string
  likedCount?: number
}

export interface CommentItem {
  id: string
  text: string
  userName: string
  avatar?: string
  timeStr?: string
  likedCount?: number
  reply?: CommentReply[]
}

export interface CommentPageResult {
  list: CommentItem[]
  total: number
  page: number
  limit: number
  source: 'wy' | 'tx'
  type: 'hot' | 'new'
  hasMore?: boolean
  matchedTrack?: { name: string; singer: string; source: 'wy' | 'tx' }
  error?: string
  webUrl?: string
}

export interface ArtistAlbumItem {
  id: string
  name: string
  cover?: string
  trackCount: number
  tracks: Track[]
}

export interface ArtistDetailResult {
  name: string
  source: OnlineMusicSource
  avatar?: string
  totalTracks: number
  tracks: Track[]
  albums: ArtistAlbumItem[]
}

export interface OfficialSongInfo {
  name: string
  singer: string
  albumName?: string
  interval?: string
  source: string
  songId?: string
  picUrl?: string
  webUrl?: string
  qualities: string[]
}

export interface RecommendResult {
  songs: Track[]
  playlists: PlaylistCard[]
  topLanguage: string
  topStyle: string
  source: OnlineMusicSource
  mode?: RecommendationMode
  reasonsByTrackId?: Record<string, string[]>
  dailyDate?: string
  timeBucket?: 'morning' | 'daytime' | 'evening' | 'late_night'
  isColdStart?: boolean
}

export interface RecommendationFeedbackPayload {
  type: 'dislike_track' | 'dislike_artist' | 'skip_fast' | 'complete' | 'like' | 'impression' | 'set_mode'
  track?: Track
  artist?: string
  mode?: RecommendationMode
  elapsedSeconds?: number
  durationSeconds?: number
}

export interface FMNextResult {
  tracks: Track[]
  reasonsByTrackId: Record<string, string[]>
  timeBucket: string
  consecutiveSkips: number
  mode?: RecommendationMode
}

export interface PlaylistCard {
  id: string
  name: string
  cover: string
  author?: string
  playCount?: string
  total?: number
  desc?: string
  source: OnlineMusicSource
}

export interface PlaylistDetailResult {
  list: Track[]
  total: number
  page: number
  limit: number
  source: OnlineMusicSource
  info: {
    name: string
    cover: string
    desc?: string
    author?: string
    playCount?: string
  }
}

export interface ChartInfo {
  id: string
  bangid: string
  name: string
  source: OnlineMusicSource
}

export interface SearchResult {
  list: Track[]
  total: number
  page: number
  limit: number
  source: OnlineMusicSource
}

export interface LyricResult {
  lyric: string
  tlyric?: string
  rlyric?: string
  lxlyric?: string
}

export interface ResolveResult {
  url: string
  rawUrl: string
  quality: string
  source: string
  apiId?: string
  apiName?: string
  switchedFrom?: string
  matchedTrack?: Track
  cacheSource?: 'disk' | 'memory' | 'network' | 'local'
  timing?: {
    resolveMs: number
    cacheHit: boolean
    prerollHit: boolean
    diskHit?: boolean
    apiMs?: number
    firstByteMs?: number
    verifyMs?: number
  }
}

export interface UserApiSourceCapability {
  type: 'music'
  actions: string[]
  qualitys: string[]
}

export interface UserApiRuntimeStatus {
  id: string
  status: 'idle' | 'initing' | 'ready' | 'error'
  message: string
  sources: Record<string, UserApiSourceCapability>
}

export interface UserApiRecord {
  id: string
  name: string
  description?: string
  version?: string
  author?: string
  homepage?: string
  script?: string
  enabled?: boolean
  builtin?: boolean
  runtime?: UserApiRuntimeStatus
}

export interface ShortcutStatus {
  playPause: boolean
  next: boolean
  previous: boolean
}

export interface DesktopSetting {
  minimizeToTray: boolean
  playMode: PlayMode
  playQuality: AudioQuality
  autoSwitchSource: boolean
  serverUrl: string
  playbackRate?: number
  volume?: number
  muted?: boolean
  downloadDir?: string
  listeningStatsEnabled?: boolean
  disabledBuiltinApiIds?: string[]
  builtinApiEnabled?: boolean
  motionIntensity?: MotionIntensity
  enable3DEffects?: boolean
  enableAudioReactiveUi?: boolean
  recommendHeroMode?: 'coverflow' | 'grid'
  [key: string]: unknown
}

export interface DesktopState {
  userList: Array<{ id: string; name: string; [key: string]: unknown }>
  lists: Record<string, Track[]>
  localTracks: Track[]
  playlistCovers: Record<string, string>
  recentTracks: Track[]
  listeningDays: string[]
  playProgress: Record<string, unknown> | null
  dislikeList: string[]
  searchHistory: string[]
  recommendationFeedback?: RecommendationFeedbackState
  dailyRecommendationCache?: { date: string; source: OnlineMusicSource; mode?: RecommendationMode; result: RecommendResult; page: number }
  userApis: UserApiRecord[]
  selectedApiId: string | null
  setting: DesktopSetting
  theme: DesktopTheme | string
  fontSize: number
  accountSession: {
    user?: { id?: string; username?: string; displayName?: string; email?: string | null }
    accessToken?: string
    refreshToken?: string
    [key: string]: unknown
  } | null
  accountSyncState: {
    enabled: boolean
    strategy: SyncConflictStrategy
    domains: SyncDomain[]
    status: 'idle' | 'syncing' | 'success' | 'error'
    lastSyncAt: number | null
    lastError?: string
    versions: Record<string, number>
  }
  domainUpdatedAt?: Partial<Record<SyncDomain, number>>
  deletedPlaylistIds?: Record<string, number>
  listeningEvents?: ListeningEvent[]
  downloads?: DownloadRecord[]
  customLyrics?: Record<string, string>
  immersive?: ImmersiveConfig
}

export interface MusicPlusApi {
  state: {
    get(): Promise<DesktopState>
    set(key: keyof DesktopState, value: unknown): Promise<DesktopState>
    patch(values: Partial<DesktopState>): Promise<DesktopState>
  }
  music: {
    search(keyword: string, source: OnlineMusicSource, page?: number, options?: MusicCacheOptions): Promise<SearchResult>
    charts(source: OnlineMusicSource, options?: MusicCacheOptions): Promise<ChartInfo[]>
    chartTracks(source: OnlineMusicSource, bangid: string, page?: number, options?: MusicCacheOptions): Promise<SearchResult>
    playlists(source: OnlineMusicSource, sortId?: string, page?: number, tagId?: string, options?: MusicCacheOptions): Promise<{ list: PlaylistCard[]; sortList: Array<{ id: string; name: string }>; total: number; page: number }>
    playlist(source: OnlineMusicSource, id: string, page?: number, options?: MusicCacheOptions): Promise<PlaylistDetailResult>
    hotSearch(source: OnlineMusicSource, options?: MusicCacheOptions): Promise<string[]>
    tipSearch(keyword: string, source: OnlineMusicSource, options?: MusicCacheOptions): Promise<string[]>
    searchPlaylists(keyword: string, source: OnlineMusicSource, page?: number, options?: MusicCacheOptions): Promise<{ list: PlaylistCard[]; total: number; page: number }>
    playlistTags(source: OnlineMusicSource, options?: MusicCacheOptions): Promise<{ hotTag: PlaylistTagItem[]; tags: PlaylistTagGroup[] }>
    importPlaylist(input: string, source?: OnlineMusicSource): Promise<PlaylistDetailResult>
    comments(track: Track, options?: { source?: 'wy' | 'tx'; type?: 'hot' | 'new'; page?: number } & MusicCacheOptions): Promise<CommentPageResult>
    artist(name: string, source?: OnlineMusicSource, options?: MusicCacheOptions): Promise<ArtistDetailResult>
    officialInfo(track: Track): Promise<OfficialSongInfo>
    recommendations(source?: OnlineMusicSource, options?: { refresh?: boolean; mode?: RecommendationMode }): Promise<RecommendResult>
    fmNext(source?: OnlineMusicSource, options?: { reset?: boolean; mode?: RecommendationMode }): Promise<FMNextResult>
    lyric(track: Track, options?: MusicCacheOptions): Promise<LyricResult>
    pic(track: Track, options?: MusicCacheOptions): Promise<string>
    resolve(track: Track, options?: { quality?: AudioQuality; refresh?: boolean; excludeUrls?: string[]; skipDiskCache?: boolean; traceId?: string }): Promise<ResolveResult>
    prefetch(track: Track, options?: { quality?: AudioQuality; depth?: 'url' | 'light' | 'full'; priority?: 'high' | 'normal' | 'low' }): Promise<ResolveResult | null>
    cancelPrefetch?(trackKey: string): Promise<void>
    prefetchDetail(source: OnlineMusicSource, kind: 'playlist' | 'chartTracks', id: string): Promise<void>
    proxyImage(url: string): Promise<string>
  }
  local: {
    importFiles(): Promise<Track[]>
    removeTrack(id: string): Promise<Track[]>
    onUpdated(callback: (tracks: Track[]) => void): () => void
  }
  downloads: {
    list(): Promise<DownloadRecord[]>
    start(track: Track, quality?: AudioQuality): Promise<DownloadRecord>
    retry(id: string): Promise<DownloadRecord>
    cancel(id: string): Promise<DownloadRecord[]>
    remove(id: string, deleteFile?: boolean): Promise<DownloadRecord[]>
    selectDir(): Promise<string | null>
    openFile(filePath: string): Promise<void>
    showInFolder(filePath: string): Promise<void>
    onProgress(callback: (records: DownloadRecord[]) => void): () => void
  }
  library: {
    recordListen(event: ListeningEvent): Promise<void>
    recordRecommendationFeedback(payload: RecommendationFeedbackPayload): Promise<void>
    getReport(period: ListeningReportPeriod): Promise<ListeningReport>
    getTrackSummary(trackId: string): Promise<TrackListeningSummary>
    clearHistory(): Promise<void>
  }
  window: {
    minimize(): Promise<void>
    toggleMaximize(): Promise<boolean>
    close(): Promise<void>
    isMaximized(): Promise<boolean>
    toggleFullscreen(): Promise<boolean>
    onMaximizedChange(callback: (maximized: boolean) => void): () => void
  }
  playback: {
    command(action: 'toggle' | 'next' | 'previous'): void
    update(track: Track | null, playing: boolean): void
    onCommand(callback: (action: 'toggle' | 'next' | 'previous' | 'quit') => void): () => void
  }
  dialog: {
    openAudio(): Promise<string[] | null>
    openScript(): Promise<string | null>
    openImage(): Promise<{ dataUrl: string; filePath: string } | null>
    exportBackup(): Promise<{ ok: boolean; filePath?: string; canceled?: boolean }>
    importBackup(): Promise<{ ok: boolean; importedPlaylists: number; importedTracks: number; canceled?: boolean }>
    exportLyric(fileName: string, content: string): Promise<{ ok: boolean; filePath?: string; canceled?: boolean }>
  }
  apis: {
    list(): Promise<UserApiRecord[]>
    import(script: string): Promise<UserApiRecord>
    remove(id: string): Promise<UserApiRecord[]>
    select(id: string): Promise<UserApiRecord[]>
    toggle(id: string, enabled: boolean): Promise<UserApiRecord[]>
    test(id: string): Promise<{ ok: boolean; message: string; source?: string; url?: string }>
  }
  account: {
    request(path: string, method?: string, data?: unknown): Promise<any>
    sync(domains?: SyncDomain[], strategy?: SyncConflictStrategy): Promise<any>
  }
  app: {
    getVersion(): Promise<string>
    getShortcutStatus(): Promise<ShortcutStatus>
    openExternal(url: string): Promise<void>
    getCacheInfo(): Promise<{ imageBytes: number; imageFiles: number; apiBytes: number; audioBytes?: number; audioFiles?: number; totalBytes: number }>
    clearCache(): Promise<{ clearedBytes: number; imageBytes: number; imageFiles: number; apiBytes: number; audioBytes?: number; audioFiles?: number; totalBytes: number }>
  }
}

declare global {
  interface Window {
    musicPlus: MusicPlusApi
  }
}
