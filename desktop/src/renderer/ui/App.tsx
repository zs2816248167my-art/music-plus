import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  ArtistDetailResult,
  AudioQuality,
  ChartInfo,
  CommentPageResult,
  DesktopSetting,
  DesktopState,
  DownloadRecord,
  ImmersiveConfig,
  ListeningReport,
  ListeningReportPeriod,
  LyricResult,
  OfficialSongInfo,
  OnlineMusicSource,
  PlaylistCard,
  PlaylistDetailResult,
  PlaylistTagGroup,
  PlaylistTagItem,
  PlayMode,
  RecommendResult,
  ResolveResult,
  ShortcutStatus,
  Track,
  TrackListeningSummary,
  UserApiRecord,
} from '../../shared/ipcTypes'
import type { SyncConflictStrategy, SyncDomain } from '../../../../shared/sync/types'
import ArtistDrawer from './components/ArtistDrawer'
import CommentsDrawer from './components/CommentsDrawer'
import DetailView from './components/DetailView'
import Modal from './components/Modal'
import PlayerBar from './components/PlayerBar'
import PlaylistImportModal from './components/PlaylistImportModal'
import PlaylistPickerModal from './components/PlaylistPickerModal'
import QueueDrawer from './components/QueueDrawer'
import Sidebar, { type SidebarPage } from './components/Sidebar'
import SongInfoModal from './components/SongInfoModal'
import Toast, { type ToastItem, type ToastKind } from './components/Toast'
import TopBar from './components/TopBar'
import { desktopAudioAnalyzer } from './immersive/audioAnalyzer'
import ImmersivePlayer from './immersive/ImmersivePlayer'
import AccountPage from './pages/AccountPage'
import ApisPage from './pages/ApisPage'
import ChartsPage from './pages/ChartsPage'
import DiscoverPage from './pages/DiscoverPage'
import LibraryPage, { type LibraryTab } from './pages/LibraryPage'
import PlaylistPage from './pages/PlaylistPage'
import RecommendPage from './pages/RecommendPage'
import ReportPage from './pages/ReportPage'
import SearchPage from './pages/SearchPage'
import SettingsPage from './pages/SettingsPage'
import { getPlaybackSnapshot, setPlaybackTime } from './playbackClock'
import { PlaybackSlotGuard } from './playbackSlotGuard'
import { cleanError, dayKey, sourceName } from './utils'
import { repairSavedPlaylistTracks } from '../../shared/trackMetadata'

type AppRoute =
  | { page: SidebarPage; playlistId?: string; libraryTab?: LibraryTab }
  | { page: 'search' }

type DetailState = {
  title: string
  cover?: string
  description?: string
  author?: string
  playCount?: string
  source?: string
  tracks: Track[]
} | null

type DialogModalState =
  | { type: 'createPlaylist' }
  | { type: 'renamePlaylist'; id: string; value: string }
  | { type: 'deletePlaylist'; id: string; name: string }
  | { type: 'clearRecent' }
  | { type: 'deleteApi'; id: string; name: string }
  | { type: 'pasteApi' }
  | { type: 'clearQueue' }
  | { type: 'quickSleep' }
  | { type: 'quickQuality' }
  | null

const DEFAULT_REACTIVE_VISUALS = {
  intensity: 0.85,
  depth: 0.2,
  coverResolution: 512,
  cinema: 0.5,
  cinemaEnabled: true,
  particleGlow: false,
  outlineHighlight: false,
  starRiver: true,
  particleSize: 1,
  speed: 1,
  twist: 0,
  colorTension: 1.1,
  bloom: 0.62,
  scatter: 0,
  backgroundDim: 0.2,
  terrainEnabled: false,
  terrainHeight: 0.55,
  terrainDepth: 0.6,
  terrainOffset: 0.78,
  spectrumEnabled: false,
  kickAuto: true,
  kickSensitivity: 1,
  kickLowHz: 45,
  kickHighHz: 170,
  bassWeight: 1,
  midWeight: 0.65,
  trebleWeight: 0.45,
}

const DEFAULT_IMMERSIVE: ImmersiveConfig = {
  visualEffectsEnabled: true,
  lyricMotionEnabled: true,
  lyricPulseEnabled: true,
  starPulseEnabled: true,
  backgroundMotion: true,
  respectReducedMotion: true,
  particleQuality: 'auto',
  lyricDisplayMode: 'multiple',
  lyricColor: '#A8F6FF',
  lyricFontSize: 28,
  lyricFontFamily: 'default',
  lyricAlign: 'center',
  showTranslation: true,
  showRoma: false,
  s2t: false,
  customWallpaper: null,
  reactiveVisuals: DEFAULT_REACTIVE_VISUALS,
}

const defaultState: DesktopState = {
  userList: [],
  lists: { default: [], love: [], temp: [] },
  localTracks: [],
  playlistCovers: {},
  recentTracks: [],
  listeningDays: [],
  listeningEvents: [],
  downloads: [],
  customLyrics: {},
  immersive: DEFAULT_IMMERSIVE,
  playProgress: null,
  dislikeList: [],
  searchHistory: [],
  userApis: [],
  selectedApiId: null,
  setting: {
    minimizeToTray: true,
    playMode: 'list',
    playQuality: '320k',
    autoSwitchSource: true,
    serverUrl: 'http://localhost:3000',
    playbackRate: 1,
    volume: 0.85,
    muted: false,
    listeningStatsEnabled: true,
  },
  theme: 'light',
  fontSize: 14,
  accountSession: null,
  accountSyncState: {
    enabled: true,
    strategy: 'merge',
    domains: ['playlists', 'recentTracks', 'preferences', 'userApis', 'settings'],
    status: 'idle',
    lastSyncAt: null,
    versions: {},
  },
}

const mergeState = (value: DesktopState): DesktopState => ({
  ...defaultState,
  ...value,
  lists: repairSavedPlaylistTracks({ ...defaultState.lists, ...(value.lists ?? {}) }),
  setting: { ...defaultState.setting, ...(value.setting ?? {}) },
  immersive: {
    ...DEFAULT_IMMERSIVE,
    ...(value.immersive ?? {}),
    reactiveVisuals: {
      ...DEFAULT_REACTIVE_VISUALS,
      ...(value.immersive?.reactiveVisuals ?? {}),
    },
  },
  accountSyncState: { ...defaultState.accountSyncState, ...(value.accountSyncState ?? {}) },
})

const trackKeyOf = (track: Track, quality?: string): string => `${track.source}:${track.id}:${quality ?? ''}`
const sameTrack = (a?: Track | null, b?: Track | null): boolean => Boolean(a && b && a.id === b.id && a.source === b.source)
const parseDuration = (value?: string): number => {
  const parts = String(value ?? '').split(':').map(Number)
  if (!parts.length || parts.some((part) => !Number.isFinite(part))) return 0
  return parts.reduce((total, part) => total * 60 + part, 0)
}
const playModeLabels: Record<PlayMode, string> = {
  list: '列表循环',
  shuffle: '随机播放',
  order: '顺序播放',
  single: '单曲循环',
  stop: '播完停止',
}
const qualities: AudioQuality[] = ['128k', '320k', 'flac', 'flac24bit']
const playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 2]

export default function App() {
  const [state, setState] = useState<DesktopState>(defaultState)
  const [apis, setApis] = useState<UserApiRecord[]>([])
  const [version, setVersion] = useState('2.0.0')
  const [shortcuts, setShortcuts] = useState<ShortcutStatus>({ playPause: false, next: false, previous: false })
  const [maximized, setMaximized] = useState(false)

  // 导航与原子历史栈（防止连续切页导致后退/前进失步）
  const [navHistory, setNavHistory] = useState<{ stack: AppRoute[]; index: number }>({
    stack: [{ page: 'recommend' }],
    index: 0,
  })
  const route = navHistory.stack[navHistory.index] ?? { page: 'recommend' }
  const [detail, setDetail] = useState<DetailState>(null)

  // 全局 Toast 队列
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const pushToast = useCallback((message: string, kind: ToastKind = 'info', duration = 2600) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev.slice(-3), { id, message, kind, duration }])
  }, [])
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  // 发现/推荐/榜单/搜索状态
  const [source, setSource] = useState<OnlineMusicSource>('wy')
  const [query, setQuery] = useState('')
  const [hotSearches, setHotSearches] = useState<string[]>([])
  const [suggestions, setSuggestions] = useState<string[]>([])

  const [recommend, setRecommend] = useState<RecommendResult | null>(null)
  const [recommendLoading, setRecommendLoading] = useState(false)
  const [recommendError, setRecommendError] = useState<string | undefined>()
  const [fmMode, setFmMode] = useState(false)

  const [playlists, setPlaylists] = useState<PlaylistCard[]>([])
  const [sortList, setSortList] = useState<Array<{ id: string; name: string }>>([])
  const [selectedSort, setSelectedSort] = useState<string | undefined>()
  const [selectedTag, setSelectedTag] = useState<string | undefined>()
  const [hotTags, setHotTags] = useState<PlaylistTagItem[]>([])
  const [tagGroups, setTagGroups] = useState<PlaylistTagGroup[]>([])
  const [discoverPage, setDiscoverPage] = useState(1)
  const [discoverTotal, setDiscoverTotal] = useState(0)
  const [discoverLoading, setDiscoverLoading] = useState(false)
  const [discoverError, setDiscoverError] = useState<string | undefined>()

  const [charts, setCharts] = useState<ChartInfo[]>([])
  const [selectedChart, setSelectedChart] = useState<ChartInfo | null>(null)
  const [chartTracks, setChartTracks] = useState<Track[]>([])
  const [chartsLoading, setChartsLoading] = useState(false)
  const [chartsError, setChartsError] = useState<string | undefined>()

  const [searchTab, setSearchTab] = useState<'songs' | 'playlists'>('songs')
  const [searchTracks, setSearchTracks] = useState<Track[]>([])
  const [searchPlaylists, setSearchPlaylists] = useState<PlaylistCard[]>([])
  const [searchPage, setSearchPage] = useState(1)
  const [searchTotal, setSearchTotal] = useState(0)
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState<string | undefined>()

  // 听歌报告
  const [reportPeriod, setReportPeriod] = useState<ListeningReportPeriod>('week')
  const [report, setReport] = useState<ListeningReport | null>(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState<string | undefined>()

  // 我的歌单筛选/排序/多选
  const [playlistFilter, setPlaylistFilter] = useState('')
  const [playlistSort, setPlaylistSort] = useState<'default' | 'name' | 'artist'>('default')
  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([])

  // 播放状态与双 <audio> 槽位极速引擎（TTFS < 12ms）
  const [queue, setQueue] = useState<Track[]>([])
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [lyric, setLyric] = useState<LyricResult | null>(null)
  const [trackSummary, setTrackSummary] = useState<TrackListeningSummary | null>(null)
  const [showImmersive, setShowImmersive] = useState(false)
  const [showQueue, setShowQueue] = useState(false)

  // 睡眠定时器
  const [sleepEndAt, setSleepEndAt] = useState<number | null>(null)
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null)
  const [sleepAfterCurrent, setSleepAfterCurrent] = useState(false)

  // 抽屉与弹窗
  const [commentsTrack, setCommentsTrack] = useState<Track | null>(null)
  const [commentsResult, setCommentsResult] = useState<CommentPageResult | null>(null)
  const [commentsLoading, setCommentsLoading] = useState(false)

  const [artistName, setArtistName] = useState<string | null>(null)
  const [artistResult, setArtistResult] = useState<ArtistDetailResult | null>(null)
  const [artistLoading, setArtistLoading] = useState(false)

  const [songInfoRequest, setSongInfoRequest] = useState<{ track: Track; info: OfficialSongInfo | null; loading: boolean } | null>(null)
  const songInfoTrack = songInfoRequest?.track ?? null
  const setSongInfoTrack = useCallback((track: Track | null) => {
    const request = track ? { track, info: null, loading: true } : null
    setSongInfoRequest(request)
    if (!request) return

    void (async () => {
      let info: OfficialSongInfo | null = null
      try {
        info = await window.musicPlus.music.officialInfo(request.track)
      } catch {
        // 资料读取失败时，弹窗仍显示该曲目已有的信息。
      }
      setSongInfoRequest(current => current === request ? { ...request, info, loading: false } : current)
    })()
  }, [])

  const [importOpen, setImportOpen] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<PlaylistDetailResult | null>(null)

  const [pickerTrack, setPickerTrack] = useState<Track | null>(null)
  const [pickerBatchTracks, setPickerBatchTracks] = useState<Track[] | null>(null)
  const [dialogModal, setDialogModal] = useState<DialogModalState>(null)
  const [modalInput, setModalInput] = useState('')
  const [testingApiId, setTestingApiId] = useState<string | null>(null)

  // 账号表单
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')

  // 双槽位 Audio Refs
  const audioSlotsRef = useRef<[HTMLAudioElement | null, HTMLAudioElement | null]>([null, null])
  const activeSlotRef = useRef<0 | 1>(0)
  const playbackGuardRef = useRef(new PlaybackSlotGuard())
  const lyricSeqRef = useRef(0)
  const standbyPreparedRef = useRef<{ slot: 0 | 1; key: string; resolved: ResolveResult; ready: boolean } | null>(null)
  const prefetchedKeysRef = useRef<Set<string>>(new Set())
  const playStartInfoRef = useRef<{ track: Track; startedAt: number; listenedSec: number } | null>(null)
  const fmFetchRef = useRef(false)
  const suggestionSeqRef = useRef(0)
  const detailPrefetchTimersRef = useRef<Map<string, number>>(new Map())
  const detailPrefetchedRef = useRef<Set<string>>(new Set())

  const stateRef = useRef(state)
  const queueRef = useRef(queue)
  const currentTrackRef = useRef(currentTrack)
  const isPlayingRef = useRef(isPlaying)
  const sleepAfterCurrentRef = useRef(sleepAfterCurrent)
  stateRef.current = state
  queueRef.current = queue
  currentTrackRef.current = currentTrack
  isPlayingRef.current = isPlaying
  sleepAfterCurrentRef.current = sleepAfterCurrent

  const getActiveAudio = () => audioSlotsRef.current[activeSlotRef.current]
  const getStandbySlot = (): 0 | 1 => (activeSlotRef.current === 0 ? 1 : 0)

  const proxyImage = useCallback((url: string) => window.musicPlus.music.proxyImage(url), [])

  const cachedSearchTerms = useMemo(() => {
    const terms: string[] = [...state.searchHistory]
    const addTracks = (tracks: Track[]) => {
      tracks.forEach((track) => {
        terms.push(track.name)
        if (track.singer) terms.push(track.singer)
      })
    }
    addTracks(state.recentTracks)
    addTracks(state.localTracks)
    Object.values(state.lists).forEach(addTracks)
    addTracks(recommend?.songs ?? [])
    addTracks(searchTracks)
    addTracks(chartTracks)
    return [...new Set(terms.filter(Boolean))].slice(0, 200)
  }, [chartTracks, recommend?.songs, searchTracks, state.lists, state.localTracks, state.recentTracks, state.searchHistory])

  const prefetchDetail = useCallback((sourceId: OnlineMusicSource, kind: 'playlist' | 'chart', id: string) => {
    const key = `${sourceId}:${kind}:${id}`
    if (detailPrefetchedRef.current.has(key)) return
    const existing = detailPrefetchTimersRef.current.get(key)
    if (existing !== undefined) window.clearTimeout(existing)
    const timer = window.setTimeout(() => {
      detailPrefetchTimersRef.current.delete(key)
      detailPrefetchedRef.current.add(key)
      void window.musicPlus.music.prefetchDetail?.(sourceId, kind === 'chart' ? 'chartTracks' : 'playlist', id).catch(() => {
        detailPrefetchedRef.current.delete(key)
      })
    }, 120)
    detailPrefetchTimersRef.current.set(key, timer)
  }, [])

  // 持久化状态封装
  const persistSet = useCallback(async <K extends keyof DesktopState>(key: K, value: DesktopState[K]) => {
    const next = mergeState(await window.musicPlus.state.set(key, value))
    setState(next)
    return next
  }, [])

  const persistPatch = useCallback(async (values: Partial<DesktopState>) => {
    const next = mergeState(await window.musicPlus.state.patch(values))
    setState(next)
    return next
  }, [])

  const patchSetting = useCallback(async (values: Partial<DesktopSetting>) => {
    const next = await persistSet('setting', { ...stateRef.current.setting, ...values })
    return next
  }, [persistSet])

  const updateImmersive = useCallback((patch: Partial<ImmersiveConfig>) => {
    const current = stateRef.current.immersive ?? DEFAULT_IMMERSIVE
    const next: ImmersiveConfig = {
      ...current,
      ...patch,
      reactiveVisuals: {
        ...current.reactiveVisuals,
        ...(patch.reactiveVisuals ?? {}),
      },
    }
    setState((prev) => ({ ...prev, immersive: next }))
    void window.musicPlus.state.set('immersive', next)
  }, [])

  // 导航控制
  const navigate = useCallback((nextRoute: AppRoute) => {
    setDetail(null)
    setSelectedTrackIds([])
    setPlaylistFilter('')
    setNavHistory((prev) => {
      const cur = prev.stack[prev.index]
      if (
        cur &&
        cur.page === nextRoute.page &&
        ('playlistId' in cur ? cur.playlistId : undefined) === ('playlistId' in nextRoute ? nextRoute.playlistId : undefined) &&
        ('libraryTab' in cur ? cur.libraryTab : undefined) === ('libraryTab' in nextRoute ? nextRoute.libraryTab : undefined)
      ) {
        return prev
      }
      const nextStack = [...prev.stack.slice(0, prev.index + 1), nextRoute].slice(-40)
      return { stack: nextStack, index: nextStack.length - 1 }
    })
  }, [])

  const goBack = useCallback(() => {
    if (detail) { setDetail(null); return }
    setNavHistory((prev) => (prev.index > 0 ? { ...prev, index: prev.index - 1 } : prev))
  }, [detail])

  const goForward = useCallback(() => {
    setNavHistory((prev) => (prev.index < prev.stack.length - 1 ? { ...prev, index: prev.index + 1 } : prev))
  }, [])

  // 主题与字号同步
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme || 'light'
    document.documentElement.style.fontSize = `${Math.max(12, Math.min(20, state.fontSize || 14))}px`
  }, [state.theme, state.fontSize])

  // 音量与倍速同步双槽位
  const volume = state.setting.volume ?? 0.85
  const muted = Boolean(state.setting.muted)
  const playbackRate = state.setting.playbackRate ?? 1
  const playMode: PlayMode = state.setting.playMode ?? 'list'

  useEffect(() => {
    for (const audio of audioSlotsRef.current) {
      if (!audio) continue
      audio.volume = muted ? 0 : Math.max(0, Math.min(1, volume))
      audio.muted = muted
      audio.playbackRate = playbackRate
    }
  }, [volume, muted, playbackRate])

  // 初始化加载
  const refreshApis = useCallback(async () => {
    const list = await window.musicPlus.apis.list()
    setApis(list)
    return list
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const [initialState, apiList, appVersion, shortcutState, isMax] = await Promise.all([
          window.musicPlus.state.get(),
          window.musicPlus.apis.list(),
          window.musicPlus.app.getVersion(),
          window.musicPlus.app.getShortcutStatus(),
          window.musicPlus.window.isMaximized(),
        ])
        if (!active) return
        const merged = mergeState(initialState)
        setState(merged)
        setApis(apiList)
        setVersion(appVersion)
        setShortcuts(shortcutState)
        setMaximized(isMax)
        if (merged.recentTracks.length) {
          setQueue(merged.recentTracks.slice(0, 50))
        }
      } catch (error) {
        if (active) pushToast(cleanError(error), 'error')
      }
    })()

    const offMax = window.musicPlus.window.onMaximizedChange(setMaximized)
    const offDownload = window.musicPlus.downloads.onProgress((records: DownloadRecord[]) => {
      setState((prev) => ({ ...prev, downloads: records }))
    })
    return () => {
      active = false
      offMax()
      offDownload()
    }
  }, [pushToast])

  // 睡眠定时倒计时
  useEffect(() => {
    if (!sleepEndAt) {
      setSleepRemainingSec(null)
      return
    }
    const tick = () => {
      const remain = Math.max(0, Math.ceil((sleepEndAt - Date.now()) / 1000))
      setSleepRemainingSec(remain)
      if (remain <= 0) {
        setSleepEndAt(null)
        getActiveAudio()?.pause()
        setIsPlaying(false)
        pushToast('睡眠定时已到，已暂停播放', 'info')
      }
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [sleepEndAt, pushToast])

  const setSleepTimer = useCallback((minutes: number | null, afterCurrent?: boolean) => {
    if (afterCurrent) {
      setSleepEndAt(null)
      setSleepAfterCurrent(true)
      pushToast('已开启：播完当前歌曲后停止', 'success')
      return
    }
    setSleepAfterCurrent(false)
    if (minutes && minutes > 0) {
      setSleepEndAt(Date.now() + minutes * 60_000)
      pushToast(`睡眠定时已设为 ${minutes} 分钟`, 'success')
    } else {
      setSleepEndAt(null)
      pushToast('已关闭睡眠定时', 'info')
    }
  }, [pushToast])

  // 记录听歌事件
  const flushListeningEvent = useCallback(() => {
    const info = playStartInfoRef.current
    playStartInfoRef.current = null
    if (!info || !stateRef.current.setting.listeningStatsEnabled) return
    const elapsedSec = Math.round(Math.max(info.listenedSec, (Date.now() - info.startedAt) / 1000))
    if (elapsedSec < 8) return
    void window.musicPlus.library.recordListen({
      trackId: info.track.id,
      name: info.track.name,
      singer: info.track.singer,
      albumName: info.track.albumName,
      source: String(info.track.source),
      interval: info.track.interval,
      img: info.track.img,
      playedAt: info.startedAt,
      durationSec: Math.min(elapsedSec, 1800),
    }).catch(() => undefined)
  }, [])

  // 喜欢状态辅助
  const likedSet = useMemo(() => new Set((state.lists.love ?? []).map((t) => `${t.source}:${t.id}`)), [state.lists.love])
  const isTrackFavorite = useCallback((track?: Track | null) => Boolean(track && likedSet.has(`${track.source}:${track.id}`)), [likedSet])

  const toggleFavorite = useCallback(async (track: Track) => {
    const previousState = stateRef.current
    const love = previousState.lists.love ?? []
    const exists = love.some((item) => sameTrack(item, track))
    const nextLove = exists ? love.filter((item) => !sameTrack(item, track)) : [track, ...love]
    const nextLists = { ...previousState.lists, love: nextLove }
    const optimisticState = { ...previousState, lists: nextLists }
    stateRef.current = optimisticState
    setState(optimisticState)
    if (!exists) void window.musicPlus.library.recordRecommendationFeedback({ type: 'like', track })
    try {
      const persisted = mergeState(await window.musicPlus.state.set('lists', nextLists))
      stateRef.current = persisted
      setState(persisted)
      pushToast(exists ? `已取消喜欢《${track.name}》` : `已添加到我喜欢的音乐`, 'success')
    } catch (error) {
      stateRef.current = previousState
      setState(previousState)
      pushToast(`同步喜欢状态失败：${cleanError(error)}`, 'error')
    }
  }, [pushToast])

  // 预热音轨
  const prefetchTrack = useCallback((track: Track) => {
    if (track.source === 'local') return
    const quality = stateRef.current.setting.playQuality
    const key = trackKeyOf(track, quality)
    if (prefetchedKeysRef.current.has(key)) return
    prefetchedKeysRef.current.add(key)
    void window.musicPlus.music.prefetch(track, { quality }).catch(() => {
      prefetchedKeysRef.current.delete(key)
    })
  }, [])

  // 核心极速起播逻辑（保留双槽位秒切 + 挂载 Web Audio 分析器）
  const playTrack = useCallback(async (track: Track, nextQueue?: Track[], forceRefresh = false) => {
    const clickAt = performance.now()
    const previous = playStartInfoRef.current
    const previousAudio = getActiveAudio()
    if (previous && currentTrackRef.current && !sameTrack(previous.track, track)) {
      const elapsed = previous.listenedSec || previousAudio?.currentTime || 0
      const total = previousAudio?.duration || parseDuration(previous.track.interval)
      if (elapsed < 30 && total > 0 && elapsed / total < 0.15) {
        void window.musicPlus.library.recordRecommendationFeedback({ type: 'skip_fast', track: previous.track, elapsedSeconds: elapsed, durationSeconds: total })
        if (fmMode) {
          void window.musicPlus.music.fmNext(source).then((next) => {
            setQueue((current) => {
              const keys = new Set(current.map((item) => `${item.source}:${item.id}`))
              return [...current, ...next.tracks.filter((item) => !keys.has(`${item.source}:${item.id}`))]
            })
          }).catch(() => undefined)
        }
      }
    }
    flushListeningEvent()
    if (nextQueue && nextQueue.length > 0) setQueue(nextQueue)
    const guard = playbackGuardRef.current
    const seq = guard.nextSequence()
    guard.pauseAll(audioSlotsRef.current)
    guard.unbindAll()
    const quality = stateRef.current.setting.playQuality
    const key = trackKeyOf(track, quality)

    setCurrentTrack(track)
    setPlaybackTime(0, 0, 0)
    setIsPlaying(false)
    setLyric(null)
    desktopAudioAnalyzer.resetHistory()
    void desktopAudioAnalyzer.resume().catch(() => undefined)

    // 异步拉取单曲听歌统计、歌词与缺失封面（不阻塞起播）
    void window.musicPlus.library.getTrackSummary(track.id).then(setTrackSummary).catch(() => setTrackSummary(null))
    const lrcSeq = ++lyricSeqRef.current
    void window.musicPlus.music.lyric(track).then((result) => {
      if (lrcSeq === lyricSeqRef.current) setLyric(result)
    }).catch(() => undefined)
    if (!track.img && track.source !== 'local') {
      void window.musicPlus.music.pic(track).then((img) => {
        if (img && guard.isCurrent(seq)) {
          setCurrentTrack((prev) => (prev && sameTrack(prev, track) ? { ...prev, img } : prev))
        }
      }).catch(() => undefined)
    }

    // 命中备槽零延迟秒切
    const standby = standbyPreparedRef.current
    const standbyAudio = standby ? audioSlotsRef.current[standby.slot] : null
    if (
      !forceRefresh &&
      standby &&
      standby.key === key &&
      standbyAudio &&
      (standbyAudio.src === standby.resolved.url || standbyAudio.currentSrc === standby.resolved.url)
    ) {
      const prevAudio = getActiveAudio()
      guard.pauseSlot(prevAudio)
      if (prevAudio && prevAudio !== standbyAudio) prevAudio.currentTime = 0
      activeSlotRef.current = standby.slot
      guard.setActiveSlot(standby.slot)
      guard.bindSlot(standby.slot, seq)
      standbyPreparedRef.current = null
      const audio = standbyAudio
      audio.currentTime = 0
      desktopAudioAnalyzer.attachAudioElement(audio)
      audio.volume = stateRef.current.setting.muted ? 0 : (stateRef.current.setting.volume ?? 0.85)
      audio.muted = Boolean(stateRef.current.setting.muted)
      audio.playbackRate = stateRef.current.setting.playbackRate ?? 1
      try {
        await audio.play()
        if (guard.pauseIfStale(audio, seq)) return
        setIsPlaying(true)
        setPlaybackTime(audio.currentTime, Number.isFinite(audio.duration) ? audio.duration : 0, audio.buffered.length > 0 ? audio.buffered.end(audio.buffered.length - 1) : 0)
        window.musicPlus.playback.update(track, true)
        playStartInfoRef.current = { track, startedAt: Date.now(), listenedSec: 0 }
        console.info(`[TTFS] slotSwap=true totalMs=${(performance.now() - clickAt).toFixed(1)} track=${track.name}`)
      } catch (error) {
        guard.pauseSlot(audio)
        if (guard.isCurrent(seq)) {
          guard.unbindAll()
          setIsPlaying(false)
          pushToast(`播放失败：${cleanError(error)}`, 'error')
        }
      }
      // 后台记录最近播放
      const recent = [track, ...stateRef.current.recentTracks.filter((item) => !sameTrack(item, track))].slice(0, 100)
      const days = [...new Set([...stateRef.current.listeningDays, dayKey()])]
      void persistPatch({ recentTracks: recent, listeningDays: days })
      return
    }

    try {
      const resolved = await window.musicPlus.music.resolve(track, { quality, refresh: forceRefresh })
      if (guard.pauseIfStale(null, seq)) return
      const audio = getActiveAudio()
      if (!audio) return
      guard.pauseAll(audioSlotsRef.current)
      guard.setActiveSlot(activeSlotRef.current)
      guard.bindSlot(activeSlotRef.current, seq)
      desktopAudioAnalyzer.attachAudioElement(audio)
      const sameSource = audio.src === resolved.url
      audio.pause()
      if (sameSource) {
        audio.currentTime = 0
      } else {
        audio.src = resolved.url
        audio.load()
      }
      audio.volume = stateRef.current.setting.muted ? 0 : (stateRef.current.setting.volume ?? 0.85)
      audio.muted = Boolean(stateRef.current.setting.muted)
      audio.playbackRate = stateRef.current.setting.playbackRate ?? 1
      await audio.play()
      if (guard.pauseIfStale(audio, seq)) return
      setIsPlaying(true)
      window.musicPlus.playback.update(track, true)
      playStartInfoRef.current = { track, startedAt: Date.now(), listenedSec: 0 }
      console.info(
        `[TTFS] slotSwap=false totalMs=${(performance.now() - clickAt).toFixed(1)} resolveMs=${resolved.timing?.resolveMs ?? 0} cacheHit=${Boolean(resolved.timing?.cacheHit)} prerollHit=${Boolean(resolved.timing?.prerollHit)}`,
      )
      if (resolved.switchedFrom) {
        pushToast(`已自动换源至 ${sourceName(resolved.source)} 播放`, 'info')
      }
      const recent = [track, ...stateRef.current.recentTracks.filter((item) => !sameTrack(item, track))].slice(0, 100)
      const days = [...new Set([...stateRef.current.listeningDays, dayKey()])]
      void persistPatch({ recentTracks: recent, listeningDays: days })
    } catch (error) {
      if (guard.isCurrent(seq)) {
        guard.pauseAll(audioSlotsRef.current)
        guard.unbindAll()
        setIsPlaying(false)
        pushToast(cleanError(error), 'error')
      }
    }
  }, [flushListeningEvent, persistPatch, pushToast, source, fmMode])

  const startPrivateFM = useCallback(async () => {
    try {
      const next = await window.musicPlus.music.fmNext(source, { reset: true })
      setFmMode(true)
      if (next.tracks.length) void playTrack(next.tracks[0], next.tracks)
      pushToast('私人漫游已开启', 'success')
    } catch (error) {
      pushToast(`私人漫游启动失败：${cleanError(error)}`, 'error')
    }
  }, [playTrack, pushToast, source])

  const handleDislike = useCallback((track: Track) => {
    void window.musicPlus.library.recordRecommendationFeedback({ type: 'dislike_track', track })
    setRecommend((current) => current ? { ...current, songs: current.songs.filter((item) => !sameTrack(item, track)) } : current)
    const filteredQueue = queueRef.current.filter((item) => !sameTrack(item, track))
    setQueue(filteredQueue)
    if (currentTrackRef.current && sameTrack(currentTrackRef.current, track)) {
      const next = filteredQueue.find((item) => !sameTrack(item, track))
      if (next) void playTrack(next, filteredQueue)
      else { setCurrentTrack(null); setIsPlaying(false) }
    }
    pushToast('已减少类似推荐', 'success', 1800)
  }, [playTrack, pushToast])

  // 稳定播放 1.2s 后自动预热下一曲并装入备用 <audio> 槽位
  const computeNextTrack = useCallback((step: 1 | -1, autoEnded = false): Track | null => {
    const list = queueRef.current
    const cur = currentTrackRef.current
    if (!list.length) return null
    const mode = stateRef.current.setting.playMode ?? 'list'
    if (autoEnded && mode === 'stop') return null
    if (autoEnded && mode === 'single') return cur
    const idx = cur ? list.findIndex((item) => sameTrack(item, cur)) : -1
    if (mode === 'shuffle') {
      if (list.length === 1) return list[0]
      let nextIdx = idx
      while (nextIdx === idx) nextIdx = Math.floor(Math.random() * list.length)
      return list[nextIdx]
    }
    if (autoEnded && mode === 'order' && idx >= list.length - 1) return null
    const nextIdx = idx < 0 ? 0 : (idx + step + list.length) % list.length
    return list[nextIdx]
  }, [])

  useEffect(() => {
    if (!isPlaying || !currentTrack || !queue.length) return
    const timer = window.setTimeout(() => {
      const next = computeNextTrack(1, false)
      if (!next || sameTrack(next, currentTrack) || next.source === 'local') return
      const quality = stateRef.current.setting.playQuality
      const key = trackKeyOf(next, quality)
      if (standbyPreparedRef.current?.key === key) return
      const requestSeq = playbackGuardRef.current.seq
      const requestKey = key
      void window.musicPlus.music.prefetch(next, { quality }).then((resolved) => {
        if (!resolved) return
        const standbySlot = getStandbySlot()
        const standbyAudio = audioSlotsRef.current[standbySlot]
        const latestNext = computeNextTrack(1, false)
        const latestQuality = stateRef.current.setting.playQuality
        const expectedNextKey = latestNext ? trackKeyOf(latestNext, latestQuality) : ''
        playbackGuardRef.current.applyPrefetchToStandby({
          requestSeq,
          key: requestKey,
          currentKey: expectedNextKey,
          standbySlot,
          audio: standbyAudio,
          resolved,
          getUrl: (value) => value.url,
          accept: (value) => {
            standbyPreparedRef.current = { ...value, ready: true }
          },
        })
      }).catch(() => undefined)
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [computeNextTrack, currentTrack, isPlaying, queue])

  useEffect(() => {
    if (!fmMode || !queue.length || fmFetchRef.current) return
    const index = currentTrack ? queue.findIndex((item) => sameTrack(item, currentTrack)) : -1
    if (index < 0 || queue.length - index - 1 > 5) return
    fmFetchRef.current = true
    void window.musicPlus.music.fmNext(source).then((next) => {
      setQueue((current) => {
        const keys = new Set(current.map((item) => `${item.source}:${item.id}`))
        return [...current, ...next.tracks.filter((item) => !keys.has(`${item.source}:${item.id}`))]
      })
    }).catch(() => undefined).finally(() => { fmFetchRef.current = false })
  }, [currentTrack, fmMode, queue, source])

  const togglePlay = useCallback(() => {
    const audio = getActiveAudio()
    if (!currentTrackRef.current) {
      if (queueRef.current.length) void playTrack(queueRef.current[0], queueRef.current)
      return
    }
    const current = currentTrackRef.current
    const guard = playbackGuardRef.current
    if (!audio || !guard.isSlotBound(activeSlotRef.current)) {
      void playTrack(current)
      return
    }
    if (audio.paused) {
      void desktopAudioAnalyzer.resume().catch(() => undefined)
      void audio.play().then(() => {
        setIsPlaying(true)
        window.musicPlus.playback.update(currentTrackRef.current, true)
      }).catch((error) => pushToast(cleanError(error), 'error'))
    } else {
      audio.pause()
      setIsPlaying(false)
      window.musicPlus.playback.update(currentTrackRef.current, false)
    }
  }, [playTrack, pushToast])

  const playStep = useCallback((step: 1 | -1, autoEnded = false) => {
    if (autoEnded && sleepAfterCurrentRef.current) {
      setSleepAfterCurrent(false)
      setIsPlaying(false)
      pushToast('已播完当前歌曲并自动停止', 'info')
      return
    }
    const next = computeNextTrack(step, autoEnded)
    if (!next) {
      setIsPlaying(false)
      return
    }
    if (autoEnded && sameTrack(next, currentTrackRef.current)) {
      const audio = getActiveAudio()
      if (audio) {
        audio.currentTime = 0
        void audio.play()
      }
      return
    }
    void playTrack(next)
  }, [computeNextTrack, playTrack, pushToast])

  const seekTo = useCallback((seconds: number) => {
    const audio = getActiveAudio()
    if (!audio || !Number.isFinite(seconds)) return
    const clockDuration = getPlaybackSnapshot().duration
    const clamped = Math.max(0, Math.min(audio.duration || clockDuration || seconds, seconds))
    audio.currentTime = clamped
    setPlaybackTime(clamped, Number.isFinite(audio.duration) ? audio.duration : clockDuration, audio.buffered.length > 0 ? audio.buffered.end(audio.buffered.length - 1) : 0)
  }, [])

  const changeVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val))
    void patchSetting({ volume: clamped, muted: clamped === 0 })
  }, [patchSetting])

  const toggleMute = useCallback(() => {
    void patchSetting({ muted: !stateRef.current.setting.muted })
  }, [patchSetting])

  const changePlayMode = useCallback((nextMode: PlayMode) => {
    void patchSetting({ playMode: nextMode })
    pushToast(`已切换为：${playModeLabels[nextMode]}`, 'info', 1800)
  }, [patchSetting, pushToast])

  const cyclePlayMode = useCallback(() => {
    const modes: PlayMode[] = ['list', 'shuffle', 'order', 'single', 'stop']
    const cur = stateRef.current.setting.playMode ?? 'list'
    const next = modes[(modes.indexOf(cur) + 1) % modes.length]
    changePlayMode(next)
  }, [changePlayMode])

  // 全局系统媒体快捷键 & 键盘快捷键
  useEffect(() => {
    const offCmd = window.musicPlus.playback.onCommand((action) => {
      if (action === 'toggle') togglePlay()
      else if (action === 'next') playStep(1)
      else if (action === 'previous') playStep(-1)
    })
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing = Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
      if (event.key === 'Escape') {
        if (dialogModal) setDialogModal(null)
        else if (pickerTrack || pickerBatchTracks) { setPickerTrack(null); setPickerBatchTracks(null) }
        else if (importOpen) setImportOpen(false)
        else if (songInfoTrack) setSongInfoTrack(null)
        else if (commentsTrack) setCommentsTrack(null)
        else if (artistName) setArtistName(null)
        else if (showQueue) setShowQueue(false)
        else if (showImmersive) setShowImmersive(false)
        return
      }
      if (typing) return
      if (event.code === 'Space') {
        event.preventDefault()
        togglePlay()
      } else if (event.ctrlKey && event.key === 'ArrowRight') {
        event.preventDefault()
        playStep(1)
      } else if (event.ctrlKey && event.key === 'ArrowLeft') {
        event.preventDefault()
        playStep(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        seekTo((getActiveAudio()?.currentTime ?? 0) + 5)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        seekTo((getActiveAudio()?.currentTime ?? 0) - 5)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        changeVolume((stateRef.current.setting.volume ?? 0.85) + 0.05)
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        changeVolume((stateRef.current.setting.volume ?? 0.85) - 0.05)
      } else if (event.key.toLowerCase() === 'm') {
        toggleMute()
      } else if (event.key.toLowerCase() === 'l') {
        setShowImmersive((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      offCmd()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [artistName, changeVolume, commentsTrack, dialogModal, importOpen, pickerBatchTracks, pickerTrack, playStep, seekTo, setSongInfoTrack, showImmersive, showQueue, songInfoTrack, toggleMute, togglePlay])

  // 热搜 & 防抖联想
  useEffect(() => {
    let active = true
    void window.musicPlus.music.hotSearch(source).then((words) => {
      if (active) setHotSearches(words)
    }).catch(() => undefined)
    return () => { active = false }
  }, [source])

  useEffect(() => {
    const trimmed = query.trim()
    const requestId = ++suggestionSeqRef.current
    if (!trimmed) { setSuggestions([]); return }
    const timer = window.setTimeout(() => {
      void window.musicPlus.music.tipSearch(trimmed, source).then((result) => {
        if (requestId === suggestionSeqRef.current) setSuggestions(result)
      }).catch(() => {
        if (requestId === suggestionSeqRef.current) setSuggestions([])
      })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [query, source])

  // 加载「为我推荐」
  const loadRecommend = useCallback(async (src: OnlineMusicSource = source, refresh = false) => {
    setRecommendLoading(true)
    setRecommendError(undefined)
    try {
      const data = await window.musicPlus.music.recommendations(src, { refresh })
      setRecommend(data)
    } catch (error) {
      setRecommendError(cleanError(error))
    } finally {
      setRecommendLoading(false)
    }
  }, [source])

  useEffect(() => {
    if (route.page === 'recommend') void loadRecommend(source)
  }, [route.page, source, loadRecommend])

  // 加载「发现歌单」
  const loadDiscover = useCallback(async (src: OnlineMusicSource, sortId?: string, tagId?: string, pageNum = 1, append = false) => {
    setDiscoverLoading(true)
    setDiscoverError(undefined)
    try {
      const [res, tagsRes] = await Promise.all([
        window.musicPlus.music.playlists(src, sortId, pageNum, tagId),
        pageNum === 1 ? window.musicPlus.music.playlistTags(src).catch(() => ({ hotTag: [], tags: [] })) : Promise.resolve(null),
      ])
      setPlaylists((prev) => (append ? [...prev, ...res.list] : res.list))
      setSortList(res.sortList)
      setSelectedSort(sortId ?? res.sortList[0]?.id)
      setDiscoverPage(res.page)
      setDiscoverTotal(res.total)
      if (tagsRes) {
        setHotTags(tagsRes.hotTag)
        setTagGroups(tagsRes.tags)
      }
    } catch (error) {
      setDiscoverError(cleanError(error))
    } finally {
      setDiscoverLoading(false)
    }
  }, [])

  useEffect(() => {
    if (route.page === 'discover') {
      setSelectedTag(undefined)
      void loadDiscover(source, undefined, undefined, 1, false)
    }
  }, [route.page, source, loadDiscover])

  // 加载「排行榜」
  const loadCharts = useCallback(async (src: OnlineMusicSource) => {
    setChartsLoading(true)
    setChartsError(undefined)
    try {
      const list = await window.musicPlus.music.charts(src)
      setCharts(list)
      if (list.length) {
        setSelectedChart(list[0])
        const res = await window.musicPlus.music.chartTracks(src, list[0].bangid, 1)
        setChartTracks(res.list)
      } else {
        setSelectedChart(null)
        setChartTracks([])
      }
    } catch (error) {
      setChartsError(cleanError(error))
    } finally {
      setChartsLoading(false)
    }
  }, [])

  const selectChart = useCallback(async (chart: ChartInfo) => {
    setSelectedChart(chart)
    setChartsLoading(true)
    setChartsError(undefined)
    try {
      const res = await window.musicPlus.music.chartTracks(chart.source, chart.bangid, 1)
      setChartTracks(res.list)
    } catch (error) {
      setChartsError(cleanError(error))
    } finally {
      setChartsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (route.page === 'charts') void loadCharts(source)
  }, [route.page, source, loadCharts])

  // 搜索
  const runSearch = useCallback(async (kw: string, src: OnlineMusicSource = source, tab: 'songs' | 'playlists' = searchTab, pageNum = 1) => {
    const trimmed = kw.trim()
    if (!trimmed) return
    setQuery(trimmed)
    setSearchPage(pageNum)
    setSearchLoading(true)
    setSearchError(undefined)
    if (route.page !== 'search') navigate({ page: 'search' })
    const nextHistory = [trimmed, ...stateRef.current.searchHistory.filter((item) => item !== trimmed)].slice(0, 15)
    void persistSet('searchHistory', nextHistory)
    try {
      if (tab === 'songs') {
        const res = await window.musicPlus.music.search(trimmed, src, pageNum)
        setSearchTracks(res.list)
        setSearchTotal(res.total)
      } else {
        const res = await window.musicPlus.music.searchPlaylists(trimmed, src, pageNum)
        setSearchPlaylists(res.list)
        setSearchTotal(res.total)
      }
    } catch (error) {
      setSearchError(cleanError(error))
    } finally {
      setSearchLoading(false)
    }
  }, [navigate, persistSet, route.page, searchTab, source])

  // 加载「听歌报告」
  const loadReport = useCallback(async (period: ListeningReportPeriod = reportPeriod) => {
    setReportLoading(true)
    setReportError(undefined)
    try {
      const data = await window.musicPlus.library.getReport(period)
      setReport(data)
    } catch (error) {
      setReportError(cleanError(error))
    } finally {
      setReportLoading(false)
    }
  }, [reportPeriod])

  useEffect(() => {
    if (route.page === 'report') void loadReport(reportPeriod)
  }, [route.page, reportPeriod, loadReport])

  // 打开在线歌单详情
  const openOnlinePlaylist = useCallback(async (id: string, src: OnlineMusicSource) => {
    try {
      pushToast('正在读取歌单详情…', 'info', 1200)
      const data = await window.musicPlus.music.playlist(src, id, 1)
      setDetail({
        title: data.info.name || '精选歌单',
        cover: data.info.cover,
        description: data.info.desc,
        author: data.info.author,
        playCount: data.info.playCount,
        source: sourceName(src),
        tracks: data.list,
      })
    } catch (error) {
      pushToast(cleanError(error), 'error')
    }
  }, [pushToast])

  // 评论、歌手、百科、下载、歌单操作
  const loadComments = useCallback(async (track: Track, options: { source: 'wy' | 'tx'; type: 'hot' | 'new'; page: number }) => {
    setCommentsLoading(true)
    try {
      const res = await window.musicPlus.music.comments(track, options)
      setCommentsResult(res)
    } catch (error) {
      setCommentsResult({ list: [], total: 0, page: options.page, limit: 20, source: options.source, type: options.type })
      pushToast(cleanError(error), 'error')
    } finally {
      setCommentsLoading(false)
    }
  }, [pushToast])

  const openComments = useCallback((track: Track) => {
    setCommentsTrack(track)
    setCommentsResult(null)
  }, [])

  const openArtist = useCallback(async (name: string) => {
    const clean = name.split(/[、&/,，]/)[0]?.trim() || name.trim()
    if (!clean) return
    setArtistName(clean)
    setArtistResult(null)
    setArtistLoading(true)
    try {
      const res = await window.musicPlus.music.artist(clean, source)
      setArtistResult(res)
    } catch (error) {
      pushToast(cleanError(error), 'error')
    } finally {
      setArtistLoading(false)
    }
  }, [pushToast, source])


  const startDownload = useCallback(async (track: Track) => {
    if (track.source === 'local') {
      pushToast('该歌曲已在本地曲库中', 'info')
      return
    }
    try {
      await window.musicPlus.downloads.start(track, stateRef.current.setting.playQuality)
      pushToast(`已加入下载队列：《${track.name}》`, 'success')
    } catch (error) {
      pushToast(cleanError(error), 'error')
    }
  }, [pushToast])

  const createPlaylist = useCallback(async (name: string, initialTracks: Track[] = [], cover?: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const id = `list_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    const nextUserList = [...stateRef.current.userList, { id, name: trimmed }]
    const nextLists = { ...stateRef.current.lists, [id]: initialTracks }
    const nextCovers = cover ? { ...stateRef.current.playlistCovers, [id]: cover } : stateRef.current.playlistCovers
    await persistPatch({ userList: nextUserList, lists: nextLists, playlistCovers: nextCovers })
    pushToast(`已创建歌单「${trimmed}」`, 'success')
    return id
  }, [persistPatch, pushToast])

  const addTracksToPlaylist = useCallback(async (playlistId: string, tracksToAdd: Track[]) => {
    const existing = stateRef.current.lists[playlistId] ?? []
    const existingKeys = new Set(existing.map((item) => `${item.source}:${item.id}`))
    const fresh = tracksToAdd.filter((track) => !existingKeys.has(`${track.source}:${track.id}`))
    if (!fresh.length) {
      pushToast('歌曲已在该歌单中', 'info')
      return
    }
    await persistSet('lists', { ...stateRef.current.lists, [playlistId]: [...fresh, ...existing] })
    const targetName = playlistId === 'love' ? '我喜欢的音乐' : (stateRef.current.userList.find((u) => u.id === playlistId)?.name ?? '歌单')
    pushToast(`已添加 ${fresh.length} 首歌曲到「${targetName}」`, 'success')
  }, [persistSet, pushToast])

  // 侧边栏数据
  const sidebarPlaylists = useMemo(
    () => state.userList.map((item) => ({
      id: item.id,
      name: item.name,
      cover: state.playlistCovers[item.id] || state.lists[item.id]?.[0]?.img,
      count: state.lists[item.id]?.length ?? 0,
    })),
    [state.lists, state.playlistCovers, state.userList],
  )

  const selectedApi = useMemo(
    () => apis.find((api) => api.id === state.selectedApiId) ?? apis.find((api) => api.enabled !== false) ?? null,
    [apis, state.selectedApiId],
  )

  // 当前播放列表页上下文
  const activePlaylistId = route.page === 'love' ? (route.playlistId || 'love') : null
  const activePlaylistMeta = activePlaylistId === 'love'
    ? { id: 'love', name: '我喜欢的音乐', cover: state.playlistCovers.love || state.lists.love?.[0]?.img, description: '你点亮红心收藏的所有单曲' }
    : activePlaylistId
      ? {
          id: activePlaylistId,
          name: state.userList.find((item) => item.id === activePlaylistId)?.name ?? '我的歌单',
          cover: state.playlistCovers[activePlaylistId] || state.lists[activePlaylistId]?.[0]?.img,
          description: `共 ${(state.lists[activePlaylistId] ?? []).length} 首歌曲`,
        }
      : null

  const currentAccountName = state.accountSession?.user?.displayName || state.accountSession?.user?.username
  const sidebarActivePage: SidebarPage = route.page === 'search' ? 'recommend' : (route.playlistId && route.playlistId !== 'love' ? 'discover' : route.page)
  const sleepTimerLabel = sleepAfterCurrent ? '播完当前歌曲' : sleepRemainingSec ? `${Math.ceil(sleepRemainingSec / 60)} 分钟` : '未开启'

  // 渲染双 <audio> 槽位的通用事件处理
  const makeAudioHandlers = (slot: 0 | 1) => ({
    onTimeUpdate: (event: React.SyntheticEvent<HTMLAudioElement>) => {
      if (!playbackGuardRef.current.canAcceptSlotEvent(slot)) return
      const audio = event.currentTarget
      setPlaybackTime(
        audio.currentTime,
        Number.isFinite(audio.duration) ? audio.duration : getPlaybackSnapshot().duration,
        audio.buffered.length > 0 ? audio.buffered.end(audio.buffered.length - 1) : 0,
      )
      if (playStartInfoRef.current) playStartInfoRef.current.listenedSec = audio.currentTime
    },
    onLoadedMetadata: (event: React.SyntheticEvent<HTMLAudioElement>) => {
      if (!playbackGuardRef.current.canAcceptSlotEvent(slot)) return
      const audio = event.currentTarget
      setPlaybackTime(audio.currentTime, Number.isFinite(audio.duration) ? audio.duration : 0, audio.buffered.length > 0 ? audio.buffered.end(audio.buffered.length - 1) : 0)
    },
    onDurationChange: (event: React.SyntheticEvent<HTMLAudioElement>) => {
      if (!playbackGuardRef.current.canAcceptSlotEvent(slot)) return
      const audio = event.currentTarget
      setPlaybackTime(audio.currentTime, Number.isFinite(audio.duration) ? audio.duration : 0, audio.buffered.length > 0 ? audio.buffered.end(audio.buffered.length - 1) : 0)
    },
    onEnded: () => {
      if (!playbackGuardRef.current.canAcceptSlotEvent(slot)) return
      const track = currentTrackRef.current
      const info = playStartInfoRef.current
      const audio = audioSlotsRef.current[slot]
      const total = audio?.duration || parseDuration(track?.interval)
      const elapsed = info?.listenedSec || total
      if (track && total > 0 && elapsed / total >= 0.8) void window.musicPlus.library.recordRecommendationFeedback({ type: 'complete', track, elapsedSeconds: elapsed, durationSeconds: total })
      flushListeningEvent()
      playStep(1, true)
    },
    onError: () => {
      if (!playbackGuardRef.current.canAcceptSlotEvent(slot) || !currentTrackRef.current) return
      setIsPlaying(false)
      pushToast('音频流播放中断，可尝试重新播放或切换音源', 'error')
    },
  })

  return (
    <div className={`app-frame ${showImmersive ? 'immersive-active' : ''}`}>
      {/* 双 <audio> 槽位（带 crossOrigin="anonymous" 支持 Web Audio 真实 FFT 频谱与 12ms 秒切） */}
      <audio ref={(el) => { audioSlotsRef.current[0] = el }} crossOrigin="anonymous" preload="auto" {...makeAudioHandlers(0)} />
      <audio ref={(el) => { audioSlotsRef.current[1] = el }} crossOrigin="anonymous" preload="auto" {...makeAudioHandlers(1)} />

      <Sidebar
        page={sidebarActivePage}
        onNavigate={(target) => {
          if (target === 'recent') navigate({ page: 'library', libraryTab: 'recent' })
          else if (target === 'library') navigate({ page: 'library', libraryTab: 'local' })
          else if (target === 'love') navigate({ page: 'love', playlistId: 'love' })
          else navigate({ page: target })
        }}
        playlists={sidebarPlaylists}
        selectedPlaylistId={activePlaylistId && activePlaylistId !== 'love' ? activePlaylistId : undefined}
        onSelectPlaylist={(id) => navigate({ page: 'love', playlistId: id })}
        onCreatePlaylist={() => { setModalInput(''); setDialogModal({ type: 'createPlaylist' }) }}
        onImportPlaylist={() => { setImportResult(null); setImportOpen(true) }}
        proxyImage={proxyImage}
        currentTrack={currentTrack}
      />

      <div className="app-main">
        <TopBar
          query={query}
          onQueryChange={setQuery}
          onSearch={(val) => void runSearch(val, source, searchTab, 1)}
          searchHistory={state.searchHistory}
          onClearHistory={() => { void persistSet('searchHistory', []); pushToast('已清空搜索历史', 'info') }}
          hotSearches={hotSearches}
          suggestions={suggestions}
           cachedSearchTerms={cachedSearchTerms}
          source={source}
          onSourceChange={(src) => {
            setSource(src)
            if (route.page === 'search' && query.trim()) void runSearch(query, src, searchTab, 1)
          }}
          apiStatus={selectedApi}
          onBack={goBack}
          onForward={goForward}
          canBack={Boolean(detail) || navHistory.index > 0}
          canForward={!detail && navHistory.index < navHistory.stack.length - 1}
          theme={state.theme}
          onThemeChange={(theme) => { void persistSet('theme', theme); pushToast(`已切换主题`, 'info', 1600) }}
          accountLabel={currentAccountName || '登录 / 同步'}
          onAccountClick={() => navigate({ page: 'account' })}
          onSettingsClick={() => navigate({ page: 'settings' })}
          onSourceStatusClick={() => navigate({ page: 'apis' })}
          onMinimize={() => void window.musicPlus.window.minimize()}
          onToggleMaximize={() => void window.musicPlus.window.toggleMaximize().then(setMaximized)}
          onClose={() => void window.musicPlus.window.close()}
          maximized={maximized}
        />

        <main className="app-content">
          {detail ? (
            <DetailView
              title={detail.title}
              cover={detail.cover}
              description={detail.description}
              author={detail.author}
              playCount={detail.playCount}
              source={detail.source}
              tracks={detail.tracks}
              playing={currentTrack}
              isPlaying={isPlaying}
              isFavorite={isTrackFavorite}
              onBack={() => setDetail(null)}
              onPlayAll={() => detail.tracks.length && void playTrack(detail.tracks[0], detail.tracks)}
              onPlay={(track) => void playTrack(track, detail.tracks)}
              onPrefetch={prefetchTrack}
              onFavorite={(track) => void toggleFavorite(track)}
              onFavoritePlaylist={() => void createPlaylist(detail.title, detail.tracks, detail.cover)}
              onDownload={(track) => void startDownload(track)}
              onComments={openComments}
              onArtistClick={(singer) => void openArtist(singer)}
              onMore={(track) => setSongInfoTrack(track)}
              onAdd={(listId, track) => void addTracksToPlaylist(listId, [track])}
              lists={state.userList.map((item) => ({ id: item.id, name: item.name }))}
              onProxyImage={proxyImage}
            />
          ) : route.page === 'recommend' ? (
            <RecommendPage
              source={source}
              result={recommend}
              loading={recommendLoading}
              error={recommendError}
              playing={currentTrack}
              isPlaying={isPlaying}
              favoriteTracks={state.lists.love ?? []}
              isFavorite={isTrackFavorite}
              onSourceChange={setSource}
               onRefresh={(refresh) => void loadRecommend(source, refresh)}
              onPlay={(track, list) => void playTrack(track, list ?? recommend?.songs)}
               onStartFM={() => void startPrivateFM()}
               fmMode={fmMode}
              onPlayLove={() => {
                const love = state.lists.love ?? []
                if (love.length) void playTrack(love[0], love)
                else navigate({ page: 'love', playlistId: 'love' })
              }}
              onOpenPlaylist={(id, src) => void openOnlinePlaylist(id, src)}
               onPrefetchDetail={(id, src) => prefetchDetail(src, 'playlist', id)}
              onOpenReport={() => navigate({ page: 'report' })}
              onPrefetch={prefetchTrack}
              onFavorite={(track) => void toggleFavorite(track)}
              onDownload={(track) => void startDownload(track)}
              onComments={openComments}
              onArtistClick={(singer) => void openArtist(singer)}
              onMore={(track) => setSongInfoTrack(track)}
               onDislike={handleDislike}
              proxyImage={proxyImage}
            />
          ) : route.page === 'discover' ? (
            <DiscoverPage
              source={source}
              list={playlists}
              sortList={sortList}
              selectedSort={selectedSort}
              selectedTag={selectedTag}
              hotTags={hotTags}
              tags={tagGroups}
              loading={discoverLoading}
              error={discoverError}
              hasMore={playlists.length < discoverTotal}
              onSourceChange={setSource}
              onSortChange={(sortId) => {
                setSelectedSort(sortId)
                void loadDiscover(source, sortId, selectedTag, 1, false)
              }}
              onTagChange={(tagId) => {
                setSelectedTag(tagId || undefined)
                void loadDiscover(source, selectedSort, tagId || undefined, 1, false)
              }}
              onOpen={(pl) => void openOnlinePlaylist(pl.id, pl.source)}
               onPrefetchDetail={(pl) => prefetchDetail(pl.source, 'playlist', pl.id)}
              onRetry={() => void loadDiscover(source, selectedSort, selectedTag, 1, false)}
              onLoadMore={() => void loadDiscover(source, selectedSort, selectedTag, discoverPage + 1, true)}
              proxyImage={proxyImage}
            />
          ) : route.page === 'charts' ? (
            <ChartsPage
              source={source}
              charts={charts}
              selectedChart={selectedChart}
              tracks={chartTracks}
              loading={chartsLoading}
              error={chartsError}
              playing={currentTrack}
              isPlaying={isPlaying}
              isFavorite={isTrackFavorite}
              onSourceChange={setSource}
              onSelectChart={(chart) => void selectChart(chart)}
               onPrefetchDetail={(chart) => prefetchDetail(chart.source, 'chart', chart.bangid)}
              onRefresh={() => void loadCharts(source)}
              onPlayAll={() => chartTracks.length && void playTrack(chartTracks[0], chartTracks)}
              onPlay={(track) => void playTrack(track, chartTracks)}
              onPrefetch={prefetchTrack}
              onFavorite={(track) => void toggleFavorite(track)}
              onDownload={(track) => void startDownload(track)}
              onComments={openComments}
              onArtistClick={(singer) => void openArtist(singer)}
              onMore={(track) => setSongInfoTrack(track)}
              proxyImage={proxyImage}
            />
          ) : route.page === 'search' ? (
            <SearchPage
              keyword={query}
              source={source}
              tab={searchTab}
              tracks={searchTracks}
              playlists={searchPlaylists}
              total={searchTotal}
              page={searchPage}
              limit={30}
              loading={searchLoading}
              error={searchError}
              playing={currentTrack}
              isPlaying={isPlaying}
              onKeywordChange={setQuery}
              onSearch={() => void runSearch(query, source, searchTab, 1)}
              onSourceChange={(src) => {
                setSource(src)
                void runSearch(query, src, searchTab, 1)
              }}
              onTabChange={(tab) => {
                setSearchTab(tab)
                void runSearch(query, source, tab, 1)
              }}
              onPageChange={(pageNum) => void runSearch(query, source, searchTab, pageNum)}
              onPlay={(track) => void playTrack(track, searchTracks)}
              onOpenPlaylist={(pl) => void openOnlinePlaylist(pl.id, pl.source)}
              proxyImage={proxyImage}
              isFavorite={isTrackFavorite}
              onPrefetch={prefetchTrack}
              onFavorite={(track) => void toggleFavorite(track)}
              onDownload={(track) => void startDownload(track)}
              onComments={openComments}
              onArtistClick={(singer) => void openArtist(singer)}
              onMore={(track) => setSongInfoTrack(track)}
            />
          ) : route.page === 'report' ? (
            <ReportPage
              period={reportPeriod}
              report={report}
              loading={reportLoading}
              error={reportError}
              statsEnabled={state.setting.listeningStatsEnabled !== false}
              onPeriodChange={setReportPeriod}
              onRefresh={() => void loadReport(reportPeriod)}
              onClear={() => {
                void window.musicPlus.library.clearHistory().then(() => {
                  pushToast('已清空本地听歌统计记录', 'success')
                  void loadReport(reportPeriod)
                })
              }}
              onStatsEnabledChange={(enabled) => void patchSetting({ listeningStatsEnabled: enabled })}
            />
          ) : route.page === 'love' && activePlaylistMeta ? (
            <PlaylistPage
              playlistId={activePlaylistMeta.id}
              title={activePlaylistMeta.name}
              cover={activePlaylistMeta.cover}
              description={activePlaylistMeta.description}
              tracks={state.lists[activePlaylistMeta.id] ?? []}
              selectedIds={selectedTrackIds}
              playing={currentTrack}
              isPlaying={isPlaying}
              filter={playlistFilter}
              sort={playlistSort}
              onFilterChange={setPlaylistFilter}
              onSortChange={setPlaylistSort}
              onPlayAll={() => {
                const list = state.lists[activePlaylistMeta.id] ?? []
                if (list.length) void playTrack(list[0], list)
              }}
              onPlay={(track) => void playTrack(track, state.lists[activePlaylistMeta.id] ?? [])}
              onSelect={(track, checked) => {
                setSelectedTrackIds((prev) => (checked ? [...new Set([...prev, track.id])] : prev.filter((id) => id !== track.id)))
              }}
              onBatchPlay={() => {
                const picked = (state.lists[activePlaylistMeta.id] ?? []).filter((t) => selectedTrackIds.includes(t.id))
                if (picked.length) void playTrack(picked[0], picked)
              }}
              onBatchAdd={() => {
                const picked = (state.lists[activePlaylistMeta.id] ?? []).filter((t) => selectedTrackIds.includes(t.id))
                if (picked.length) setPickerBatchTracks(picked)
              }}
              onBatchRemove={() => {
                const list = state.lists[activePlaylistMeta.id] ?? []
                const nextList = list.filter((t) => !selectedTrackIds.includes(t.id))
                void persistSet('lists', { ...state.lists, [activePlaylistMeta.id]: nextList }).then(() => {
                  setSelectedTrackIds([])
                  pushToast(`已批量移除 ${list.length - nextList.length} 首歌曲`, 'success')
                })
              }}
              onRemove={(track) => {
                const list = state.lists[activePlaylistMeta.id] ?? []
                void persistSet('lists', { ...state.lists, [activePlaylistMeta.id]: list.filter((t) => !sameTrack(t, track)) }).then(() => {
                  pushToast(`已从歌单移除《${track.name}》`, 'info')
                })
              }}
              onFavorite={(track) => void toggleFavorite(track)}
              isFavorite={isTrackFavorite}
              onPrefetch={prefetchTrack}
              onDownload={(track) => void startDownload(track)}
              onComments={openComments}
              onArtistClick={(singer) => void openArtist(singer)}
              onSongInfo={(track) => setSongInfoTrack(track)}
              onImport={() => { setImportResult(null); setImportOpen(true) }}
              onBackupExport={() => void window.musicPlus.dialog.exportBackup().then((res) => { if (res.ok) pushToast('备份导出成功', 'success') })}
              onBackupImport={() => void window.musicPlus.dialog.importBackup().then(async (res) => {
                if (res.ok) {
                  setState(mergeState(await window.musicPlus.state.get()))
                  pushToast(`已导入 ${res.importedPlaylists} 个歌单、${res.importedTracks} 首歌曲`, 'success')
                }
              })}
              onRename={activePlaylistMeta.id !== 'love' ? () => {
                setModalInput(activePlaylistMeta.name)
                setDialogModal({ type: 'renamePlaylist', id: activePlaylistMeta.id, value: activePlaylistMeta.name })
              } : undefined}
              onDelete={activePlaylistMeta.id !== 'love' ? () => {
                setDialogModal({ type: 'deletePlaylist', id: activePlaylistMeta.id, name: activePlaylistMeta.name })
              } : undefined}
              onUploadCover={() => void window.musicPlus.dialog.openImage().then((res) => {
                if (!res) return
                void persistSet('playlistCovers', { ...state.playlistCovers, [activePlaylistMeta.id]: res.dataUrl })
                pushToast('已更新歌单封面', 'success')
              }).catch((err) => pushToast(cleanError(err), 'error'))}
              onRestoreCover={() => {
                const nextCovers = { ...state.playlistCovers }
                delete nextCovers[activePlaylistMeta.id]
                void persistSet('playlistCovers', nextCovers)
                pushToast('已恢复默认首曲封面', 'info')
              }}
              proxyImage={proxyImage}
            />
          ) : route.page === 'library' || route.page === 'recent' ? (
            <LibraryPage
              tab={route.page === 'recent' ? 'recent' : (route.libraryTab ?? 'local')}
              recentTracks={state.recentTracks}
              localTracks={state.localTracks}
              downloads={state.downloads ?? []}
              playing={currentTrack}
              isPlaying={isPlaying}
              onTabChange={(tab) => navigate({ page: 'library', libraryTab: tab })}
              onClearRecent={() => setDialogModal({ type: 'clearRecent' })}
              onImportLocal={() => void window.musicPlus.local.importFiles().then((tracks) => {
                setState((prev) => ({ ...prev, localTracks: tracks }))
                pushToast(`本地曲库共 ${tracks.length} 首`, 'success')
              }).catch((err) => pushToast(cleanError(err), 'error'))}
              onRemoveLocal={(track) => void window.musicPlus.local.removeTrack(track.id).then((tracks) => {
                setState((prev) => ({ ...prev, localTracks: tracks }))
                pushToast(`已移除本地曲目《${track.name}》`, 'info')
              })}
              onPlay={(track) => {
                const activeTab = route.page === 'recent' ? 'recent' : (route.libraryTab ?? 'local')
                const list = activeTab === 'recent' ? state.recentTracks : state.localTracks
                void playTrack(track, list.length ? list : [track])
              }}
              onSelectDownloadDir={() => void window.musicPlus.downloads.selectDir().then((dir) => {
                if (dir) {
                  setState((prev) => ({ ...prev, setting: { ...prev.setting, downloadDir: dir } }))
                  pushToast(`下载目录已更新：${dir}`, 'success')
                }
              })}
              onCancelDownload={(record) => void window.musicPlus.downloads.cancel(record.id).then((list) => {
                setState((prev) => ({ ...prev, downloads: list }))
                pushToast('已取消下载任务', 'info')
              })}
              onRemoveDownload={(record, deleteFile) => void window.musicPlus.downloads.remove(record.id, deleteFile).then((list) => {
                setState((prev) => ({ ...prev, downloads: list }))
                pushToast('已删除下载记录', 'info')
              })}
              onOpenDownload={(record) => {
                if (record.status === 'completed' && record.filePath) {
                  void playTrack({ ...record.track, source: 'local', filePath: record.filePath })
                } else {
                  void playTrack(record.track)
                }
              }}
              onShowDownload={(record) => void window.musicPlus.downloads.showInFolder(record.filePath)}
              proxyImage={proxyImage}
              isFavorite={isTrackFavorite}
              onPrefetch={prefetchTrack}
              onFavorite={(track) => void toggleFavorite(track)}
              onDownload={(track) => void startDownload(track)}
              onComments={openComments}
              onArtistClick={(singer) => void openArtist(singer)}
              onMore={(track) => setSongInfoTrack(track)}
            />
          ) : route.page === 'apis' ? (
            <ApisPage
              apis={apis}
              selectedApiId={state.selectedApiId}
              testingApiId={testingApiId}
              onImportFile={() => void window.musicPlus.dialog.openScript().then(async (script) => {
                if (!script) return
                const record = await window.musicPlus.apis.import(script)
                await refreshApis()
                pushToast(`已导入音源「${record.name}」`, 'success')
              }).catch((err) => pushToast(cleanError(err), 'error'))}
              onPasteCode={() => { setModalInput(''); setDialogModal({ type: 'pasteApi' }) }}
              onSelect={(api) => void window.musicPlus.apis.select(api.id).then((list) => {
                setApis(list)
                setState((prev) => ({ ...prev, selectedApiId: api.id }))
                pushToast(`已切换主音源为「${api.name}」`, 'success')
              }).catch((err) => pushToast(cleanError(err), 'error'))}
              onToggle={(api, enabled) => void window.musicPlus.apis.toggle(api.id, enabled).then((list) => {
                setApis(list)
                pushToast(`${api.name} 已${enabled ? '启用' : '停用'}`, 'info')
              }).catch((err) => pushToast(cleanError(err), 'error'))}
              onTest={(api) => {
                setTestingApiId(api.id)
                void window.musicPlus.apis.test(api.id).then((res) => {
                  pushToast(`${api.name}：${res.message}`, res.ok ? 'success' : 'error', 3500)
                }).catch((err) => pushToast(cleanError(err), 'error')).finally(() => setTestingApiId(null))
              }}
              onRemove={(api) => setDialogModal({ type: 'deleteApi', id: api.id, name: api.name })}
            />
          ) : route.page === 'account' ? (
            <AccountPage
              serverUrl={state.setting.serverUrl}
              username={username}
              password={password}
              displayName={displayName}
              loggedIn={Boolean(state.accountSession?.accessToken)}
              accountName={currentAccountName}
              syncEnabled={state.accountSyncState.enabled}
              strategy={state.accountSyncState.strategy}
              domains={state.accountSyncState.domains}
              syncStatus={state.accountSyncState.status === 'syncing' ? '同步中' : state.accountSyncState.status === 'success' ? '已同步' : state.accountSyncState.status === 'error' ? '同步异常' : '就绪'}
              lastSyncAt={state.accountSyncState.lastSyncAt}
              onServerUrlChange={(url) => void patchSetting({ serverUrl: url })}
              onUsernameChange={setUsername}
              onPasswordChange={setPassword}
              onDisplayNameChange={setDisplayName}
              onLogin={() => void window.musicPlus.account.request('/api/auth/login', 'POST', { username, password }).then(async (session) => {
                await persistSet('accountSession', session)
                setPassword('')
                pushToast('登录成功', 'success')
              }).catch((err) => pushToast(cleanError(err), 'error'))}
              onRegister={() => void window.musicPlus.account.request('/api/auth/register', 'POST', { username, password, displayName: displayName || username }).then(async (session) => {
                await persistSet('accountSession', session)
                setPassword('')
                pushToast('注册并登录成功', 'success')
              }).catch((err) => pushToast(cleanError(err), 'error'))}
              onLogout={() => void persistSet('accountSession', null).then(() => pushToast('已退出登录', 'info'))}
              onSync={() => void window.musicPlus.account.sync(state.accountSyncState.domains, state.accountSyncState.strategy).then(async () => {
                setState(mergeState(await window.musicPlus.state.get()))
                pushToast('跨端双向云同步已完成', 'success')
              }).catch((err) => pushToast(cleanError(err), 'error'))}
              onSyncEnabledChange={(enabled) => void persistSet('accountSyncState', { ...state.accountSyncState, enabled })}
              onStrategyChange={(strategy: SyncConflictStrategy) => void persistSet('accountSyncState', { ...state.accountSyncState, strategy })}
              onDomainsChange={(domains: SyncDomain[]) => void persistSet('accountSyncState', { ...state.accountSyncState, domains })}
            />
          ) : (
            <SettingsPage
              theme={state.theme}
              fontSize={state.fontSize}
              setting={state.setting}
              shortcuts={shortcuts}
              version={version}
              onThemeChange={(theme) => { void persistSet('theme', theme); pushToast('已更新界面主题', 'success', 1600) }}
              onFontSizeChange={(size) => void persistSet('fontSize', size)}
              onQualityChange={(playQuality) => { void patchSetting({ playQuality }); pushToast(`默认音质已设为 ${playQuality.toUpperCase()}`, 'success') }}
              onPatchSetting={(values) => void patchSetting(values)}
              onSelectDownloadDir={() => void window.musicPlus.downloads.selectDir().then((dir) => {
                if (dir) {
                  setState((prev) => ({ ...prev, setting: { ...prev.setting, downloadDir: dir } }))
                  pushToast(`下载目录已设为 ${dir}`, 'success')
                }
              })}
              onExportBackup={() => void window.musicPlus.dialog.exportBackup().then((res) => { if (res.ok) pushToast('已导出数据备份', 'success') })}
              onImportBackup={() => void window.musicPlus.dialog.importBackup().then(async (res) => {
                if (res.ok) {
                  setState(mergeState(await window.musicPlus.state.get()))
                  pushToast(`已恢复 ${res.importedPlaylists} 个歌单`, 'success')
                }
              })}
            />
          )}
        </main>
      </div>

      {/* 底部全宽固定播放控制栏 */}
      <PlayerBar
        track={currentTrack}
        playing={isPlaying}
        volume={volume}
        muted={muted}
        playMode={playMode}
        quality={state.setting.playQuality}
        queueCount={queue.length}
        liked={isTrackFavorite(currentTrack)}
        lyricActive={showImmersive}
        playbackRate={playbackRate}
        sleepRemaining={sleepRemainingSec ?? undefined}
        sleepAfterCurrent={sleepAfterCurrent}
        proxyImage={proxyImage}
        onToggle={togglePlay}
        onNext={() => playStep(1)}
        onPrevious={() => playStep(-1)}
        onSeek={seekTo}
        onVolumeChange={changeVolume}
        onMuteToggle={toggleMute}
        onModeChange={changePlayMode}
        onQualityClick={() => setDialogModal({ type: 'quickQuality' })}
        onSleepClick={() => setDialogModal({ type: 'quickSleep' })}
        onQueueClick={() => setShowQueue((prev) => !prev)}
        onLyricsClick={() => setShowImmersive((prev) => !prev)}
        onLike={() => currentTrack && void toggleFavorite(currentTrack)}
        onComments={() => currentTrack && openComments(currentTrack)}
        onAddToPlaylist={() => currentTrack && setPickerTrack(currentTrack)}
        onTrackClick={() => setShowImmersive(true)}
        onArtistClick={() => currentTrack?.singer && void openArtist(currentTrack.singer)}
      />

      {/* 沉浸式 3D 星空 + 黑胶唱片 + 空间歌词播放器 */}
      <ImmersivePlayer
        open={showImmersive}
        track={currentTrack}
        lyric={lyric}
        customLyric={currentTrack ? state.customLyrics?.[currentTrack.id] : undefined}
        playing={isPlaying}
        favorite={isTrackFavorite(currentTrack)}
        playMode={playMode}
        quality={state.setting.playQuality}
        volume={volume}
        muted={muted}
        playbackRate={playbackRate}
        sleepTimerLabel={sleepTimerLabel}
        sleepTimerRemainingSec={sleepRemainingSec}
        sleepAfterCurrent={sleepAfterCurrent}
        immersive={state.immersive ?? DEFAULT_IMMERSIVE}
        analyzer={desktopAudioAnalyzer}
        trackSummary={trackSummary}
        onClose={() => setShowImmersive(false)}
        onTogglePlay={togglePlay}
        onPrev={() => playStep(-1)}
        onNext={() => playStep(1)}
        onSeek={seekTo}
        onToggleFavorite={() => currentTrack && void toggleFavorite(currentTrack)}
        onCyclePlayMode={cyclePlayMode}
        onChangeVolume={changeVolume}
        onToggleMute={toggleMute}
        onChangePlaybackRate={(rate) => { void patchSetting({ playbackRate: rate }); pushToast(`播放倍速：${rate}x`, 'info', 1600) }}
        onChangeQuality={(playQuality) => {
          void patchSetting({ playQuality })
          pushToast(`已切换音质至 ${playQuality.toUpperCase()}`, 'success')
          if (currentTrack) void playTrack(currentTrack, undefined, true)
        }}
        onSetSleepTimer={setSleepTimer}
        onUpdateImmersive={updateImmersive}
        onSaveCustomLyric={(trackId, lrc) => {
          const next = { ...(stateRef.current.customLyrics ?? {}) }
          if (lrc === null) delete next[trackId]
          else next[trackId] = lrc
          void persistSet('customLyrics', next)
          pushToast(lrc === null ? '已恢复在线原歌词' : '自定义歌词已保存', 'success')
        }}
        onOpenComments={() => currentTrack && openComments(currentTrack)}
        onOpenArtist={(singer) => { setShowImmersive(false); void openArtist(singer) }}
        onOpenSongInfo={() => currentTrack && setSongInfoTrack(currentTrack)}
        onOpenQueue={() => setShowQueue(true)}
        onAddToPlaylist={() => currentTrack && setPickerTrack(currentTrack)}
        onDownload={() => currentTrack && void startDownload(currentTrack)}
        onSwitchSource={() => {
          if (!currentTrack) return
          pushToast('正在重新匹配并换源播放…', 'info')
          void playTrack(currentTrack, undefined, true)
        }}
        onShare={() => {
          if (!currentTrack) return
          const text = `${currentTrack.name} - ${currentTrack.singer}（来自 MUSIC++）`
          void navigator.clipboard?.writeText(text).then(() => pushToast('已复制歌曲分享文案', 'success')).catch(() => pushToast(text, 'info'))
        }}
        onPickWallpaper={() => void window.musicPlus.dialog.openImage().then((res) => {
          if (res) {
            updateImmersive({ customWallpaper: res.dataUrl })
            pushToast('已应用自定义播放器壁纸', 'success')
          }
        }).catch((err) => pushToast(cleanError(err), 'error'))}
        proxyImage={proxyImage}
      />

      {/* 各类辅助抽屉与弹窗 */}
      <QueueDrawer
        open={showQueue}
        tracks={queue}
        currentTrack={currentTrack}
        playing={isPlaying}
        onClose={() => setShowQueue(false)}
        onPlay={(track) => void playTrack(track)}
        onClear={() => setDialogModal({ type: 'clearQueue' })}
        onRemove={(track) => setQueue((prev) => prev.filter((item) => !sameTrack(item, track)))}
        onPrefetch={prefetchTrack}
        proxyImage={proxyImage}
      />

      <CommentsDrawer
        open={Boolean(commentsTrack)}
        track={commentsTrack}
        result={commentsResult}
        loading={commentsLoading}
        onClose={() => setCommentsTrack(null)}
        onLoad={(opts) => commentsTrack && void loadComments(commentsTrack, opts)}
        onOpenExternal={(url) => void window.musicPlus.app.openExternal(url)}
      />

      <ArtistDrawer
        open={Boolean(artistName)}
        artist={artistName ?? undefined}
        result={artistResult}
        loading={artistLoading}
        currentTrack={currentTrack}
        playing={isPlaying}
        onClose={() => setArtistName(null)}
        onPlay={(track) => void playTrack(track, artistResult?.tracks)}
        onOpenAlbum={(tracks) => tracks.length && void playTrack(tracks[0], tracks)}
        proxyImage={proxyImage}
      />

      <SongInfoModal
        open={Boolean(songInfoTrack)}
        track={songInfoTrack}
        info={songInfoRequest?.info}
        loading={songInfoRequest?.loading}
        onClose={() => setSongInfoTrack(null)}
        onOpenExternal={(url) => void window.musicPlus.app.openExternal(url)}
      />

      <PlaylistImportModal
        open={importOpen}
        source={source}
        loading={importLoading}
        result={importResult}
        onClose={() => setImportOpen(false)}
        onImport={(input, src) => {
          setImportLoading(true)
          void window.musicPlus.music.importPlaylist(input, src).then((res) => {
            setImportResult(res)
            pushToast(`成功读取歌单「${res.info.name}」（${res.list.length} 首）`, 'success')
          }).catch((err) => pushToast(cleanError(err), 'error')).finally(() => setImportLoading(false))
        }}
        onConfirm={(res) => {
          void createPlaylist(res.info.name || '导入的歌单', res.list, res.info.cover).then(() => {
            setImportOpen(false)
            setImportResult(null)
          })
        }}
      />

      <PlaylistPickerModal
        open={Boolean(pickerTrack || pickerBatchTracks)}
        track={pickerTrack}
        playlists={[
          { id: 'love', name: '我喜欢的音乐', count: state.lists.love?.length ?? 0 },
          ...sidebarPlaylists.map((p) => ({ id: p.id, name: p.name, count: p.count })),
        ]}
        onClose={() => { setPickerTrack(null); setPickerBatchTracks(null) }}
        onPick={(playlistId, pickedTrack) => {
          const list = pickerBatchTracks ?? (pickedTrack ? [pickedTrack] : [])
          if (list.length) void addTracksToPlaylist(playlistId, list)
          setPickerTrack(null)
          setPickerBatchTracks(null)
        }}
        onCreate={(name) => {
          const list = pickerBatchTracks ?? (pickerTrack ? [pickerTrack] : [])
          void createPlaylist(name, list).then(() => {
            setPickerTrack(null)
            setPickerBatchTracks(null)
          })
        }}
      />

      {/* 轻量操作确认 / 输入弹窗 */}
      {dialogModal?.type === 'createPlaylist' && (
        <Modal
          open
          title="新建歌单"
          onClose={() => setDialogModal(null)}
          actions={
            <>
              <button className="btn" onClick={() => setDialogModal(null)}>取消</button>
              <button
                className="btn primary"
                disabled={!modalInput.trim()}
                onClick={() => { void createPlaylist(modalInput); setDialogModal(null) }}
              >
                创建
              </button>
            </>
          }
        >
          <input className="input" style={{ width: '100%' }} autoFocus value={modalInput} placeholder="输入歌单名称" onChange={(e) => setModalInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && modalInput.trim()) { void createPlaylist(modalInput); setDialogModal(null) } }} />
        </Modal>
      )}

      {dialogModal?.type === 'renamePlaylist' && (
        <Modal
          open
          title="重命名歌单"
          onClose={() => setDialogModal(null)}
          actions={
            <>
              <button className="btn" onClick={() => setDialogModal(null)}>取消</button>
              <button
                className="btn primary"
                disabled={!modalInput.trim()}
                onClick={() => {
                  const next = state.userList.map((item) => (item.id === dialogModal.id ? { ...item, name: modalInput.trim() } : item))
                  void persistSet('userList', next).then(() => pushToast('已重命名歌单', 'success'))
                  setDialogModal(null)
                }}
              >
                保存
              </button>
            </>
          }
        >
          <input className="input" style={{ width: '100%' }} autoFocus value={modalInput} onChange={(e) => setModalInput(e.target.value)} />
        </Modal>
      )}

      {dialogModal?.type === 'deletePlaylist' && (
        <Modal
          open
          title="删除歌单"
          onClose={() => setDialogModal(null)}
          actions={
            <>
              <button className="btn" onClick={() => setDialogModal(null)}>取消</button>
              <button
                className="btn primary"
                onClick={() => {
                  const nextLists = { ...state.lists }
                  delete nextLists[dialogModal.id]
                  const nextCovers = { ...state.playlistCovers }
                  delete nextCovers[dialogModal.id]
                  void persistPatch({
                    userList: state.userList.filter((item) => item.id !== dialogModal.id),
                    lists: nextLists,
                    playlistCovers: nextCovers,
                  }).then(() => {
                    navigate({ page: 'recommend' })
                    pushToast(`已删除歌单「${dialogModal.name}」`, 'info')
                  })
                  setDialogModal(null)
                }}
              >
                确认删除
              </button>
            </>
          }
        >
          <p className="muted">确定永久删除歌单「{dialogModal.name}」及其曲目列表吗？</p>
        </Modal>
      )}

      {dialogModal?.type === 'clearRecent' && (
        <Modal
          open
          title="清空最近播放"
          onClose={() => setDialogModal(null)}
          actions={
            <>
              <button className="btn" onClick={() => setDialogModal(null)}>取消</button>
              <button className="btn primary" onClick={() => { void persistSet('recentTracks', []).then(() => pushToast('已清空最近播放记录', 'info')); setDialogModal(null) }}>确认清空</button>
            </>
          }
        >
          <p className="muted">清空后将移除所有最近播放历史，是否继续？</p>
        </Modal>
      )}

      {dialogModal?.type === 'clearQueue' && (
        <Modal
          open
          title="清空播放队列"
          onClose={() => setDialogModal(null)}
          actions={
            <>
              <button className="btn" onClick={() => setDialogModal(null)}>取消</button>
              <button className="btn primary" onClick={() => { setQueue([]); setDialogModal(null); pushToast('已清空当前播放队列', 'info') }}>确认清空</button>
            </>
          }
        >
          <p className="muted">确定清空当前待播放队列吗？</p>
        </Modal>
      )}

      {dialogModal?.type === 'deleteApi' && (
        <Modal
          open
          title="删除自定义音源"
          onClose={() => setDialogModal(null)}
          actions={
            <>
              <button className="btn" onClick={() => setDialogModal(null)}>取消</button>
              <button
                className="btn primary"
                onClick={() => {
                  void window.musicPlus.apis.remove(dialogModal.id).then((list) => {
                    setApis(list)
                    pushToast(`已删除音源「${dialogModal.name}」`, 'info')
                  }).catch((err) => pushToast(cleanError(err), 'error'))
                  setDialogModal(null)
                }}
              >
                删除
              </button>
            </>
          }
        >
          <p className="muted">确定移除自定义音源「{dialogModal.name}」？</p>
        </Modal>
      )}

      {dialogModal?.type === 'pasteApi' && (
        <Modal
          open
          title="粘贴 LX 规范音源脚本"
          onClose={() => setDialogModal(null)}
          actions={
            <>
              <button className="btn" onClick={() => setDialogModal(null)}>取消</button>
              <button
                className="btn primary"
                disabled={!modalInput.trim()}
                onClick={() => {
                  void window.musicPlus.apis.import(modalInput).then(async (rec) => {
                    await refreshApis()
                    pushToast(`已导入音源「${rec.name}」`, 'success')
                    setDialogModal(null)
                  }).catch((err) => pushToast(cleanError(err), 'error'))
                }}
              >
                导入
              </button>
            </>
          }
        >
          <textarea
            className="input"
            style={{ width: '100%', height: 220, padding: 12, fontFamily: 'monospace', resize: 'vertical' }}
            value={modalInput}
            placeholder="// @name 我的音源&#10;// @version 1.0.0&#10;..."
            onChange={(e) => setModalInput(e.target.value)}
          />
        </Modal>
      )}

      {dialogModal?.type === 'quickQuality' && (
        <Modal open title="选择默认播放音质" onClose={() => setDialogModal(null)}>
          <div className="toolbar">
            {qualities.map((q) => (
              <button
                key={q}
                className={`btn ${state.setting.playQuality === q ? 'primary' : ''}`}
                onClick={() => {
                  void patchSetting({ playQuality: q })
                  pushToast(`已切换音质至 ${q === 'flac24bit' ? 'Hi-Res' : q.toUpperCase()}`, 'success')
                  setDialogModal(null)
                  if (currentTrack) void playTrack(currentTrack, undefined, true)
                }}
              >
                {q === 'flac24bit' ? 'Hi-Res (24bit)' : q.toUpperCase()}
              </button>
            ))}
          </div>
        </Modal>
      )}

      {dialogModal?.type === 'quickSleep' && (
        <Modal open title="倍速与睡眠定时" onClose={() => setDialogModal(null)}>
          <div className="setting-row">
            <strong>播放倍速（当前 {playbackRate}x）</strong>
            <div className="toolbar" style={{ marginTop: 10 }}>
              {playbackRates.map((rate) => (
                <button
                  key={rate}
                  className={`pill-btn ${playbackRate === rate ? 'active' : ''}`}
                  onClick={() => {
                    void patchSetting({ playbackRate: rate })
                    pushToast(`播放倍速已调整为 ${rate}x`, 'info', 1600)
                  }}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row" style={{ marginTop: 12 }}>
            <strong>睡眠定时（当前：{sleepTimerLabel}）</strong>
            <div className="toolbar" style={{ marginTop: 10 }}>
              <button className={`pill-btn ${!sleepEndAt && !sleepAfterCurrent ? 'active' : ''}`} onClick={() => setSleepTimer(null, false)}>关闭</button>
              {[15, 30, 45, 60].map((min) => (
                <button key={min} className="pill-btn" onClick={() => setSleepTimer(min, false)}>{min} 分钟</button>
              ))}
              <button className={`pill-btn ${sleepAfterCurrent ? 'active' : ''}`} onClick={() => setSleepTimer(null, true)}>播完当前停止</button>
            </div>
          </div>
        </Modal>
      )}

      <Toast items={toasts} onDismiss={dismissToast} />
    </div>
  )
}
