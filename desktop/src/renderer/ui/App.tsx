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
  RecommendationMode,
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
import { extractDominantHue } from './immersive/starfieldEngine'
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
import { canResumeAudioElement, canReuseAudioSource, isStandbyAudioReady, isStandbyAudioUsable, PlaybackSlotGuard } from './playbackSlotGuard'
import { buildPrefetchKey, PrefetchScheduler } from './prefetchScheduler'
import { createListeningClock, getHeardSeconds, resetListeningClock, sampleListeningClock, type ListeningClockState } from './listeningClock'
import { cleanError, createPrefetchCache, createRequestGuard, dayKey, formatPlaybackError, isAbortPlaybackError, isUnsupportedMediaError, sourceName } from './utils'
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

const mo_ren_bian_liang_reactive_bian_liang_visuals = {
  intensity: 0.85,
  depth: 0.2,
  coverResolution: 512,
  cinema: 0.5,
  cinemaEnabled: true,
  particleGlow: true,
  meteorsEnabled: true,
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

const mo_ren_bian_liang_immersive: ImmersiveConfig = {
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
  reactiveVisuals: mo_ren_bian_liang_reactive_bian_liang_visuals,
}

const mo_ren_zhuang_tai: DesktopState = {
  userList: [],
  lists: { default: [], love: [], temp: [] },
  localTracks: [],
  playlistCovers: {},
  recentTracks: [],
  listeningDays: [],
  listeningEvents: [],
  downloads: [],
  customLyrics: {},
  immersive: mo_ren_bian_liang_immersive,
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
    motionIntensity: 'ultra',
    enable3DEffects: true,
    enableAudioReactiveUi: true,
    recommendHeroMode: 'coverflow',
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

const he_bing_zhuang_tai = (zhi: DesktopState): DesktopState => ({
  ...mo_ren_zhuang_tai,
  ...zhi,
  lists: repairSavedPlaylistTracks({ ...mo_ren_zhuang_tai.lists, ...(zhi.lists ?? {}) }),
  setting: { ...mo_ren_zhuang_tai.setting, ...(zhi.setting ?? {}) },
  immersive: {
    ...mo_ren_bian_liang_immersive,
    ...(zhi.immersive ?? {}),
    reactiveVisuals: {
      ...mo_ren_bian_liang_reactive_bian_liang_visuals,
      ...(zhi.immersive?.reactiveVisuals ?? {}),
    },
  },
  accountSyncState: { ...mo_ren_zhuang_tai.accountSyncState, ...(zhi.accountSyncState ?? {}) },
})

const qu_mu_jian_de = (qu_mu: Track, yin_zhi?: string, yin_yuan_biao_shi?: string | null): string =>
  buildPrefetchKey(qu_mu, yin_zhi ?? '', yin_yuan_biao_shi)
const tong_yi_qu_mu = (qian_xiang?: Track | null, hou_xiang?: Track | null): boolean => Boolean(qian_xiang && hou_xiang && qian_xiang.id === hou_xiang.id && qian_xiang.source === hou_xiang.source)
const jie_xi_shi_chang = (zhi?: string): number => {
  const fen_duan_lie_biao = String(zhi ?? '').split(':').map(Number)
  if (!fen_duan_lie_biao.length || fen_duan_lie_biao.some((fen_duan) => !Number.isFinite(fen_duan))) return 0
  return fen_duan_lie_biao.reduce((zong_shu, fen_duan) => zong_shu * 60 + fen_duan, 0)
}
const bo_fang_mo_shi_biao_qian_biao: Record<PlayMode, string> = {
  list: '列表循环',
  shuffle: '随机播放',
  order: '顺序播放',
  single: '单曲循环',
  stop: '播完停止',
}
const zhu_ti_zhong_wen_biao: Record<string, string> = {
  light: '浅灰绯红',
  cyber: '霓虹深空',
  midnight: '深邃暗黑',
  aurora: '极光蓝',
  vinyl: '暖金黑胶',
}
const jie_xi_hex_dao_rgb_wen_ben = (se_zhi: string): string | null => {
  const jing_jian = se_zhi.replace('#', '').trim()
  const wan_zheng = jing_jian.length === 3 ? jing_jian.split('').map((zi_fu) => zi_fu + zi_fu).join('') : jing_jian
  if (!/^[0-9a-fA-F]{6}$/.test(wan_zheng)) return null
  const shu_zhi = Number.parseInt(wan_zheng, 16)
  return `${(shu_zhi >> 16) & 255}, ${(shu_zhi >> 8) & 255}, ${shu_zhi & 255}`
}
const yin_zhi_lie_biao: AudioQuality[] = ['128k', '320k', 'flac', 'flac24bit']
const bo_fang_bei_su_lie_biao = [0.5, 0.75, 1, 1.25, 1.5, 2]

export default function app() {
  const [zhuang_tai, she_zhi_zhuang_tai] = useState<DesktopState>(mo_ren_zhuang_tai)
  const [yin_yuan_lie_biao, she_zhi_yin_yuan_lie_biao] = useState<UserApiRecord[]>([])
  const [ben_di_version, she_zhi_version] = useState('2.0.0')
  const [ben_di_shortcuts, she_zhi_shortcuts] = useState<ShortcutStatus>({ playPause: false, next: false, previous: false })
  const [ben_di_maximized, she_zhi_maximized] = useState(false)

  // 导航与原子历史栈（防止连续切页导致后退/前进失步）
  const [nav_li_shi, she_zhi_nav_li_shi] = useState<{ stack: AppRoute[]; index: number }>({
    stack: [{ page: 'recommend' }],
    index: 0,
  })
  const lu_you = nav_li_shi.stack[nav_li_shi.index] ?? { page: 'recommend' }
  const [xiang_qing, she_zhi_xiang_qing] = useState<DetailState>(null)

  // 全局 Toast 队列（短时间内相同文案与类型去重，避免连续点击刷屏）
  const [ben_di_toasts, she_zhi_toasts] = useState<ToastItem[]>([])
  const tui_ge_qu_ti_shi = useCallback((xiao_xi: string, lei_xing: ToastKind = 'info', shi_chang = 2600) => {
    const qing_xi_xiao_xi = xiao_xi.trim()
    if (!qing_xi_xiao_xi) return
    const ben_di_biao_shi_9 = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    she_zhi_toasts((shang_yi) => {
      const qu_chong = shang_yi.filter((xiang) => !(xiang.message === qing_xi_xiao_xi && (xiang.kind ?? 'info') === lei_xing))
      return [...qu_chong.slice(-3), { id: ben_di_biao_shi_9, message: qing_xi_xiao_xi, kind: lei_xing, duration: shi_chang }]
    })
  }, [])
  const guan_bi_ti_shi = useCallback((ben_di_biao_shi_8: string) => {
    she_zhi_toasts((shang_yi) => shang_yi.filter((xiang) => xiang.id !== ben_di_biao_shi_8))
  }, [])

  // 发现/推荐/榜单/搜索状态
  const [lai_yuan, she_zhi_lai_yuan] = useState<OnlineMusicSource>('wy')
  const [ben_di_query, she_zhi_query] = useState('')
  const [hot_searches, she_zhi_hot_searches] = useState<string[]>([])
  const [ben_di_suggestions, she_zhi_suggestions] = useState<string[]>([])

  const [tui_jian, she_zhi_tui_jian] = useState<RecommendResult | null>(null)
  const [tui_jian_loading, she_zhi_tui_jian_loading] = useState(false)
  const [tui_jian_cuo_wu, she_zhi_tui_jian_cuo_wu] = useState<string | undefined>()
  const [man_you_mo_shi, she_zhi_man_you_mo_shi] = useState(false)

  const [ge_dan_lie_biao, she_zhi_ge_dan_lie_biao] = useState<PlaylistCard[]>([])
  const [pai_xu_lie_biao, she_zhi_pai_xu_lie_biao] = useState<Array<{ id: string; name: string }>>([])
  const [yi_xuan_pai_xu, she_zhi_yi_xuan_pai_xu] = useState<string | undefined>()
  const [yi_xuan_biao_qian, she_zhi_yi_xuan_biao_qian] = useState<string | undefined>()
  const [hot_tags, she_zhi_hot_tags] = useState<PlaylistTagItem[]>([])
  const [biao_qian_groups, she_zhi_biao_qian_groups] = useState<PlaylistTagGroup[]>([])
  const [fa_xian_ye_mian, she_zhi_fa_xian_ye_mian] = useState(1)
  const [fa_xian_zong_shu, she_zhi_fa_xian_zong_shu] = useState(0)
  const [fa_xian_loading, she_zhi_fa_xian_loading] = useState(false)
  const [fa_xian_cuo_wu, she_zhi_fa_xian_cuo_wu] = useState<string | undefined>()

  const [bang_dan_lie_biao, she_zhi_bang_dan_lie_biao] = useState<ChartInfo[]>([])
  const [yi_xuan_bang_dan, she_zhi_yi_xuan_bang_dan] = useState<ChartInfo | null>(null)
  const [bang_dan_qu_mu_lie_biao, she_zhi_bang_dan_qu_mu_lie_biao] = useState<Track[]>([])
  const [bang_dan_lie_biao_loading, she_zhi_bang_dan_lie_biao_loading] = useState(false)
  const [bang_dan_lie_biao_cuo_wu, she_zhi_bang_dan_lie_biao_cuo_wu] = useState<string | undefined>()

  const [sou_suo_biao_qian, she_zhi_sou_suo_biao_qian] = useState<'songs' | 'playlists'>('songs')
  const [sou_suo_qu_mu_lie_biao, she_zhi_sou_suo_qu_mu_lie_biao] = useState<Track[]>([])
  const [sou_suo_ge_dan_lie_biao, she_zhi_sou_suo_ge_dan_lie_biao] = useState<PlaylistCard[]>([])
  const [sou_suo_ye_mian, she_zhi_sou_suo_ye_mian] = useState(1)
  const [sou_suo_zong_shu, she_zhi_sou_suo_zong_shu] = useState(0)
  const [sou_suo_loading, she_zhi_sou_suo_loading] = useState(false)
  const [sou_suo_cuo_wu, she_zhi_sou_suo_cuo_wu] = useState<string | undefined>()

  // 听歌报告
  const [bao_gao_zhou_qi, she_zhi_bao_gao_zhou_qi] = useState<ListeningReportPeriod>('week')
  const [bao_gao, she_zhi_bao_gao] = useState<ListeningReport | null>(null)
  const [bao_gao_loading, she_zhi_bao_gao_loading] = useState(false)
  const [bao_gao_cuo_wu, she_zhi_bao_gao_cuo_wu] = useState<string | undefined>()

  // 我的歌单筛选/排序/多选
  const [ge_dan_shai_xuan, she_zhi_ge_dan_shai_xuan] = useState('')
  const [ge_dan_pai_xu, she_zhi_ge_dan_pai_xu] = useState<'default' | 'name' | 'artist'>('default')
  const [yi_xuan_qu_mu_ids, she_zhi_yi_xuan_qu_mu_ids] = useState<string[]>([])

  // 播放状态与双 <audio> 槽位极速引擎（TTFS < 12ms）
  const [dui_lie, she_zhi_dui_lie] = useState<Track[]>([])
  const [dang_qian_qu_mu, she_zhi_dang_qian_qu_mu] = useState<Track | null>(null)
  const [shi_fou_bo_fang_zhong, she_zhi_shi_fou_bo_fang_zhong] = useState(false)
  const [ge_ci, she_zhi_ge_ci] = useState<LyricResult | null>(null)
  const [qu_mu_summary, she_zhi_qu_mu_summary] = useState<TrackListeningSummary | null>(null)
  const [xian_shi_chen_jin, she_zhi_xian_shi_chen_jin] = useState(false)
  const [xian_shi_dui_lie, she_zhi_xian_shi_dui_lie] = useState(false)

  // 睡眠定时器
  const [shui_mian_end_at, she_zhi_shui_mian_end_at] = useState<number | null>(null)
  const [shui_mian_remaining_miao, she_zhi_shui_mian_remaining_miao] = useState<number | null>(null)
  const [shui_mian_hou_dang_qian, she_zhi_shui_mian_hou_dang_qian] = useState(false)

  // 抽屉与弹窗
  const [ping_lun_qu_mu, she_zhi_ping_lun_qu_mu] = useState<Track | null>(null)
  const [ping_lun_jie_guo, she_zhi_ping_lun_jie_guo] = useState<CommentPageResult | null>(null)
  const [ping_lun_loading, she_zhi_ping_lun_loading] = useState(false)
  const [ping_lun_cuo_wu, she_zhi_ping_lun_cuo_wu] = useState<string | null>(null)

  const [ge_shou_ming_cheng, she_zhi_ge_shou_ming_cheng] = useState<string | null>(null)
  const [ge_shou_jie_guo, she_zhi_ge_shou_jie_guo] = useState<ArtistDetailResult | null>(null)
  const [ge_shou_loading, she_zhi_ge_shou_loading] = useState(false)

  const [ge_qu_xin_xi_qing_qiu, she_zhi_ge_qu_xin_xi_qing_qiu] = useState<{ track: Track; info: OfficialSongInfo | null; loading: boolean } | null>(null)
  const ge_qu_xin_xi_qu_mu = ge_qu_xin_xi_qing_qiu?.track ?? null
  const she_zhi_ge_qu_xin_xi_qu_mu = useCallback((qu_mu: Track | null) => {
    const qing_qiu = qu_mu ? { track: qu_mu, info: null, loading: true } : null
    she_zhi_ge_qu_xin_xi_qing_qiu(qing_qiu)
    if (!qing_qiu) return

    void (async () => {
      let xin_xi: OfficialSongInfo | null = null
      try {
        xin_xi = await window.musicPlus.music.officialInfo(qing_qiu.track)
      } catch {
        // 资料读取失败时，弹窗仍显示该曲目已有的信息。
      }
      she_zhi_ge_qu_xin_xi_qing_qiu(dang_qian => dang_qian === qing_qiu ? { ...qing_qiu, info: xin_xi, loading: false } : dang_qian)
    })()
  }, [])

  const [dao_ru_da_kai, she_zhi_dao_ru_da_kai] = useState(false)
  const [dao_ru_jia_zai_zhong, she_zhi_dao_ru_jia_zai_zhong] = useState(false)
  const [dao_ru_jie_guo, she_zhi_dao_ru_jie_guo] = useState<PlaylistDetailResult | null>(null)

  const [picker_qu_mu, she_zhi_picker_qu_mu] = useState<Track | null>(null)
  const [picker_pi_liang_qu_mu_lie_biao, she_zhi_picker_pi_liang_qu_mu_lie_biao] = useState<Track[] | null>(null)
  const [dialog_modal, she_zhi_dialog_modal] = useState<DialogModalState>(null)
  const [modal_shu_ru, she_zhi_modal_shu_ru] = useState('')
  const [ce_shi_zhong_yin_yuan_biao_shi, she_zhi_ce_shi_zhong_yin_yuan_biao_shi] = useState<string | null>(null)

  // 账号表单
  const [ben_di_username, she_zhi_username] = useState('')
  const [ben_di_password, she_zhi_password] = useState('')
  const [display_ming_cheng, she_zhi_display_ming_cheng] = useState('')

  // 双槽位 Audio Refs
  const yin_pin_shuang_cao_yin_yong = useRef<[HTMLAudioElement | null, HTMLAudioElement | null]>([null, null])
  const huo_yue_cao_wei_yin_yong = useRef<0 | 1>(0)
  const bo_fang_shou_wei_yin_yong = useRef(new PlaybackSlotGuard())
  const qi_bo_zhong_xu_hao_yin_yong = useRef<number | null>(null)
  const ge_ci_xu_hao_yin_yong = useRef(0)
  const bei_cao_yi_zhun_bei_yin_yong = useRef<{ slot: 0 | 1; key: string; resolved: ResolveResult; ready: boolean } | null>(null)
  const sui_ji_xia_yi_qu_yin_yong = useRef<Track | null>(null)
  const ttfs_zhui_zong_yin_yong = useRef<{
    seq: number
    clickedAt: number
    slotSwap: boolean
    canPlayReady: boolean
    resolveMs: number
    apiMs?: number
    firstByteMs?: number
    cacheSource?: string
    playPromiseMs?: number
    loggedPlaying: boolean
    trackName: string
  } | null>(null)
  const yu_re_tiao_du_qi_yin_yong = useRef<PrefetchScheduler | null>(null)
  const huo_qu_yu_re_tiao_du_qi = useCallback(() => {
    if (!yu_re_tiao_du_qi_yin_yong.current) {
      yu_re_tiao_du_qi_yin_yong.current = new PrefetchScheduler({
        prefetch: (qu_mu, xuan_xiang) => window.musicPlus.music.prefetch(qu_mu, xuan_xiang),
        cancelPrefetch: (jian) => window.musicPlus.music.cancelPrefetch?.(jian),
      })
    }
    return yu_re_tiao_du_qi_yin_yong.current
  }, [])
  const bo_fang_qi_dong_xin_xi_yin_yong = useRef<({ track: Track; startedAt: number } & ListeningClockState) | null>(null)
  const man_you_la_qu_yin_yong = useRef(false)
  const lian_xiang_xu_hao_yin_yong = useRef(0)
  const xiang_qing_yu_re_ding_shi_qi_biao_yin_yong = useRef<Map<string, number>>(new Map())
  const xiang_qing_yi_yu_re_yin_yong = useRef(createPrefetchCache(300, 12 * 60 * 1000))
  const tui_jian_shou_wei_yin_yong = useRef(createRequestGuard())
  const fa_xian_shou_wei_yin_yong = useRef(createRequestGuard())
  const bang_dan_lie_biao_shou_wei_yin_yong = useRef(createRequestGuard())
  const sou_suo_shou_wei_yin_yong = useRef(createRequestGuard())
  const ping_lun_shou_wei_yin_yong = useRef(createRequestGuard())
  const ge_shou_shou_wei_yin_yong = useRef(createRequestGuard())

  const zhuang_tai_yin_yong = useRef(zhuang_tai)
  const dui_lie_yin_yong = useRef(dui_lie)
  const dang_qian_qu_mu_yin_yong = useRef(dang_qian_qu_mu)
  const shi_fou_bo_fang_zhong_yin_yong = useRef(shi_fou_bo_fang_zhong)
  const shui_mian_hou_dang_qian_yin_yong = useRef(shui_mian_hou_dang_qian)
  zhuang_tai_yin_yong.current = zhuang_tai
  dui_lie_yin_yong.current = dui_lie
  dang_qian_qu_mu_yin_yong.current = dang_qian_qu_mu
  shi_fou_bo_fang_zhong_yin_yong.current = shi_fou_bo_fang_zhong
  shui_mian_hou_dang_qian_yin_yong.current = shui_mian_hou_dang_qian

  const huo_qu_huo_yue_yin_pin = () => yin_pin_shuang_cao_yin_yong.current[huo_yue_cao_wei_yin_yong.current]
  const huo_qu_bei_cao_cao_wei = (): 0 | 1 => (huo_yue_cao_wei_yin_yong.current === 0 ? 1 : 0)

  const dai_li_image = useCallback((di_zhi: string) => window.musicPlus.music.proxyImage(di_zhi), [])

  const yi_huan_cun_sou_suo_ci_tiao = useMemo(() => {
    const ci_tiao: string[] = [...zhuang_tai.searchHistory]
    const tian_jia_qu_mu_lie_biao = (qu_mu_lie_biao: Track[]) => {
      qu_mu_lie_biao.forEach((qu_mu) => {
        ci_tiao.push(qu_mu.name)
        if (qu_mu.singer) ci_tiao.push(qu_mu.singer)
      })
    }
    tian_jia_qu_mu_lie_biao(zhuang_tai.recentTracks)
    tian_jia_qu_mu_lie_biao(zhuang_tai.localTracks)
    Object.values(zhuang_tai.lists).forEach(tian_jia_qu_mu_lie_biao)
    tian_jia_qu_mu_lie_biao(tui_jian?.songs ?? [])
    tian_jia_qu_mu_lie_biao(sou_suo_qu_mu_lie_biao)
    tian_jia_qu_mu_lie_biao(bang_dan_qu_mu_lie_biao)
    return [...new Set(ci_tiao.filter(Boolean))].slice(0, 200)
  }, [bang_dan_qu_mu_lie_biao, tui_jian?.songs, sou_suo_qu_mu_lie_biao, zhuang_tai.lists, zhuang_tai.localTracks, zhuang_tai.recentTracks, zhuang_tai.searchHistory])

  const yu_re_xiang_qing = useCallback((lai_yuan_biao_shi: OnlineMusicSource, lei_xing: 'playlist' | 'chart', ben_di_biao_shi_7: string) => {
    const jian = `${lai_yuan_biao_shi}:${lei_xing}:${ben_di_biao_shi_7}`
    if (xiang_qing_yi_yu_re_yin_yong.current.has(jian)) return
    const yi_cun = xiang_qing_yu_re_ding_shi_qi_biao_yin_yong.current.get(jian)
    if (yi_cun !== undefined) window.clearTimeout(yi_cun)
    const ding_shi_qi = window.setTimeout(() => {
      xiang_qing_yu_re_ding_shi_qi_biao_yin_yong.current.delete(jian)
      xiang_qing_yi_yu_re_yin_yong.current.mark(jian)
      void window.musicPlus.music.prefetchDetail?.(lai_yuan_biao_shi, lei_xing === 'chart' ? 'chartTracks' : 'playlist', ben_di_biao_shi_7).catch(() => {
        xiang_qing_yi_yu_re_yin_yong.current.delete(jian)
      })
    }, 120)
    xiang_qing_yu_re_ding_shi_qi_biao_yin_yong.current.set(jian, ding_shi_qi)
  }, [])

  // 持久化状态封装
  const chi_jiu_hua_she_zhi = useCallback(async <K extends keyof DesktopState>(jian: K, zhi: DesktopState[K]) => {
    const xia_yi = he_bing_zhuang_tai(await window.musicPlus.state.set(jian, zhi))
    she_zhi_zhuang_tai(xia_yi)
    return xia_yi
  }, [])

  const chi_jiu_hua_geng_xin = useCallback(async (zhi_ji_he: Partial<DesktopState>) => {
    const xia_yi = he_bing_zhuang_tai(await window.musicPlus.state.patch(zhi_ji_he))
    she_zhi_zhuang_tai(xia_yi)
    return xia_yi
  }, [])

  const geng_xin_she_zhi = useCallback(async (zhi_ji_he: Partial<DesktopSetting>) => {
    const xia_yi = await chi_jiu_hua_she_zhi('setting', { ...zhuang_tai_yin_yong.current.setting, ...zhi_ji_he })
    return xia_yi
  }, [chi_jiu_hua_she_zhi])

  const geng_xin_chen_jin = useCallback((geng_xin: Partial<ImmersiveConfig>) => {
    const dang_qian = zhuang_tai_yin_yong.current.immersive ?? mo_ren_bian_liang_immersive
    const xia_yi: ImmersiveConfig = {
      ...dang_qian,
      ...geng_xin,
      reactiveVisuals: {
        ...dang_qian.reactiveVisuals,
        ...(geng_xin.reactiveVisuals ?? {}),
      },
    }
    she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, immersive: xia_yi }))
    void window.musicPlus.state.set('immersive', xia_yi)
  }, [])

  // 导航控制
  const dao_hang = useCallback((xia_yi_lu_you: AppRoute) => {
    she_zhi_xiang_qing(null)
    she_zhi_yi_xuan_qu_mu_ids([])
    she_zhi_ge_dan_shai_xuan('')
    she_zhi_nav_li_shi((shang_yi) => {
      const dang_qian = shang_yi.stack[shang_yi.index]
      if (
        dang_qian &&
        dang_qian.page === xia_yi_lu_you.page &&
        ('playlistId' in dang_qian ? dang_qian.playlistId : undefined) === ('playlistId' in xia_yi_lu_you ? xia_yi_lu_you.playlistId : undefined) &&
        ('libraryTab' in dang_qian ? dang_qian.libraryTab : undefined) === ('libraryTab' in xia_yi_lu_you ? xia_yi_lu_you.libraryTab : undefined)
      ) {
        return shang_yi
      }
      const xia_yi_zhan = [...shang_yi.stack.slice(0, shang_yi.index + 1), xia_yi_lu_you].slice(-40)
      return { stack: xia_yi_zhan, index: xia_yi_zhan.length - 1 }
    })
  }, [])

  const tiao_zhuan_hou_tui = useCallback(() => {
    if (xiang_qing) { she_zhi_xiang_qing(null); return }
    she_zhi_nav_li_shi((shang_yi) => (shang_yi.index > 0 ? { ...shang_yi, index: shang_yi.index - 1 } : shang_yi))
  }, [xiang_qing])

  const tiao_zhuan_qian_jin = useCallback(() => {
    she_zhi_nav_li_shi((shang_yi) => (shang_yi.index < shang_yi.stack.length - 1 ? { ...shang_yi, index: shang_yi.index + 1 } : shang_yi))
  }, [])

  // 主题、动效档位、3D 开关与字号同步
  const dong_xiao_deng_ji = zhuang_tai.setting.motionIntensity ?? 'ultra'
  const qi_yong_3d_xiao_guo = zhuang_tai.setting.enable3DEffects !== false
  const qi_yong_yin_pin_lv_dong = zhuang_tai.setting.enableAudioReactiveUi !== false

  useEffect(() => {
    const gen_yuan_su = document.documentElement
    gen_yuan_su.dataset.theme = zhuang_tai.theme || 'light'
    gen_yuan_su.dataset.motion = dong_xiao_deng_ji
    gen_yuan_su.dataset['3d'] = qi_yong_3d_xiao_guo ? 'on' : 'off'
    gen_yuan_su.dataset.audioUi = qi_yong_yin_pin_lv_dong ? 'on' : 'off'
    gen_yuan_su.style.fontSize = `${Math.max(12, Math.min(20, zhuang_tai.fontSize || 14))}px`
  }, [zhuang_tai.theme, zhuang_tai.fontSize, dong_xiao_deng_ji, qi_yong_3d_xiao_guo, qi_yong_yin_pin_lv_dong])

  // 音量与倍速同步双槽位
  const yin_liang = zhuang_tai.setting.volume ?? 0.85
  const jing_yin = Boolean(zhuang_tai.setting.muted)
  const bo_fang_bei_su = zhuang_tai.setting.playbackRate ?? 1
  const bo_fang_mo_shi: PlayMode = zhuang_tai.setting.playMode ?? 'list'

  useEffect(() => {
    for (const yin_pin of yin_pin_shuang_cao_yin_yong.current) {
      if (!yin_pin) continue
      yin_pin.volume = jing_yin ? 0 : Math.max(0, Math.min(1, yin_liang))
      yin_pin.muted = jing_yin
      yin_pin.playbackRate = bo_fang_bei_su
    }
  }, [yin_liang, jing_yin, bo_fang_bei_su])

  // 初始化加载
  const shua_xin_yin_yuan_lie_biao = useCallback(async () => {
    const lie_biao = await window.musicPlus.apis.list()
    she_zhi_yin_yuan_lie_biao(lie_biao)
    return lie_biao
  }, [])

  useEffect(() => {
    let huo_yue = true
    void (async () => {
      try {
        const [chu_shi_zhuang_tai, yin_yuan_lie_biao, app_version, shortcut_zhuang_tai, shi_fou_zui_da_hua] = await Promise.all([
          window.musicPlus.state.get(),
          window.musicPlus.apis.list(),
          window.musicPlus.app.getVersion(),
          window.musicPlus.app.getShortcutStatus(),
          window.musicPlus.window.isMaximized(),
        ])
        if (!huo_yue) return
        const he_bing_hou = he_bing_zhuang_tai(chu_shi_zhuang_tai)
        she_zhi_zhuang_tai(he_bing_hou)
        she_zhi_yin_yuan_lie_biao(yin_yuan_lie_biao)
        she_zhi_version(app_version)
        she_zhi_shortcuts(shortcut_zhuang_tai)
        she_zhi_maximized(shi_fou_zui_da_hua)
        if (he_bing_hou.recentTracks.length) {
          she_zhi_dui_lie(he_bing_hou.recentTracks.slice(0, 50))
        }
      } catch (cuo_wu) {
        if (huo_yue) tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error')
      }
    })()

    const jie_bang_zui_da_hua = window.musicPlus.window.onMaximizedChange(she_zhi_maximized)
    const jie_bang_xia_zai = window.musicPlus.downloads.onProgress((ji_lu_lie_biao: DownloadRecord[]) => {
      she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, downloads: ji_lu_lie_biao }))
    })
    const jie_bang_ben_di = window.musicPlus.local.onUpdated?.((qu_mu_lie_biao: Track[]) => {
      she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, localTracks: qu_mu_lie_biao }))
    })
    return () => {
      huo_yue = false
      jie_bang_zui_da_hua()
      jie_bang_xia_zai()
      jie_bang_ben_di?.()
    }
  }, [tui_ge_qu_ti_shi])

  // 记录听歌事件（结算前对当前活跃音频补做一次最新采样）
  const jie_suan_ting_ge_shi_jian = useCallback(() => {
    const xin_xi = bo_fang_qi_dong_xin_xi_yin_yong.current
    bo_fang_qi_dong_xin_xi_yin_yong.current = null
    if (!xin_xi) return
    const huo_yue_yin_pin = yin_pin_shuang_cao_yin_yong.current[huo_yue_cao_wei_yin_yong.current]
    const cai_yang_hou =
      huo_yue_yin_pin && dang_qian_qu_mu_yin_yong.current && tong_yi_qu_mu(xin_xi.track, dang_qian_qu_mu_yin_yong.current)
        ? sampleListeningClock(xin_xi, huo_yue_yin_pin.currentTime, performance.now(), huo_yue_yin_pin.playbackRate, !huo_yue_yin_pin.paused && !huo_yue_yin_pin.seeking)
        : xin_xi
    if (!zhuang_tai_yin_yong.current.setting.listeningStatsEnabled) return
    const yi_jing_guo_miao = Math.round(cai_yang_hou.listenedSeconds)
    if (yi_jing_guo_miao < 8) return
    void window.musicPlus.library.recordListen({
      trackId: xin_xi.track.id,
      name: xin_xi.track.name,
      singer: xin_xi.track.singer,
      albumName: xin_xi.track.albumName,
      source: String(xin_xi.track.source),
      interval: xin_xi.track.interval,
      img: xin_xi.track.img,
      playedAt: xin_xi.startedAt,
      durationSec: Math.min(yi_jing_guo_miao, 1800),
    }).catch(() => undefined)
  }, [])

  // 彻底停止双槽音频播放并结算当前听歌记录
  const ting_zhi_quan_bu_bo_fang = useCallback(() => {
    jie_suan_ting_ge_shi_jian()
    bo_fang_shou_wei_yin_yong.current.pauseAll(yin_pin_shuang_cao_yin_yong.current)
    bo_fang_shou_wei_yin_yong.current.unbindAll()
    bei_cao_yi_zhun_bei_yin_yong.current = null
    she_zhi_dang_qian_qu_mu(null)
    she_zhi_shi_fou_bo_fang_zhong(false)
    she_zhi_ge_ci(null)
    she_zhi_qu_mu_summary(null)
    setPlaybackTime(0, 0, 0)
    window.musicPlus.playback.update(null, false)
  }, [jie_suan_ting_ge_shi_jian])

  // 窗口关闭或刷新前自动结算当前正在收听的歌曲时长
  useEffect(() => {
    const chu_li_qian_xie_zai = () => {
      jie_suan_ting_ge_shi_jian()
    }
    window.addEventListener('beforeunload', chu_li_qian_xie_zai)
    return () => {
      window.removeEventListener('beforeunload', chu_li_qian_xie_zai)
      jie_suan_ting_ge_shi_jian()
    }
  }, [jie_suan_ting_ge_shi_jian])

  // 睡眠定时倒计时
  useEffect(() => {
    if (!shui_mian_end_at) {
      she_zhi_shui_mian_remaining_miao(null)
      return
    }
    const da_dian = () => {
      const sheng_yu = Math.max(0, Math.ceil((shui_mian_end_at - Date.now()) / 1000))
      she_zhi_shui_mian_remaining_miao(sheng_yu)
      if (sheng_yu <= 0) {
        she_zhi_shui_mian_end_at(null)
        jie_suan_ting_ge_shi_jian()
        huo_qu_huo_yue_yin_pin()?.pause()
        she_zhi_shi_fou_bo_fang_zhong(false)
        if (dang_qian_qu_mu_yin_yong.current) window.musicPlus.playback.update(dang_qian_qu_mu_yin_yong.current, false)
        tui_ge_qu_ti_shi('睡眠定时已到，已暂停播放', 'info')
      }
    }
    da_dian()
    const ding_shi_qi = window.setInterval(da_dian, 1000)
    return () => window.clearInterval(ding_shi_qi)
  }, [jie_suan_ting_ge_shi_jian, shui_mian_end_at, tui_ge_qu_ti_shi])

  const she_zhi_shui_mian_ding_shi_qi = useCallback((fen_zhong: number | null, hou_dang_qian?: boolean) => {
    if (hou_dang_qian) {
      she_zhi_shui_mian_end_at(null)
      she_zhi_shui_mian_hou_dang_qian(true)
      tui_ge_qu_ti_shi('已开启：播完当前歌曲后停止', 'success')
      return
    }
    she_zhi_shui_mian_hou_dang_qian(false)
    if (fen_zhong && fen_zhong > 0) {
      she_zhi_shui_mian_end_at(Date.now() + fen_zhong * 60_000)
      tui_ge_qu_ti_shi(`睡眠定时已设为 ${fen_zhong} 分钟`, 'success')
    } else {
      she_zhi_shui_mian_end_at(null)
      tui_ge_qu_ti_shi('已关闭睡眠定时', 'info')
    }
  }, [tui_ge_qu_ti_shi])

  // 喜欢状态辅助
  const yi_xi_huan_she_zhi = useMemo(() => new Set((zhuang_tai.lists.love ?? []).map((qu_mu_xiang) => `${qu_mu_xiang.source}:${qu_mu_xiang.id}`)), [zhuang_tai.lists.love])
  const shi_fou_qu_mu_shou_cang = useCallback((qu_mu?: Track | null) => Boolean(qu_mu && yi_xi_huan_she_zhi.has(`${qu_mu.source}:${qu_mu.id}`)), [yi_xi_huan_she_zhi])

  const qie_huan_shou_cang = useCallback(async (qu_mu: Track) => {
    const shang_yi_zhuang_tai = zhuang_tai_yin_yong.current
    const xi_huan = shang_yi_zhuang_tai.lists.love ?? []
    const yi_cun_zai = xi_huan.some((xiang) => tong_yi_qu_mu(xiang, qu_mu))
    const xia_yi_xi_huan = yi_cun_zai ? xi_huan.filter((xiang) => !tong_yi_qu_mu(xiang, qu_mu)) : [qu_mu, ...xi_huan]
    const xia_yi_ge_dan_ji_he = { ...shang_yi_zhuang_tai.lists, love: xia_yi_xi_huan }
    const le_guan_zhuang_tai = { ...shang_yi_zhuang_tai, lists: xia_yi_ge_dan_ji_he }
    zhuang_tai_yin_yong.current = le_guan_zhuang_tai
    she_zhi_zhuang_tai(le_guan_zhuang_tai)
    if (!yi_cun_zai) void window.musicPlus.library.recordRecommendationFeedback({ type: 'like', track: qu_mu })
    try {
      const yi_chi_jiu_hua = he_bing_zhuang_tai(await window.musicPlus.state.set('lists', xia_yi_ge_dan_ji_he))
      zhuang_tai_yin_yong.current = yi_chi_jiu_hua
      she_zhi_zhuang_tai(yi_chi_jiu_hua)
      tui_ge_qu_ti_shi(yi_cun_zai ? `已取消喜欢《${qu_mu.name}》` : `已添加到我喜欢的音乐`, 'success')
    } catch (cuo_wu) {
      zhuang_tai_yin_yong.current = shang_yi_zhuang_tai
      she_zhi_zhuang_tai(shang_yi_zhuang_tai)
      tui_ge_qu_ti_shi(`同步喜欢状态失败：${cleanError(cuo_wu)}`, 'error')
    }
  }, [tui_ge_qu_ti_shi])

  // 预热音轨（悬停 normal / pointerdown high，返回 null 仅短冷却不误抑制 12 分钟）
  const yu_re_qu_mu = useCallback((qu_mu: Track, you_xian_ji: 'high' | 'normal' = 'normal') => {
    if (qu_mu.source === 'local' || qu_mu.filePath) return
    const yin_zhi = zhuang_tai_yin_yong.current.setting.playQuality
    const yin_yuan_biao_shi = zhuang_tai_yin_yong.current.selectedApiId
    void huo_qu_yu_re_tiao_du_qi().enqueue(qu_mu, {
      quality: yin_zhi,
      apiId: yin_yuan_biao_shi,
      priority: you_xian_ji,
      depth: 'full',
    })
  }, [huo_qu_yu_re_tiao_du_qi])

  // 列表首屏/可见区域停留稳定后低优先级轻预热前 3 首在线曲目
  const yu_re_ke_jian_qu_mu = useCallback((qu_mu_lie_biao: Track[], qi_shi: number, jie_shu: number) => {
    if (!qu_mu_lie_biao.length) return
    const yin_zhi = zhuang_tai_yin_yong.current.setting.playQuality
    const yin_yuan_biao_shi = zhuang_tai_yin_yong.current.selectedApiId
    huo_qu_yu_re_tiao_du_qi().scheduleVisibleTracks(qu_mu_lie_biao, qi_shi, jie_shu, yin_zhi, yin_yuan_biao_shi, {
      delayMs: 350,
      maxTracks: 3,
    })
  }, [huo_qu_yu_re_tiao_du_qi])

  // 核心极速起播逻辑（保留双槽位秒切 + 挂载 Web Audio 分析器）
  const bo_fang_qu_mu = useCallback(async (qu_mu: Track, xia_yi_dui_lie?: Track[], qiang_zhi_shua_xin = false) => {
    const dian_ji_at = performance.now()
    const shang_yi = bo_fang_qi_dong_xin_xi_yin_yong.current
    const shang_yi_yin_pin = huo_qu_huo_yue_yin_pin()
    if (shang_yi && dang_qian_qu_mu_yin_yong.current && !tong_yi_qu_mu(shang_yi.track, qu_mu)) {
      const yi_jing_guo = shang_yi.listenedSeconds
      const zong_shu = shang_yi_yin_pin?.duration || jie_xi_shi_chang(shang_yi.track.interval)
      if (yi_jing_guo < 30 && zong_shu > 0 && yi_jing_guo / zong_shu < 0.15) {
        void window.musicPlus.library.recordRecommendationFeedback({ type: 'skip_fast', track: shang_yi.track, elapsedSeconds: yi_jing_guo, durationSeconds: zong_shu })
        if (man_you_mo_shi) {
          void window.musicPlus.music.fmNext(lai_yuan).then((xia_yi) => {
            she_zhi_dui_lie((dang_qian) => {
              const jian_ji = new Set(dang_qian.map((xiang) => `${xiang.source}:${xiang.id}`))
              return [...dang_qian, ...xia_yi.tracks.filter((xiang) => !jian_ji.has(`${xiang.source}:${xiang.id}`))]
            })
          }).catch(() => undefined)
        }
      }
    }
    jie_suan_ting_ge_shi_jian()
    sui_ji_xia_yi_qu_yin_yong.current = null
    if (xia_yi_dui_lie && xia_yi_dui_lie.length > 0) she_zhi_dui_lie(xia_yi_dui_lie)
    const shou_wei = bo_fang_shou_wei_yin_yong.current
    const xu_hao = shou_wei.nextSequence()
    shou_wei.pauseAll(yin_pin_shuang_cao_yin_yong.current)
    shou_wei.unbindAll()
    const yin_zhi = zhuang_tai_yin_yong.current.setting.playQuality
    const yin_yuan_biao_shi = zhuang_tai_yin_yong.current.selectedApiId
    const jian = qu_mu_jian_de(qu_mu, yin_zhi, yin_yuan_biao_shi)
    huo_qu_yu_re_tiao_du_qi().notifyForegroundPlay(jian)
    if (qiang_zhi_shua_xin) huo_qu_yu_re_tiao_du_qi().invalidateKey(jian)

    she_zhi_dang_qian_qu_mu(qu_mu)
    setPlaybackTime(0, 0, 0)
    she_zhi_shi_fou_bo_fang_zhong(false)
    she_zhi_ge_ci(null)
    desktopAudioAnalyzer.resetHistory()
    void desktopAudioAnalyzer.resume().catch(() => undefined)

    // 异步拉取单曲听歌统计、歌词与缺失封面（不阻塞起播）
    void window.musicPlus.library.getTrackSummary(qu_mu.id).then(she_zhi_qu_mu_summary).catch(() => she_zhi_qu_mu_summary(null))
    const ge_ci_xu_hao = ++ge_ci_xu_hao_yin_yong.current
    void window.musicPlus.music.lyric(qu_mu).then((jie_guo) => {
      if (ge_ci_xu_hao === ge_ci_xu_hao_yin_yong.current) she_zhi_ge_ci(jie_guo)
    }).catch(() => undefined)
    if (!qu_mu.img && qu_mu.source !== 'local') {
      void window.musicPlus.music.pic(qu_mu).then((feng_mian) => {
        if (feng_mian && shou_wei.isCurrent(xu_hao)) {
          she_zhi_dang_qian_qu_mu((shang_yi) => (shang_yi && tong_yi_qu_mu(shang_yi, qu_mu) ? { ...shang_yi, img: feng_mian } : shang_yi))
        }
      }).catch(() => undefined)
    }

    // 命中备槽零延迟秒切（仅当备槽无错误态时启用；若备槽秒切遇到失效源则自动降级重解）
    const shi_ben_di_qu_mu = qu_mu.source === 'local' || Boolean(qu_mu.filePath)
    const pai_chu_di_zhi_lie_biao: string[] = []
    const bei_cao = bei_cao_yi_zhun_bei_yin_yong.current
    const bei_cao_yin_pin = bei_cao ? yin_pin_shuang_cao_yin_yong.current[bei_cao.slot] : null
    if (
      !qiang_zhi_shua_xin &&
      bei_cao &&
      bei_cao.key === jian &&
      bei_cao_yin_pin &&
      isStandbyAudioUsable(bei_cao_yin_pin, bei_cao.resolved.url)
    ) {
      const bei_cao_zhen_jiu_xu = bei_cao.ready || isStandbyAudioReady(bei_cao_yin_pin, bei_cao.resolved.url)
      const shang_yi_yin_pin_2 = huo_qu_huo_yue_yin_pin()
      shou_wei.pauseSlot(shang_yi_yin_pin_2)
      if (shang_yi_yin_pin_2 && shang_yi_yin_pin_2 !== bei_cao_yin_pin) shang_yi_yin_pin_2.currentTime = 0
      huo_yue_cao_wei_yin_yong.current = bei_cao.slot
      shou_wei.setActiveSlot(bei_cao.slot)
      shou_wei.bindSlot(bei_cao.slot, xu_hao)
      bei_cao_yi_zhun_bei_yin_yong.current = null
      const yin_pin = bei_cao_yin_pin
      yin_pin.currentTime = 0
      desktopAudioAnalyzer.attachAudioElement(yin_pin)
      yin_pin.volume = zhuang_tai_yin_yong.current.setting.muted ? 0 : (zhuang_tai_yin_yong.current.setting.volume ?? 0.85)
      yin_pin.muted = Boolean(zhuang_tai_yin_yong.current.setting.muted)
      yin_pin.playbackRate = zhuang_tai_yin_yong.current.setting.playbackRate ?? 1
      qi_bo_zhong_xu_hao_yin_yong.current = xu_hao
      ttfs_zhui_zong_yin_yong.current = {
        seq: xu_hao,
        clickedAt: dian_ji_at,
        slotSwap: true,
        canPlayReady: bei_cao_zhen_jiu_xu,
        resolveMs: 0,
        cacheSource: bei_cao.resolved.cacheSource ?? 'memory',
        loggedPlaying: false,
        trackName: qu_mu.name,
      }
      try {
        await yin_pin.play()
        if (qi_bo_zhong_xu_hao_yin_yong.current === xu_hao) qi_bo_zhong_xu_hao_yin_yong.current = null
        if (shou_wei.pauseIfStale(yin_pin, xu_hao)) return
        she_zhi_shi_fou_bo_fang_zhong(true)
        setPlaybackTime(yin_pin.currentTime, Number.isFinite(yin_pin.duration) ? yin_pin.duration : 0, yin_pin.buffered.length > 0 ? yin_pin.buffered.end(yin_pin.buffered.length - 1) : 0)
        window.musicPlus.playback.update(qu_mu, true)
        bo_fang_qi_dong_xin_xi_yin_yong.current = { track: qu_mu, startedAt: Date.now(), ...createListeningClock(yin_pin.currentTime, performance.now()) }
        const bo_fang_hao_shi = performance.now() - dian_ji_at
        if (ttfs_zhui_zong_yin_yong.current?.seq === xu_hao) ttfs_zhui_zong_yin_yong.current.playPromiseMs = bo_fang_hao_shi
        console.info(`[TTFS] slotSwap=true canPlayReady=${bei_cao_zhen_jiu_xu} playMs=${bo_fang_hao_shi.toFixed(1)} cacheSource=${bei_cao.resolved.cacheSource ?? 'memory'} track=${qu_mu.name}`)
        // 后台记录最近播放
        const zui_jin = [qu_mu, ...zhuang_tai_yin_yong.current.recentTracks.filter((xiang) => !tong_yi_qu_mu(xiang, qu_mu))].slice(0, 100)
        const ri_qi_lie_biao = [...new Set([...zhuang_tai_yin_yong.current.listeningDays, dayKey()])]
        void chi_jiu_hua_geng_xin({ recentTracks: zui_jin, listeningDays: ri_qi_lie_biao })
        return
      } catch (cuo_wu) {
        if (qi_bo_zhong_xu_hao_yin_yong.current === xu_hao) qi_bo_zhong_xu_hao_yin_yong.current = null
        shou_wei.pauseSlot(yin_pin)
        if (!shou_wei.isCurrent(xu_hao)) return
        if (!shi_ben_di_qu_mu && isUnsupportedMediaError(cuo_wu)) {
          // 备槽预热链接可能已过期或不可解码，排除该 rawUrl 并自动回落至强刷重解
          if (bei_cao.resolved.rawUrl) pai_chu_di_zhi_lie_biao.push(bei_cao.resolved.rawUrl)
          shou_wei.unbindAll()
        } else {
          shou_wei.unbindAll()
          she_zhi_shi_fou_bo_fang_zhong(false)
          if (!isAbortPlaybackError(cuo_wu)) {
            tui_ge_qu_ti_shi(`播放失败：${formatPlaybackError(cuo_wu, shi_ben_di_qu_mu)}`, 'error')
          }
          return
        }
      }
    }

    const chang_shi_jia_zai_bo_fang = async (yi_jie_xi: ResolveResult): Promise<HTMLAudioElement | null> => {
      const yin_pin_2 = huo_qu_huo_yue_yin_pin()
      if (!yin_pin_2) return null
      shou_wei.pauseAll(yin_pin_shuang_cao_yin_yong.current)
      shou_wei.setActiveSlot(huo_yue_cao_wei_yin_yong.current)
      shou_wei.bindSlot(huo_yue_cao_wei_yin_yong.current, xu_hao)
      desktopAudioAnalyzer.attachAudioElement(yin_pin_2)
      const ke_fu_yong = canReuseAudioSource(yin_pin_2, yi_jie_xi.url)
      yin_pin_2.pause()
      if (ke_fu_yong) {
        yin_pin_2.currentTime = 0
      } else {
        yin_pin_2.src = yi_jie_xi.url
        yin_pin_2.load()
      }
      yin_pin_2.volume = zhuang_tai_yin_yong.current.setting.muted ? 0 : (zhuang_tai_yin_yong.current.setting.volume ?? 0.85)
      yin_pin_2.muted = Boolean(zhuang_tai_yin_yong.current.setting.muted)
      yin_pin_2.playbackRate = zhuang_tai_yin_yong.current.setting.playbackRate ?? 1
      qi_bo_zhong_xu_hao_yin_yong.current = xu_hao
      try {
        await yin_pin_2.play()
        return yin_pin_2
      } finally {
        if (qi_bo_zhong_xu_hao_yin_yong.current === xu_hao) qi_bo_zhong_xu_hao_yin_yong.current = null
      }
    }

    try {
      let yi_jie_xi = await window.musicPlus.music.resolve(qu_mu, {
        quality: yin_zhi,
        refresh: qiang_zhi_shua_xin || pai_chu_di_zhi_lie_biao.length > 0,
        ...(pai_chu_di_zhi_lie_biao.length ? { excludeUrls: pai_chu_di_zhi_lie_biao } : {}),
      })
      if (shou_wei.pauseIfStale(null, xu_hao)) return
      ttfs_zhui_zong_yin_yong.current = {
        seq: xu_hao,
        clickedAt: dian_ji_at,
        slotSwap: false,
        canPlayReady: false,
        resolveMs: yi_jie_xi.timing?.resolveMs ?? Math.round(performance.now() - dian_ji_at),
        apiMs: yi_jie_xi.timing?.apiMs,
        firstByteMs: yi_jie_xi.timing?.firstByteMs,
        cacheSource: yi_jie_xi.cacheSource ?? (yi_jie_xi.timing?.diskHit ? 'disk' : yi_jie_xi.timing?.cacheHit ? 'memory' : 'network'),
        loggedPlaying: false,
        trackName: qu_mu.name,
      }
      let yin_pin_2: HTMLAudioElement | null = null
      try {
        yin_pin_2 = await chang_shi_jia_zai_bo_fang(yi_jie_xi)
      } catch (bo_fang_cuo_wu) {
        if (!shou_wei.isCurrent(xu_hao)) return
        // 在线音频首次起播遇到失效流或不支持编码时，淘汰坏缓存并排除该直链自动重解换源一次
        if (!shi_ben_di_qu_mu && isUnsupportedMediaError(bo_fang_cuo_wu)) {
          if (yi_jie_xi.rawUrl && !pai_chu_di_zhi_lie_biao.includes(yi_jie_xi.rawUrl)) {
            pai_chu_di_zhi_lie_biao.push(yi_jie_xi.rawUrl)
          }
          yi_jie_xi = await window.musicPlus.music.resolve(qu_mu, {
            quality: yin_zhi,
            refresh: true,
            ...(pai_chu_di_zhi_lie_biao.length ? { excludeUrls: pai_chu_di_zhi_lie_biao } : {}),
          })
          if (shou_wei.pauseIfStale(null, xu_hao)) return
          yin_pin_2 = await chang_shi_jia_zai_bo_fang(yi_jie_xi)
        } else {
          throw bo_fang_cuo_wu
        }
      }
      if (!yin_pin_2) return
      if (shou_wei.pauseIfStale(yin_pin_2, xu_hao)) return
      she_zhi_shi_fou_bo_fang_zhong(true)
      window.musicPlus.playback.update(qu_mu, true)
      bo_fang_qi_dong_xin_xi_yin_yong.current = { track: qu_mu, startedAt: Date.now(), ...createListeningClock(yin_pin_2.currentTime, performance.now()) }
      const bo_fang_hao_shi_2 = performance.now() - dian_ji_at
      if (ttfs_zhui_zong_yin_yong.current?.seq === xu_hao) ttfs_zhui_zong_yin_yong.current.playPromiseMs = bo_fang_hao_shi_2
      console.info(
        `[TTFS] slotSwap=false playMs=${bo_fang_hao_shi_2.toFixed(1)} resolveMs=${yi_jie_xi.timing?.resolveMs ?? 0} apiMs=${yi_jie_xi.timing?.apiMs ?? '-'} firstByteMs=${yi_jie_xi.timing?.firstByteMs ?? '-'} cacheSource=${yi_jie_xi.cacheSource ?? 'network'} cacheHit=${Boolean(yi_jie_xi.timing?.cacheHit)} prerollHit=${Boolean(yi_jie_xi.timing?.prerollHit)}`,
      )
      if (yi_jie_xi.switchedFrom) {
        tui_ge_qu_ti_shi(`已自动换源至 ${sourceName(yi_jie_xi.source)} 播放`, 'info')
      }
      const zui_jin_2 = [qu_mu, ...zhuang_tai_yin_yong.current.recentTracks.filter((xiang) => !tong_yi_qu_mu(xiang, qu_mu))].slice(0, 100)
      const ri_qi_lie_biao_2 = [...new Set([...zhuang_tai_yin_yong.current.listeningDays, dayKey()])]
      void chi_jiu_hua_geng_xin({ recentTracks: zui_jin_2, listeningDays: ri_qi_lie_biao_2 })
    } catch (cuo_wu_2) {
      if (shou_wei.isCurrent(xu_hao)) {
        shou_wei.pauseAll(yin_pin_shuang_cao_yin_yong.current)
        shou_wei.unbindAll()
        she_zhi_shi_fou_bo_fang_zhong(false)
        if (!isAbortPlaybackError(cuo_wu_2)) {
          tui_ge_qu_ti_shi(formatPlaybackError(cuo_wu_2, shi_ben_di_qu_mu), 'error')
        }
      }
    }
  }, [jie_suan_ting_ge_shi_jian, chi_jiu_hua_geng_xin, tui_ge_qu_ti_shi, lai_yuan, man_you_mo_shi, huo_qu_yu_re_tiao_du_qi])

  const dang_qian_tui_jian_mo_shi: RecommendationMode =
    zhuang_tai.recommendationFeedback?.mode === 'taste' || zhuang_tai.recommendationFeedback?.mode === 'discovery'
      ? zhuang_tai.recommendationFeedback.mode
      : 'balanced'

  const qi_dong_si_ren_man_you = useCallback(async () => {
    try {
      const xia_yi = await window.musicPlus.music.fmNext(lai_yuan, { reset: true, mode: dang_qian_tui_jian_mo_shi })
      she_zhi_man_you_mo_shi(true)
      if (xia_yi.tracks.length) void bo_fang_qu_mu(xia_yi.tracks[0], xia_yi.tracks)
      tui_ge_qu_ti_shi('私人漫游已开启', 'success')
    } catch (cuo_wu) {
      tui_ge_qu_ti_shi(`私人漫游启动失败：${cleanError(cuo_wu)}`, 'error')
    }
  }, [bo_fang_qu_mu, tui_ge_qu_ti_shi, lai_yuan, dang_qian_tui_jian_mo_shi])

  const chu_li_dislike = useCallback((qu_mu: Track) => {
    void window.musicPlus.library.recordRecommendationFeedback({ type: 'dislike_track', track: qu_mu })
    she_zhi_tui_jian((dang_qian) => dang_qian ? { ...dang_qian, songs: dang_qian.songs.filter((xiang) => !tong_yi_qu_mu(xiang, qu_mu)) } : dang_qian)
    const guo_lv_hou_dui_lie = dui_lie_yin_yong.current.filter((xiang) => !tong_yi_qu_mu(xiang, qu_mu))
    she_zhi_dui_lie(guo_lv_hou_dui_lie)
    if (dang_qian_qu_mu_yin_yong.current && tong_yi_qu_mu(dang_qian_qu_mu_yin_yong.current, qu_mu)) {
      const xia_yi = guo_lv_hou_dui_lie.find((xiang) => !tong_yi_qu_mu(xiang, qu_mu))
      if (xia_yi) void bo_fang_qu_mu(xia_yi, guo_lv_hou_dui_lie)
      else ting_zhi_quan_bu_bo_fang()
    }
    tui_ge_qu_ti_shi('已减少类似推荐', 'success', 1800)
  }, [bo_fang_qu_mu, tui_ge_qu_ti_shi, ting_zhi_quan_bu_bo_fang])

  // 稳定播放 500ms 后自动预热下一曲并装入备用 <audio> 槽位，随机模式锁定候选防三首失配
  const ji_suan_xia_yi_qu_mu = useCallback((bu_chang: 1 | -1, zi_dong_jie_shu = false): Track | null => {
    const lie_biao = dui_lie_yin_yong.current
    const dang_qian = dang_qian_qu_mu_yin_yong.current
    if (!lie_biao.length) return null
    const mo_shi = zhuang_tai_yin_yong.current.setting.playMode ?? 'list'
    if (zi_dong_jie_shu && mo_shi === 'stop') return null
    if (zi_dong_jie_shu && mo_shi === 'single') return dang_qian
    const suo_yin = dang_qian ? lie_biao.findIndex((xiang) => tong_yi_qu_mu(xiang, dang_qian)) : -1
    if (mo_shi === 'shuffle') {
      if (lie_biao.length === 1) return lie_biao[0]
      if (bu_chang === 1 && sui_ji_xia_yi_qu_yin_yong.current) {
        const suo_ding_reng_zai = lie_biao.find((xiang) => tong_yi_qu_mu(xiang, sui_ji_xia_yi_qu_yin_yong.current))
        if (suo_ding_reng_zai && (!dang_qian || !tong_yi_qu_mu(suo_ding_reng_zai, dang_qian))) return suo_ding_reng_zai
      }
      let xuan_zhong: Track
      if (dang_qian) {
        const hou_xuan_chi = lie_biao.filter((xiang) => !tong_yi_qu_mu(xiang, dang_qian))
        xuan_zhong = hou_xuan_chi.length ? hou_xuan_chi[Math.floor(Math.random() * hou_xuan_chi.length)] : lie_biao[0]
      } else {
        let xia_yi_suo_yin = suo_yin
        while (xia_yi_suo_yin === suo_yin) xia_yi_suo_yin = Math.floor(Math.random() * lie_biao.length)
        xuan_zhong = lie_biao[xia_yi_suo_yin]
      }
      if (bu_chang === 1) sui_ji_xia_yi_qu_yin_yong.current = xuan_zhong
      return xuan_zhong
    }
    if (zi_dong_jie_shu && mo_shi === 'order' && suo_yin >= lie_biao.length - 1) return null
    const xia_yi_suo_yin_2 = suo_yin < 0 ? 0 : (suo_yin + bu_chang + lie_biao.length) % lie_biao.length
    return lie_biao[xia_yi_suo_yin_2]
  }, [])

  const qing_kong_bei_cao_bing_chong_zhi = useCallback(() => {
    const bei_cao_cao_wei = huo_qu_bei_cao_cao_wei()
    const bei_cao_yin_pin = yin_pin_shuang_cao_yin_yong.current[bei_cao_cao_wei]
    if (bei_cao_yin_pin) {
      bei_cao_yin_pin.pause()
      bei_cao_yin_pin.removeAttribute('src')
      bei_cao_yin_pin.load()
    }
    bei_cao_yi_zhun_bei_yin_yong.current = null
    huo_qu_yu_re_tiao_du_qi().reset()
  }, [huo_qu_bei_cao_cao_wei, huo_qu_yu_re_tiao_du_qi])

  useEffect(() => {
    if (zhuang_tai.setting.playMode !== 'shuffle') {
      sui_ji_xia_yi_qu_yin_yong.current = null
      return
    }
    const yi_suo_ding = sui_ji_xia_yi_qu_yin_yong.current
    if (yi_suo_ding && !dui_lie.some((xiang) => tong_yi_qu_mu(xiang, yi_suo_ding))) {
      sui_ji_xia_yi_qu_yin_yong.current = null
    }
  }, [zhuang_tai.setting.playMode, dui_lie])

  useEffect(() => {
    if (!shi_fou_bo_fang_zhong || !dang_qian_qu_mu || !dui_lie.length) return
    const ding_shi_qi = window.setTimeout(() => {
      const xia_yi = ji_suan_xia_yi_qu_mu(1, false)
      if (!xia_yi || tong_yi_qu_mu(xia_yi, dang_qian_qu_mu) || xia_yi.source === 'local') return
      const yin_zhi = zhuang_tai_yin_yong.current.setting.playQuality
      const yin_yuan_biao_shi = zhuang_tai_yin_yong.current.selectedApiId
      const jian = qu_mu_jian_de(xia_yi, yin_zhi, yin_yuan_biao_shi)
      if (bei_cao_yi_zhun_bei_yin_yong.current?.key === jian) return
      const qing_qiu_xu_hao = bo_fang_shou_wei_yin_yong.current.seq
      const qing_qiu_jian = jian
      void huo_qu_yu_re_tiao_du_qi()
        .enqueue(xia_yi, { quality: yin_zhi, apiId: yin_yuan_biao_shi, priority: 'high', depth: 'full' })
        .then((yi_jie_xi) => {
          if (!yi_jie_xi) return
          const bei_cao_cao_wei = huo_qu_bei_cao_cao_wei()
          const bei_cao_yin_pin = yin_pin_shuang_cao_yin_yong.current[bei_cao_cao_wei]
          const zui_xin_xia_yi = ji_suan_xia_yi_qu_mu(1, false)
          const zui_xin_yin_zhi = zhuang_tai_yin_yong.current.setting.playQuality
          const zui_xin_yin_yuan = zhuang_tai_yin_yong.current.selectedApiId
          const yu_qi_xia_yi_jian = zui_xin_xia_yi ? qu_mu_jian_de(zui_xin_xia_yi, zui_xin_yin_zhi, zui_xin_yin_yuan) : ''
          bo_fang_shou_wei_yin_yong.current.applyPrefetchToStandby({
            requestSeq: qing_qiu_xu_hao,
            key: qing_qiu_jian,
            currentKey: yu_qi_xia_yi_jian,
            standbySlot: bei_cao_cao_wei,
            audio: bei_cao_yin_pin,
            resolved: yi_jie_xi,
            getUrl: (zhi) => zhi.url,
            accept: (zhi) => {
              bei_cao_yi_zhun_bei_yin_yong.current = {
                ...zhi,
                ready: isStandbyAudioReady(bei_cao_yin_pin, zhi.resolved.url),
              }
            },
          })
          // 下一曲入备槽后，低优先级顺带预解析上一曲与下下曲 URL（零大流量消耗）
          const shang_yi = ji_suan_xia_yi_qu_mu(-1, false)
          if (shang_yi && !tong_yi_qu_mu(shang_yi, dang_qian_qu_mu) && !tong_yi_qu_mu(shang_yi, xia_yi) && shang_yi.source !== 'local') {
            void huo_qu_yu_re_tiao_du_qi().enqueue(shang_yi, {
              quality: zui_xin_yin_zhi,
              apiId: zui_xin_yin_yuan,
              priority: 'low',
              depth: 'url',
            })
          }
        })
        .catch(() => undefined)
    }, 500)
    return () => window.clearTimeout(ding_shi_qi)
  }, [
    ji_suan_xia_yi_qu_mu,
    dang_qian_qu_mu,
    shi_fou_bo_fang_zhong,
    dui_lie,
    huo_qu_yu_re_tiao_du_qi,
    zhuang_tai.selectedApiId,
    zhuang_tai.setting.playQuality,
  ])

  useEffect(() => {
    if (!man_you_mo_shi || !dui_lie.length || man_you_la_qu_yin_yong.current) return
    const suo_yin = dang_qian_qu_mu ? dui_lie.findIndex((xiang) => tong_yi_qu_mu(xiang, dang_qian_qu_mu)) : -1
    if (suo_yin < 0 || dui_lie.length - suo_yin - 1 > 5) return
    man_you_la_qu_yin_yong.current = true
    void window.musicPlus.music.fmNext(lai_yuan, { mode: dang_qian_tui_jian_mo_shi }).then((xia_yi) => {
      she_zhi_dui_lie((dang_qian) => {
        const jian_ji = new Set(dang_qian.map((xiang) => `${xiang.source}:${xiang.id}`))
        return [...dang_qian, ...xia_yi.tracks.filter((xiang) => !jian_ji.has(`${xiang.source}:${xiang.id}`))]
      })
    }).catch(() => undefined).finally(() => { man_you_la_qu_yin_yong.current = false })
  }, [dang_qian_qu_mu, man_you_mo_shi, dui_lie, lai_yuan, dang_qian_tui_jian_mo_shi])

  const qie_huan_bo_fang = useCallback(() => {
    const yin_pin = huo_qu_huo_yue_yin_pin()
    if (!dang_qian_qu_mu_yin_yong.current) {
      if (dui_lie_yin_yong.current.length) void bo_fang_qu_mu(dui_lie_yin_yong.current[0], dui_lie_yin_yong.current)
      return
    }
    const dang_qian = dang_qian_qu_mu_yin_yong.current
    const shou_wei = bo_fang_shou_wei_yin_yong.current
    if (!yin_pin || !shou_wei.isSlotBound(huo_yue_cao_wei_yin_yong.current) || !canResumeAudioElement(yin_pin)) {
      void bo_fang_qu_mu(dang_qian, undefined, true)
      return
    }
    if (yin_pin.paused) {
      void desktopAudioAnalyzer.resume().catch(() => undefined)
      void yin_pin.play().then(() => {
        if (!bo_fang_qi_dong_xin_xi_yin_yong.current && dang_qian_qu_mu_yin_yong.current) {
          bo_fang_qi_dong_xin_xi_yin_yong.current = {
            track: dang_qian_qu_mu_yin_yong.current,
            startedAt: Date.now(),
            ...createListeningClock(yin_pin.currentTime, performance.now()),
          }
        }
        she_zhi_shi_fou_bo_fang_zhong(true)
        window.musicPlus.playback.update(dang_qian_qu_mu_yin_yong.current, true)
      }).catch((cuo_wu) => {
        if (isAbortPlaybackError(cuo_wu)) return
        if (isUnsupportedMediaError(cuo_wu) && tong_yi_qu_mu(dang_qian_qu_mu_yin_yong.current, dang_qian)) {
          shou_wei.unbindAll()
          void bo_fang_qu_mu(dang_qian, undefined, true)
          return
        }
        tui_ge_qu_ti_shi(formatPlaybackError(cuo_wu, dang_qian.source === 'local' || Boolean(dang_qian.filePath)), 'error')
      })
    } else {
      yin_pin.pause()
      she_zhi_shi_fou_bo_fang_zhong(false)
      window.musicPlus.playback.update(dang_qian_qu_mu_yin_yong.current, false)
    }
  }, [bo_fang_qu_mu, tui_ge_qu_ti_shi])

  const bo_fang_bu_chang = useCallback((bu_chang: 1 | -1, zi_dong_jie_shu = false) => {
    if (zi_dong_jie_shu && shui_mian_hou_dang_qian_yin_yong.current) {
      jie_suan_ting_ge_shi_jian()
      she_zhi_shui_mian_hou_dang_qian(false)
      huo_qu_huo_yue_yin_pin()?.pause()
      she_zhi_shi_fou_bo_fang_zhong(false)
      if (dang_qian_qu_mu_yin_yong.current) window.musicPlus.playback.update(dang_qian_qu_mu_yin_yong.current, false)
      tui_ge_qu_ti_shi('已播完当前歌曲并自动停止', 'info')
      return
    }
    const xia_yi = ji_suan_xia_yi_qu_mu(bu_chang, zi_dong_jie_shu)
    if (!xia_yi) {
      jie_suan_ting_ge_shi_jian()
      she_zhi_shi_fou_bo_fang_zhong(false)
      if (dang_qian_qu_mu_yin_yong.current) window.musicPlus.playback.update(dang_qian_qu_mu_yin_yong.current, false)
      return
    }
    if (zi_dong_jie_shu && tong_yi_qu_mu(xia_yi, dang_qian_qu_mu_yin_yong.current)) {
      const yin_pin = huo_qu_huo_yue_yin_pin()
      if (yin_pin && canResumeAudioElement(yin_pin)) {
        yin_pin.currentTime = 0
        bo_fang_qi_dong_xin_xi_yin_yong.current = { track: xia_yi, startedAt: Date.now(), ...createListeningClock(0, performance.now()) }
        void yin_pin.play().catch((cuo_wu) => {
          if (isAbortPlaybackError(cuo_wu)) return
          if (tong_yi_qu_mu(dang_qian_qu_mu_yin_yong.current, xia_yi)) {
            bo_fang_shou_wei_yin_yong.current.unbindAll()
            void bo_fang_qu_mu(xia_yi, undefined, true)
          }
        })
      } else {
        void bo_fang_qu_mu(xia_yi, undefined, true)
      }
      return
    }
    void bo_fang_qu_mu(xia_yi)
  }, [ji_suan_xia_yi_qu_mu, jie_suan_ting_ge_shi_jian, bo_fang_qu_mu, tui_ge_qu_ti_shi])

  const tiao_zhuan_dao = useCallback((miao_shu: number) => {
    const yin_pin = huo_qu_huo_yue_yin_pin()
    if (!yin_pin || !Number.isFinite(miao_shu) || !canResumeAudioElement(yin_pin)) return
    const shi_zhong_shi_chang = getPlaybackSnapshot().duration
    const xian_fu = Math.max(0, Math.min(yin_pin.duration || shi_zhong_shi_chang || miao_shu, miao_shu))
    yin_pin.currentTime = xian_fu
    setPlaybackTime(xian_fu, Number.isFinite(yin_pin.duration) ? yin_pin.duration : shi_zhong_shi_chang, yin_pin.buffered.length > 0 ? yin_pin.buffered.end(yin_pin.buffered.length - 1) : 0)
  }, [])

  const qie_huan_yin_liang = useCallback((zhi: number) => {
    const xian_fu = Math.max(0, Math.min(1, zhi))
    void geng_xin_she_zhi({ volume: xian_fu, muted: xian_fu === 0 })
  }, [geng_xin_she_zhi])

  const qie_huan_mute = useCallback(() => {
    void geng_xin_she_zhi({ muted: !zhuang_tai_yin_yong.current.setting.muted })
  }, [geng_xin_she_zhi])

  const qie_huan_bo_fang_mo_shi = useCallback((xia_yi_mo_shi: PlayMode) => {
    void geng_xin_she_zhi({ playMode: xia_yi_mo_shi })
    tui_ge_qu_ti_shi(`已切换为：${bo_fang_mo_shi_biao_qian_biao[xia_yi_mo_shi]}`, 'info', 1800)
  }, [geng_xin_she_zhi, tui_ge_qu_ti_shi])

  const xun_huan_bo_fang_mo_shi = useCallback(() => {
    const mo_shi_lie_biao: PlayMode[] = ['list', 'shuffle', 'order', 'single', 'stop']
    const dang_qian = zhuang_tai_yin_yong.current.setting.playMode ?? 'list'
    const xia_yi = mo_shi_lie_biao[(mo_shi_lie_biao.indexOf(dang_qian) + 1) % mo_shi_lie_biao.length]
    qie_huan_bo_fang_mo_shi(xia_yi)
  }, [qie_huan_bo_fang_mo_shi])

  // 全局系统媒体快捷键 & 键盘快捷键
  useEffect(() => {
    const jie_bang_ming_ling = window.musicPlus.playback.onCommand((dong_zuo) => {
      if (dong_zuo === 'toggle') qie_huan_bo_fang()
      else if (dong_zuo === 'next') bo_fang_bu_chang(1)
      else if (dong_zuo === 'previous') bo_fang_bu_chang(-1)
    })
    const jian_ting_jian_down = (shi_jian: KeyboardEvent) => {
      const mu_biao = shi_jian.target as HTMLElement | null
      const shu_ru_zhong = Boolean(mu_biao && (mu_biao.tagName === 'INPUT' || mu_biao.tagName === 'TEXTAREA' || mu_biao.isContentEditable))
      if (shi_jian.key === 'Escape') {
        if (dialog_modal) she_zhi_dialog_modal(null)
        else if (picker_qu_mu || picker_pi_liang_qu_mu_lie_biao) { she_zhi_picker_qu_mu(null); she_zhi_picker_pi_liang_qu_mu_lie_biao(null) }
        else if (dao_ru_da_kai) she_zhi_dao_ru_da_kai(false)
        else if (ge_qu_xin_xi_qu_mu) she_zhi_ge_qu_xin_xi_qu_mu(null)
        else if (ping_lun_qu_mu) she_zhi_ping_lun_qu_mu(null)
        else if (ge_shou_ming_cheng) she_zhi_ge_shou_ming_cheng(null)
        else if (xian_shi_dui_lie) she_zhi_xian_shi_dui_lie(false)
        else if (xian_shi_chen_jin) she_zhi_xian_shi_chen_jin(false)
        return
      }
      if (shu_ru_zhong) return
      if (shi_jian.code === 'Space') {
        shi_jian.preventDefault()
        qie_huan_bo_fang()
      } else if (shi_jian.ctrlKey && shi_jian.key === 'ArrowRight') {
        shi_jian.preventDefault()
        bo_fang_bu_chang(1)
      } else if (shi_jian.ctrlKey && shi_jian.key === 'ArrowLeft') {
        shi_jian.preventDefault()
        bo_fang_bu_chang(-1)
      } else if (shi_jian.key === 'ArrowRight') {
        shi_jian.preventDefault()
        tiao_zhuan_dao((huo_qu_huo_yue_yin_pin()?.currentTime ?? 0) + 5)
      } else if (shi_jian.key === 'ArrowLeft') {
        shi_jian.preventDefault()
        tiao_zhuan_dao((huo_qu_huo_yue_yin_pin()?.currentTime ?? 0) - 5)
      } else if (shi_jian.key === 'ArrowUp') {
        shi_jian.preventDefault()
        qie_huan_yin_liang((zhuang_tai_yin_yong.current.setting.volume ?? 0.85) + 0.05)
      } else if (shi_jian.key === 'ArrowDown') {
        shi_jian.preventDefault()
        qie_huan_yin_liang((zhuang_tai_yin_yong.current.setting.volume ?? 0.85) - 0.05)
      } else if (shi_jian.key.toLowerCase() === 'm') {
        qie_huan_mute()
      } else if (shi_jian.key.toLowerCase() === 'l') {
        she_zhi_xian_shi_chen_jin((shang_yi) => !shang_yi)
      }
    }
    window.addEventListener('keydown', jian_ting_jian_down)
    return () => {
      jie_bang_ming_ling()
      window.removeEventListener('keydown', jian_ting_jian_down)
    }
  }, [ge_shou_ming_cheng, qie_huan_yin_liang, ping_lun_qu_mu, dialog_modal, dao_ru_da_kai, picker_pi_liang_qu_mu_lie_biao, picker_qu_mu, bo_fang_bu_chang, tiao_zhuan_dao, she_zhi_ge_qu_xin_xi_qu_mu, xian_shi_chen_jin, xian_shi_dui_lie, ge_qu_xin_xi_qu_mu, qie_huan_mute, qie_huan_bo_fang])

  // 热搜 & 防抖联想
  useEffect(() => {
    let huo_yue = true
    void window.musicPlus.music.hotSearch(lai_yuan).then((re_ci) => {
      if (huo_yue) she_zhi_hot_searches(re_ci)
    }).catch(() => undefined)
    return () => { huo_yue = false }
  }, [lai_yuan])

  useEffect(() => {
    const qu_kong_bai = ben_di_query.trim()
    const qing_qiu_biao_shi = ++lian_xiang_xu_hao_yin_yong.current
    if (!qu_kong_bai) { she_zhi_suggestions([]); return }
    const ding_shi_qi = window.setTimeout(() => {
      void window.musicPlus.music.tipSearch(qu_kong_bai, lai_yuan).then((jie_guo) => {
        if (qing_qiu_biao_shi === lian_xiang_xu_hao_yin_yong.current) she_zhi_suggestions(jie_guo)
      }).catch(() => {
        if (qing_qiu_biao_shi === lian_xiang_xu_hao_yin_yong.current) she_zhi_suggestions([])
      })
    }, 120)
    return () => window.clearTimeout(ding_shi_qi)
  }, [ben_di_query, lai_yuan])

  // 加载「为我推荐」
  const jia_zai_tui_jian = useCallback(async (mu_biao_lai_yuan: OnlineMusicSource = lai_yuan, shua_xin = false, mo_shi_can_shu: RecommendationMode = dang_qian_tui_jian_mo_shi) => {
    const xu_hao = tui_jian_shou_wei_yin_yong.current.next()
    she_zhi_tui_jian_loading(true)
    she_zhi_tui_jian_cuo_wu(undefined)
    try {
      const shu_ju = await window.musicPlus.music.recommendations(mu_biao_lai_yuan, { refresh: shua_xin, mode: mo_shi_can_shu })
      if (!tui_jian_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_tui_jian(shu_ju)
    } catch (cuo_wu) {
      if (!tui_jian_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_tui_jian_cuo_wu(cleanError(cuo_wu))
    } finally {
      if (tui_jian_shou_wei_yin_yong.current.isLatest(xu_hao)) she_zhi_tui_jian_loading(false)
    }
  }, [lai_yuan, dang_qian_tui_jian_mo_shi])

  const qie_huan_tui_jian_mo_shi = useCallback((xin_mo_shi: RecommendationMode) => {
    if (xin_mo_shi === dang_qian_tui_jian_mo_shi) return
    const dang_qian_fan_kui = zhuang_tai_yin_yong.current.recommendationFeedback ?? {
      dislikedTrackIds: [],
      dislikedArtists: {},
      skippedTracks: {},
      recentImpressions: {},
      updatedAt: 0,
    }
    const geng_xin_fan_kui = { ...dang_qian_fan_kui, mode: xin_mo_shi, updatedAt: Date.now() }
    she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, recommendationFeedback: geng_xin_fan_kui }))
    void window.musicPlus.library.recordRecommendationFeedback({ type: 'set_mode', mode: xin_mo_shi }).catch(() => undefined)
    const wen_an = xin_mo_shi === 'taste' ? '贴近口味' : xin_mo_shi === 'discovery' ? '大胆破圈' : '均衡发现'
    tui_ge_qu_ti_shi(`推荐模式已切换为「${wen_an}」`, 'info')
  }, [dang_qian_tui_jian_mo_shi, tui_ge_qu_ti_shi])

  useEffect(() => {
    if (lu_you.page === 'recommend') void jia_zai_tui_jian(lai_yuan)
  }, [lu_you.page, lai_yuan, jia_zai_tui_jian])

  // 加载「发现歌单」
  const jia_zai_fa_xian = useCallback(async (lai_yuan: OnlineMusicSource, pai_xu_biao_shi_2?: string, biao_qian_biao_shi_2?: string, ye_mian_hao = 1, zhui_jia = false) => {
    const xu_hao = fa_xian_shou_wei_yin_yong.current.next()
    she_zhi_fa_xian_loading(true)
    she_zhi_fa_xian_cuo_wu(undefined)
    try {
      const [jie_guo, tags_jie_guo] = await Promise.all([
        window.musicPlus.music.playlists(lai_yuan, pai_xu_biao_shi_2, ye_mian_hao, biao_qian_biao_shi_2),
        ye_mian_hao === 1 ? window.musicPlus.music.playlistTags(lai_yuan).catch(() => ({ hotTag: [], tags: [] })) : Promise.resolve(null),
      ])
      if (!fa_xian_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_ge_dan_lie_biao((shang_yi) => (zhui_jia ? [...shang_yi, ...jie_guo.list] : jie_guo.list))
      she_zhi_pai_xu_lie_biao(jie_guo.sortList)
      she_zhi_yi_xuan_pai_xu(pai_xu_biao_shi_2 ?? jie_guo.sortList[0]?.id)
      she_zhi_fa_xian_ye_mian(jie_guo.page)
      she_zhi_fa_xian_zong_shu(jie_guo.total)
      if (tags_jie_guo) {
        she_zhi_hot_tags(tags_jie_guo.hotTag)
        she_zhi_biao_qian_groups(tags_jie_guo.tags)
      }
    } catch (cuo_wu) {
      if (!fa_xian_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_fa_xian_cuo_wu(cleanError(cuo_wu))
    } finally {
      if (fa_xian_shou_wei_yin_yong.current.isLatest(xu_hao)) she_zhi_fa_xian_loading(false)
    }
  }, [])

  useEffect(() => {
    if (lu_you.page === 'discover') {
      she_zhi_yi_xuan_biao_qian(undefined)
      void jia_zai_fa_xian(lai_yuan, undefined, undefined, 1, false)
    }
  }, [lu_you.page, lai_yuan, jia_zai_fa_xian])

  // 加载「排行榜」（loadCharts 与 selectChart 共用序号守卫，防止首榜慢请求覆盖用户刚切换的榜单）
  const jia_zai_bang_dan_lie_biao = useCallback(async (lai_yuan: OnlineMusicSource) => {
    const xu_hao = bang_dan_lie_biao_shou_wei_yin_yong.current.next()
    she_zhi_bang_dan_lie_biao_loading(true)
    she_zhi_bang_dan_lie_biao_cuo_wu(undefined)
    try {
      const lie_biao = await window.musicPlus.music.charts(lai_yuan)
      if (!bang_dan_lie_biao_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_bang_dan_lie_biao(lie_biao)
      if (lie_biao.length) {
        she_zhi_yi_xuan_bang_dan(lie_biao[0])
        const jie_guo = await window.musicPlus.music.chartTracks(lai_yuan, lie_biao[0].bangid, 1)
        if (!bang_dan_lie_biao_shou_wei_yin_yong.current.isLatest(xu_hao)) return
        she_zhi_bang_dan_qu_mu_lie_biao(jie_guo.list)
      } else {
        she_zhi_yi_xuan_bang_dan(null)
        she_zhi_bang_dan_qu_mu_lie_biao([])
      }
    } catch (cuo_wu) {
      if (!bang_dan_lie_biao_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_bang_dan_lie_biao_cuo_wu(cleanError(cuo_wu))
    } finally {
      if (bang_dan_lie_biao_shou_wei_yin_yong.current.isLatest(xu_hao)) she_zhi_bang_dan_lie_biao_loading(false)
    }
  }, [])

  const xuan_ze_bang_dan = useCallback(async (bang_dan: ChartInfo) => {
    const xu_hao = bang_dan_lie_biao_shou_wei_yin_yong.current.next()
    she_zhi_yi_xuan_bang_dan(bang_dan)
    she_zhi_bang_dan_lie_biao_loading(true)
    she_zhi_bang_dan_lie_biao_cuo_wu(undefined)
    try {
      const jie_guo = await window.musicPlus.music.chartTracks(bang_dan.source, bang_dan.bangid, 1)
      if (!bang_dan_lie_biao_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_bang_dan_qu_mu_lie_biao(jie_guo.list)
    } catch (cuo_wu) {
      if (!bang_dan_lie_biao_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_bang_dan_lie_biao_cuo_wu(cleanError(cuo_wu))
    } finally {
      if (bang_dan_lie_biao_shou_wei_yin_yong.current.isLatest(xu_hao)) she_zhi_bang_dan_lie_biao_loading(false)
    }
  }, [])

  useEffect(() => {
    if (lu_you.page === 'charts') void jia_zai_bang_dan_lie_biao(lai_yuan)
  }, [lu_you.page, lai_yuan, jia_zai_bang_dan_lie_biao])

  // 搜索
  const zhi_xing_sou_suo = useCallback(async (guan_jian_ci: string, mu_biao_lai_yuan: OnlineMusicSource = lai_yuan, biao_qian: 'songs' | 'playlists' = sou_suo_biao_qian, ye_mian_hao = 1) => {
    const qu_kong_bai = guan_jian_ci.trim()
    if (!qu_kong_bai) return
    const xu_hao = sou_suo_shou_wei_yin_yong.current.next()
    she_zhi_query(qu_kong_bai)
    she_zhi_sou_suo_ye_mian(ye_mian_hao)
    she_zhi_sou_suo_loading(true)
    she_zhi_sou_suo_cuo_wu(undefined)
    if (lu_you.page !== 'search') dao_hang({ page: 'search' })
    const xia_yi_li_shi = [qu_kong_bai, ...zhuang_tai_yin_yong.current.searchHistory.filter((xiang) => xiang !== qu_kong_bai)].slice(0, 15)
    void chi_jiu_hua_she_zhi('searchHistory', xia_yi_li_shi)
    try {
      if (biao_qian === 'songs') {
        const jie_guo = await window.musicPlus.music.search(qu_kong_bai, mu_biao_lai_yuan, ye_mian_hao)
        if (!sou_suo_shou_wei_yin_yong.current.isLatest(xu_hao)) return
        she_zhi_sou_suo_qu_mu_lie_biao(jie_guo.list)
        she_zhi_sou_suo_zong_shu(jie_guo.total)
      } else {
        const jie_guo_2 = await window.musicPlus.music.searchPlaylists(qu_kong_bai, mu_biao_lai_yuan, ye_mian_hao)
        if (!sou_suo_shou_wei_yin_yong.current.isLatest(xu_hao)) return
        she_zhi_sou_suo_ge_dan_lie_biao(jie_guo_2.list)
        she_zhi_sou_suo_zong_shu(jie_guo_2.total)
      }
    } catch (cuo_wu) {
      if (!sou_suo_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_sou_suo_cuo_wu(cleanError(cuo_wu))
    } finally {
      if (sou_suo_shou_wei_yin_yong.current.isLatest(xu_hao)) she_zhi_sou_suo_loading(false)
    }
  }, [dao_hang, chi_jiu_hua_she_zhi, lu_you.page, sou_suo_biao_qian, lai_yuan])

  // 加载「听歌报告」
  const jia_zai_bao_gao = useCallback(async (zhou_qi: ListeningReportPeriod = bao_gao_zhou_qi) => {
    she_zhi_bao_gao_loading(true)
    she_zhi_bao_gao_cuo_wu(undefined)
    try {
      const shu_ju = await window.musicPlus.library.getReport(zhou_qi)
      she_zhi_bao_gao(shu_ju)
    } catch (cuo_wu) {
      she_zhi_bao_gao_cuo_wu(cleanError(cuo_wu))
    } finally {
      she_zhi_bao_gao_loading(false)
    }
  }, [bao_gao_zhou_qi])

  useEffect(() => {
    if (lu_you.page === 'report') void jia_zai_bao_gao(bao_gao_zhou_qi)
  }, [lu_you.page, bao_gao_zhou_qi, jia_zai_bao_gao])

  // 打开在线歌单详情
  const da_kai_zai_xian_ge_dan = useCallback(async (ben_di_biao_shi_6: string, lai_yuan: OnlineMusicSource) => {
    try {
      tui_ge_qu_ti_shi('正在读取歌单详情…', 'info', 1200)
      const shu_ju = await window.musicPlus.music.playlist(lai_yuan, ben_di_biao_shi_6, 1)
      she_zhi_xiang_qing({
        title: shu_ju.info.name || '精选歌单',
        cover: shu_ju.info.cover,
        description: shu_ju.info.desc,
        author: shu_ju.info.author,
        playCount: shu_ju.info.playCount,
        source: sourceName(lai_yuan),
        tracks: shu_ju.list,
      })
    } catch (cuo_wu) {
      tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error')
    }
  }, [tui_ge_qu_ti_shi])

  // 评论、歌手、百科、下载、歌单操作
  const jia_zai_ping_lun = useCallback(async (qu_mu: Track, xuan_xiang: { source: 'wy' | 'tx'; type: 'hot' | 'new'; page: number; refresh?: boolean }) => {
    const xu_hao = ping_lun_shou_wei_yin_yong.current.next()
    she_zhi_ping_lun_loading(true)
    she_zhi_ping_lun_cuo_wu(null)
    if (xuan_xiang.page <= 1) she_zhi_ping_lun_jie_guo(null)
    try {
      const jie_guo = await window.musicPlus.music.comments(qu_mu, xuan_xiang)
      if (!ping_lun_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      if (xuan_xiang.page > 1) {
        she_zhi_ping_lun_jie_guo((shang_yi) => {
          if (!shang_yi || shang_yi.source !== jie_guo.source || shang_yi.type !== jie_guo.type) return jie_guo
          const yi_cun_biao_shi = new Set(shang_yi.list.map((xiang) => xiang.id))
          const xin_zeng = jie_guo.list.filter((xiang) => !yi_cun_biao_shi.has(xiang.id))
          return { ...jie_guo, list: [...shang_yi.list, ...xin_zeng] }
        })
      } else {
        she_zhi_ping_lun_jie_guo(jie_guo)
      }
    } catch (cuo_wu) {
      if (!ping_lun_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      const cuo_wu_xiao_xi = cleanError(cuo_wu)
      she_zhi_ping_lun_cuo_wu(cuo_wu_xiao_xi)
      if (xuan_xiang.page <= 1) {
        she_zhi_ping_lun_jie_guo({ list: [], total: 0, page: xuan_xiang.page, limit: 20, source: xuan_xiang.source, type: xuan_xiang.type, hasMore: false })
      }
      tui_ge_qu_ti_shi(cuo_wu_xiao_xi, 'error')
    } finally {
      if (ping_lun_shou_wei_yin_yong.current.isLatest(xu_hao)) she_zhi_ping_lun_loading(false)
    }
  }, [tui_ge_qu_ti_shi])

  const da_kai_ping_lun = useCallback((qu_mu: Track) => {
    ping_lun_shou_wei_yin_yong.current.next()
    she_zhi_ping_lun_qu_mu(qu_mu)
    she_zhi_ping_lun_jie_guo(null)
    she_zhi_ping_lun_cuo_wu(null)
  }, [])

  const guan_bi_ping_lun = useCallback(() => {
    ping_lun_shou_wei_yin_yong.current.next()
    she_zhi_ping_lun_qu_mu(null)
    she_zhi_ping_lun_cuo_wu(null)
  }, [])

  const chu_fa_jia_zai_ping_lun = useCallback((xuan_xiang: { source: 'wy' | 'tx'; type: 'hot' | 'new'; page: number; refresh?: boolean }) => {
    if (ping_lun_qu_mu) void jia_zai_ping_lun(ping_lun_qu_mu, xuan_xiang)
  }, [ping_lun_qu_mu, jia_zai_ping_lun])

  const da_kai_ge_shou = useCallback(async (ming_cheng: string) => {
    const qing_xi = ming_cheng.split(/[、&/,，]/)[0]?.trim() || ming_cheng.trim()
    if (!qing_xi) return
    const xu_hao = ge_shou_shou_wei_yin_yong.current.next()
    she_zhi_ge_shou_ming_cheng(qing_xi)
    she_zhi_ge_shou_jie_guo(null)
    she_zhi_ge_shou_loading(true)
    try {
      const jie_guo = await window.musicPlus.music.artist(qing_xi, lai_yuan)
      if (!ge_shou_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      she_zhi_ge_shou_jie_guo(jie_guo)
    } catch (cuo_wu) {
      if (!ge_shou_shou_wei_yin_yong.current.isLatest(xu_hao)) return
      tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error')
    } finally {
      if (ge_shou_shou_wei_yin_yong.current.isLatest(xu_hao)) she_zhi_ge_shou_loading(false)
    }
  }, [tui_ge_qu_ti_shi, lai_yuan])


  const qi_dong_xia_zai = useCallback(async (qu_mu: Track) => {
    if (qu_mu.source === 'local') {
      tui_ge_qu_ti_shi('该歌曲已在本地曲库中', 'info')
      return
    }
    try {
      await window.musicPlus.downloads.start(qu_mu, zhuang_tai_yin_yong.current.setting.playQuality)
      tui_ge_qu_ti_shi(`已加入下载队列：《${qu_mu.name}》`, 'success')
    } catch (cuo_wu) {
      tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error')
    }
  }, [tui_ge_qu_ti_shi])

  const chuang_jian_ge_dan = useCallback(async (ming_cheng: string, chu_shi_qu_mu_lie_biao: Track[] = [], feng_mian?: string) => {
    const qu_kong_bai = ming_cheng.trim()
    if (!qu_kong_bai) return
    const ben_di_biao_shi_5 = `list_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    const xia_yi_zi_jian_lie_biao = [...zhuang_tai_yin_yong.current.userList, { id: ben_di_biao_shi_5, name: qu_kong_bai }]
    const xia_yi_ge_dan_ji_he = { ...zhuang_tai_yin_yong.current.lists, [ben_di_biao_shi_5]: chu_shi_qu_mu_lie_biao }
    const xia_yi_feng_mian_biao = feng_mian ? { ...zhuang_tai_yin_yong.current.playlistCovers, [ben_di_biao_shi_5]: feng_mian } : zhuang_tai_yin_yong.current.playlistCovers
    const deletedPlaylistIds = { ...(zhuang_tai_yin_yong.current.deletedPlaylistIds ?? {}) }
    delete deletedPlaylistIds[ben_di_biao_shi_5]
    await chi_jiu_hua_geng_xin({ userList: xia_yi_zi_jian_lie_biao, lists: xia_yi_ge_dan_ji_he, playlistCovers: xia_yi_feng_mian_biao, deletedPlaylistIds })
    tui_ge_qu_ti_shi(`已创建歌单「${qu_kong_bai}」`, 'success')
    return ben_di_biao_shi_5
  }, [chi_jiu_hua_geng_xin, tui_ge_qu_ti_shi])

  const tian_jia_qu_mu_lie_biao_dao_ge_dan = useCallback(async (ge_dan_biao_shi_2: string, qu_mu_lie_biao_dao_tian_jia: Track[]) => {
    const yi_cun = zhuang_tai_yin_yong.current.lists[ge_dan_biao_shi_2] ?? []
    const yi_cun_jian_ji = new Set(yi_cun.map((xiang) => `${xiang.source}:${xiang.id}`))
    const xin_zeng = qu_mu_lie_biao_dao_tian_jia.filter((qu_mu) => !yi_cun_jian_ji.has(`${qu_mu.source}:${qu_mu.id}`))
    if (!xin_zeng.length) {
      tui_ge_qu_ti_shi('歌曲已在该歌单中', 'info')
      return
    }
    await chi_jiu_hua_she_zhi('lists', { ...zhuang_tai_yin_yong.current.lists, [ge_dan_biao_shi_2]: [...xin_zeng, ...yi_cun] })
    const mu_biao_ming_cheng = ge_dan_biao_shi_2 === 'love' ? '我喜欢的音乐' : (zhuang_tai_yin_yong.current.userList.find((yong_hu_ge_dan) => yong_hu_ge_dan.id === ge_dan_biao_shi_2)?.name ?? '歌单')
    tui_ge_qu_ti_shi(`已添加 ${xin_zeng.length} 首歌曲到「${mu_biao_ming_cheng}」`, 'success')
  }, [chi_jiu_hua_she_zhi, tui_ge_qu_ti_shi])

  // 侧边栏数据
  const ce_bian_lan_ge_dan_lie_biao = useMemo(
    () => zhuang_tai.userList.map((xiang) => ({
      id: xiang.id,
      name: xiang.name,
      cover: zhuang_tai.playlistCovers[xiang.id] || zhuang_tai.lists[xiang.id]?.[0]?.img,
      count: zhuang_tai.lists[xiang.id]?.length ?? 0,
    })),
    [zhuang_tai.lists, zhuang_tai.playlistCovers, zhuang_tai.userList],
  )

  const yi_xuan_yin_yuan = useMemo(
    () => yin_yuan_lie_biao.find((yin_yuan) => yin_yuan.id === zhuang_tai.selectedApiId) ?? yin_yuan_lie_biao.find((yin_yuan) => yin_yuan.enabled !== false) ?? null,
    [yin_yuan_lie_biao, zhuang_tai.selectedApiId],
  )

  // 当前播放列表页上下文
  const huo_yue_ge_dan_biao_shi = lu_you.page === 'love' ? (lu_you.playlistId || 'love') : null
  const huo_yue_ge_dan_yuan_shu_ju = huo_yue_ge_dan_biao_shi === 'love'
    ? { id: 'love', name: '我喜欢的音乐', cover: zhuang_tai.playlistCovers.love || zhuang_tai.lists.love?.[0]?.img, description: '你点亮红心收藏的所有单曲' }
    : huo_yue_ge_dan_biao_shi
      ? {
          id: huo_yue_ge_dan_biao_shi,
          name: zhuang_tai.userList.find((xiang) => xiang.id === huo_yue_ge_dan_biao_shi)?.name ?? '我的歌单',
          cover: zhuang_tai.playlistCovers[huo_yue_ge_dan_biao_shi] || zhuang_tai.lists[huo_yue_ge_dan_biao_shi]?.[0]?.img,
          description: `共 ${(zhuang_tai.lists[huo_yue_ge_dan_biao_shi] ?? []).length} 首歌曲`,
        }
      : null

  const dang_qian_zhang_hao_ming_cheng = zhuang_tai.accountSession?.user?.displayName || zhuang_tai.accountSession?.user?.username
  const ce_bian_lan_huo_yue_ye_mian: SidebarPage = lu_you.page === 'search' ? 'recommend' : (lu_you.playlistId && lu_you.playlistId !== 'love' ? 'discover' : lu_you.page)
  const shui_mian_ding_shi_qi_biao_qian = shui_mian_hou_dang_qian ? '播完当前歌曲' : shui_mian_remaining_miao ? `${Math.ceil(shui_mian_remaining_miao / 60)} 分钟` : '未开启'

  // 渲染双 <audio> 槽位的通用事件处理
  const gou_jian_yin_pin_chu_li_qi = (cao_wei: 0 | 1) => ({
    onTimeUpdate: (shi_jian: React.SyntheticEvent<HTMLAudioElement>) => {
      if (!bo_fang_shou_wei_yin_yong.current.canAcceptSlotEvent(cao_wei)) return
      const yin_pin = shi_jian.currentTarget
      setPlaybackTime(
        yin_pin.currentTime,
        Number.isFinite(yin_pin.duration) ? yin_pin.duration : getPlaybackSnapshot().duration,
        yin_pin.buffered.length > 0 ? yin_pin.buffered.end(yin_pin.buffered.length - 1) : 0,
      )
      const xin_xi = bo_fang_qi_dong_xin_xi_yin_yong.current
      if (xin_xi && dang_qian_qu_mu_yin_yong.current && tong_yi_qu_mu(xin_xi.track, dang_qian_qu_mu_yin_yong.current)) {
        Object.assign(xin_xi, sampleListeningClock(xin_xi, yin_pin.currentTime, performance.now(), yin_pin.playbackRate, !yin_pin.paused && !yin_pin.seeking))
      }
    },
    onLoadedMetadata: (shi_jian: React.SyntheticEvent<HTMLAudioElement>) => {
      if (!bo_fang_shou_wei_yin_yong.current.canAcceptSlotEvent(cao_wei)) return
      const yin_pin = shi_jian.currentTarget
      setPlaybackTime(yin_pin.currentTime, Number.isFinite(yin_pin.duration) ? yin_pin.duration : 0, yin_pin.buffered.length > 0 ? yin_pin.buffered.end(yin_pin.buffered.length - 1) : 0)
    },
    onDurationChange: (shi_jian: React.SyntheticEvent<HTMLAudioElement>) => {
      if (!bo_fang_shou_wei_yin_yong.current.canAcceptSlotEvent(cao_wei)) return
      const yin_pin = shi_jian.currentTarget
      setPlaybackTime(yin_pin.currentTime, Number.isFinite(yin_pin.duration) ? yin_pin.duration : 0, yin_pin.buffered.length > 0 ? yin_pin.buffered.end(yin_pin.buffered.length - 1) : 0)
    },
    onEnded: () => {
      if (!bo_fang_shou_wei_yin_yong.current.canAcceptSlotEvent(cao_wei)) return
      const qu_mu = dang_qian_qu_mu_yin_yong.current
      const xin_xi = bo_fang_qi_dong_xin_xi_yin_yong.current
      const yin_pin = yin_pin_shuang_cao_yin_yong.current[cao_wei]
      const zong_shu = yin_pin?.duration || jie_xi_shi_chang(qu_mu?.interval)
      const yi_jing_guo = xin_xi?.listenedSeconds ?? 0
      const yi_ting_miao_shu = xin_xi ? getHeardSeconds(xin_xi) : 0
      if (qu_mu && zong_shu > 0 && yi_ting_miao_shu / zong_shu >= 0.8) void window.musicPlus.library.recordRecommendationFeedback({ type: 'complete', track: qu_mu, elapsedSeconds: yi_jing_guo, durationSeconds: zong_shu })
      jie_suan_ting_ge_shi_jian()
      bo_fang_bu_chang(1, true)
    },
    onCanPlay: (shi_jian: React.SyntheticEvent<HTMLAudioElement>) => {
      const bei_cao = bei_cao_yi_zhun_bei_yin_yong.current
      if (bei_cao && bei_cao.slot === cao_wei) {
        const yin_pin = shi_jian.currentTarget
        if (isStandbyAudioReady(yin_pin, bei_cao.resolved.url)) {
          bei_cao.ready = true
        }
      }
    },
    onPlaying: (shi_jian: React.SyntheticEvent<HTMLAudioElement>) => {
      if (!bo_fang_shou_wei_yin_yong.current.canAcceptSlotEvent(cao_wei)) return
      const yin_pin = shi_jian.currentTarget
      const xin_xi = bo_fang_qi_dong_xin_xi_yin_yong.current
      if (xin_xi) Object.assign(xin_xi, resetListeningClock(xin_xi, yin_pin.currentTime, performance.now()))
      const zhui_zong = ttfs_zhui_zong_yin_yong.current
      if (zhui_zong && !zhui_zong.loggedPlaying && zhui_zong.seq === bo_fang_shou_wei_yin_yong.current.seq) {
        zhui_zong.loggedPlaying = true
        const playingMs = performance.now() - zhui_zong.clickedAt
        console.info(
          `[TTFS:playing] playingMs=${playingMs.toFixed(1)} slotSwap=${zhui_zong.slotSwap} canPlayReady=${zhui_zong.canPlayReady} resolveMs=${zhui_zong.resolveMs} cacheSource=${zhui_zong.cacheSource ?? 'network'} track=${zhui_zong.trackName}`,
        )
      }
    },
    onSeeking: () => {
      if (!bo_fang_shou_wei_yin_yong.current.canAcceptSlotEvent(cao_wei)) return
      const xin_xi = bo_fang_qi_dong_xin_xi_yin_yong.current
      if (xin_xi) Object.assign(xin_xi, resetListeningClock(xin_xi, Number.NaN, Number.NaN))
    },
    onSeeked: (shi_jian: React.SyntheticEvent<HTMLAudioElement>) => {
      if (!bo_fang_shou_wei_yin_yong.current.canAcceptSlotEvent(cao_wei)) return
      const yin_pin = shi_jian.currentTarget
      const xin_xi = bo_fang_qi_dong_xin_xi_yin_yong.current
      if (xin_xi) Object.assign(xin_xi, resetListeningClock(xin_xi, yin_pin.currentTime, performance.now()))
    },
    onRateChange: (shi_jian: React.SyntheticEvent<HTMLAudioElement>) => {
      if (!bo_fang_shou_wei_yin_yong.current.canAcceptSlotEvent(cao_wei)) return
      const yin_pin = shi_jian.currentTarget
      const xin_xi = bo_fang_qi_dong_xin_xi_yin_yong.current
      if (xin_xi) Object.assign(xin_xi, resetListeningClock(xin_xi, yin_pin.currentTime, performance.now()))
    },
    onError: () => {
      if (!bo_fang_shou_wei_yin_yong.current.canAcceptSlotEvent(cao_wei) || !dang_qian_qu_mu_yin_yong.current) return
      const zheng_zai_qi_bo_hui_fu = qi_bo_zhong_xu_hao_yin_yong.current === bo_fang_shou_wei_yin_yong.current.seq
      bo_fang_shou_wei_yin_yong.current.unbindAll()
      she_zhi_shi_fou_bo_fang_zhong(false)
      if (!zheng_zai_qi_bo_hui_fu) {
        tui_ge_qu_ti_shi('音频流播放中断，可尝试重新播放或切换音源', 'error')
      }
    },
  })

  // 音频事件处理器只在真正依赖变化时重建，避免每次播放进度更新都替换两个 audio 节点的监听器。
  const yin_pin_chu_li_qi = useMemo(() => ({
    0: gou_jian_yin_pin_chu_li_qi(0),
    1: gou_jian_yin_pin_chu_li_qi(1),
  }), [jie_suan_ting_ge_shi_jian, bo_fang_bu_chang, tui_ge_qu_ti_shi])

  // 封面动态氛围主色提取（仅在切歌或开关变化时异步执行一次，绝不高频重渲染）
  useEffect(() => {
    const gen_yuan_su = document.documentElement
    if (!qi_yong_yin_pin_lv_dong || dong_xiao_deng_ji === 'minimal' || !dang_qian_qu_mu?.img) {
      gen_yuan_su.style.removeProperty('--aura-rgb')
      return
    }
    let reng_ran_you_xiao = true
    void (async () => {
      try {
        const dai_li_di_zhi = await dai_li_image(dang_qian_qu_mu.img || '').catch(() => dang_qian_qu_mu.img || '')
        const zhu_se = await extractDominantHue(dai_li_di_zhi, '')
        const rgb_wen_ben = zhu_se ? jie_xi_hex_dao_rgb_wen_ben(zhu_se) : null
        if (reng_ran_you_xiao) {
          if (rgb_wen_ben) gen_yuan_su.style.setProperty('--aura-rgb', rgb_wen_ben)
          else gen_yuan_su.style.removeProperty('--aura-rgb')
        }
      } catch {
        if (reng_ran_you_xiao) gen_yuan_su.style.removeProperty('--aura-rgb')
      }
    })()
    return () => {
      reng_ran_you_xiao = false
    }
  }, [dang_qian_qu_mu?.img, dai_li_image, qi_yong_yin_pin_lv_dong, dong_xiao_deng_ji, zhuang_tai.theme])

  const ye_mian_zhuan_chang_jian = xiang_qing
    ? `detail:${xiang_qing.title}`
    : `${lu_you.page}:${'playlistId' in lu_you ? (lu_you.playlistId ?? '') : ''}:${'libraryTab' in lu_you ? (lu_you.libraryTab ?? '') : ''}`

  return (
    <div className={`app-frame ${xian_shi_chen_jin ? 'immersive-active' : ''}`}>
      {qi_yong_yin_pin_lv_dong && <div className="app-ambient-aura" aria-hidden="true" />}
      {/* 双 <audio> 槽位（带 crossOrigin="anonymous" 支持 Web Audio 真实 FFT 频谱与 12ms 秒切） */}
      <audio ref={(yuan_su) => { yin_pin_shuang_cao_yin_yong.current[0] = yuan_su }} crossOrigin="anonymous" preload="auto" {...yin_pin_chu_li_qi[0]} />
      <audio ref={(yuan_su) => { yin_pin_shuang_cao_yin_yong.current[1] = yuan_su }} crossOrigin="anonymous" preload="auto" {...yin_pin_chu_li_qi[1]} />

      <Sidebar
        playing={shi_fou_bo_fang_zhong}
        page={ce_bian_lan_huo_yue_ye_mian}
        onNavigate={(mu_biao) => {
          if (mu_biao === 'recent') dao_hang({ page: 'library', libraryTab: 'recent' })
          else if (mu_biao === 'library') dao_hang({ page: 'library', libraryTab: 'local' })
          else if (mu_biao === 'love') dao_hang({ page: 'love', playlistId: 'love' })
          else dao_hang({ page: mu_biao })
        }}
        playlists={ce_bian_lan_ge_dan_lie_biao}
        selectedPlaylistId={huo_yue_ge_dan_biao_shi && huo_yue_ge_dan_biao_shi !== 'love' ? huo_yue_ge_dan_biao_shi : undefined}
        onSelectPlaylist={(ben_di_biao_shi_4) => dao_hang({ page: 'love', playlistId: ben_di_biao_shi_4 })}
        onCreatePlaylist={() => { she_zhi_modal_shu_ru(''); she_zhi_dialog_modal({ type: 'createPlaylist' }) }}
        onImportPlaylist={() => { she_zhi_dao_ru_jie_guo(null); she_zhi_dao_ru_da_kai(true) }}
        proxyImage={dai_li_image}
        currentTrack={dang_qian_qu_mu}
      />

      <div className="app-main">
        <TopBar
          query={ben_di_query}
          onQueryChange={she_zhi_query}
          onSearch={(zhi) => void zhi_xing_sou_suo(zhi, lai_yuan, sou_suo_biao_qian, 1)}
          searchHistory={zhuang_tai.searchHistory}
          onClearHistory={() => { void chi_jiu_hua_she_zhi('searchHistory', []); tui_ge_qu_ti_shi('已清空搜索历史', 'info') }}
          hotSearches={hot_searches}
          suggestions={ben_di_suggestions}
           cachedSearchTerms={yi_huan_cun_sou_suo_ci_tiao}
          source={lai_yuan}
          onSourceChange={(lai_yuan) => {
            she_zhi_lai_yuan(lai_yuan)
            if (lu_you.page === 'search' && ben_di_query.trim()) void zhi_xing_sou_suo(ben_di_query, lai_yuan, sou_suo_biao_qian, 1)
          }}
          apiStatus={yi_xuan_yin_yuan}
          onBack={tiao_zhuan_hou_tui}
          onForward={tiao_zhuan_qian_jin}
          canBack={Boolean(xiang_qing) || nav_li_shi.index > 0}
          canForward={!xiang_qing && nav_li_shi.index < nav_li_shi.stack.length - 1}
          theme={zhuang_tai.theme}
          onThemeChange={(zhu_ti) => { void chi_jiu_hua_she_zhi('theme', zhu_ti); tui_ge_qu_ti_shi(`已切换至「${zhu_ti_zhong_wen_biao[zhu_ti] ?? zhu_ti}」主题`, 'info', 1600) }}
          accountLabel={dang_qian_zhang_hao_ming_cheng || '登录 / 同步'}
          onAccountClick={() => dao_hang({ page: 'account' })}
          onSettingsClick={() => dao_hang({ page: 'settings' })}
          onSourceStatusClick={() => dao_hang({ page: 'apis' })}
          onMinimize={() => void window.musicPlus.window.minimize()}
          onToggleMaximize={() => void window.musicPlus.window.toggleMaximize().then(she_zhi_maximized)}
          onClose={() => void window.musicPlus.window.close()}
          maximized={ben_di_maximized}
        />

        <main className="app-content">
          <div className="page-stage-enter" key={ye_mian_zhuan_chang_jian}>
          {xiang_qing ? (
            <DetailView
              title={xiang_qing.title}
              cover={xiang_qing.cover}
              description={xiang_qing.description}
              author={xiang_qing.author}
              playCount={xiang_qing.playCount}
              source={xiang_qing.source}
              tracks={xiang_qing.tracks}
              playing={dang_qian_qu_mu}
              isPlaying={shi_fou_bo_fang_zhong}
              isFavorite={shi_fou_qu_mu_shou_cang}
              onBack={() => she_zhi_xiang_qing(null)}
              onPlayAll={() => xiang_qing.tracks.length && void bo_fang_qu_mu(xiang_qing.tracks[0], xiang_qing.tracks)}
              onPlay={(qu_mu) => void bo_fang_qu_mu(qu_mu, xiang_qing.tracks)}
              onPrefetch={yu_re_qu_mu}
              onVisibleTracksChange={yu_re_ke_jian_qu_mu}
              onFavorite={(qu_mu) => void qie_huan_shou_cang(qu_mu)}
              onFavoritePlaylist={() => void chuang_jian_ge_dan(xiang_qing.title, xiang_qing.tracks, xiang_qing.cover)}
              onDownload={(qu_mu) => void qi_dong_xia_zai(qu_mu)}
              onComments={da_kai_ping_lun}
              onArtistClick={(ge_shou) => void da_kai_ge_shou(ge_shou)}
              onMore={(qu_mu) => she_zhi_ge_qu_xin_xi_qu_mu(qu_mu)}
              onAdd={(lie_biao_shi, qu_mu) => void tian_jia_qu_mu_lie_biao_dao_ge_dan(lie_biao_shi, [qu_mu])}
              lists={zhuang_tai.userList.map((xiang) => ({ id: xiang.id, name: xiang.name }))}
              onProxyImage={dai_li_image}
            />
          ) : lu_you.page === 'recommend' ? (
            <RecommendPage
              heroMode={zhuang_tai.setting.recommendHeroMode ?? 'coverflow'}
              onHeroModeChange={(mo_shi) => void geng_xin_she_zhi({ recommendHeroMode: mo_shi })}
              enable3DEffects={qi_yong_3d_xiao_guo}
              source={lai_yuan}
              recommendationMode={dang_qian_tui_jian_mo_shi}
              onRecommendationModeChange={(mo_shi) => void qie_huan_tui_jian_mo_shi(mo_shi)}
              result={tui_jian}
              loading={tui_jian_loading}
              error={tui_jian_cuo_wu}
              playing={dang_qian_qu_mu}
              isPlaying={shi_fou_bo_fang_zhong}
              favoriteTracks={zhuang_tai.lists.love ?? []}
              isFavorite={shi_fou_qu_mu_shou_cang}
              onSourceChange={she_zhi_lai_yuan}
               onRefresh={(shua_xin) => void jia_zai_tui_jian(lai_yuan, shua_xin)}
              onPlay={(qu_mu, lie_biao) => void bo_fang_qu_mu(qu_mu, lie_biao ?? tui_jian?.songs)}
               onStartFM={() => void qi_dong_si_ren_man_you()}
               fmMode={man_you_mo_shi}
              onPlayLove={() => {
                const xi_huan = zhuang_tai.lists.love ?? []
                if (xi_huan.length) void bo_fang_qu_mu(xi_huan[0], xi_huan)
                else dao_hang({ page: 'love', playlistId: 'love' })
              }}
              onOpenPlaylist={(ben_di_biao_shi_3, lai_yuan) => void da_kai_zai_xian_ge_dan(ben_di_biao_shi_3, lai_yuan)}
               onPrefetchDetail={(ben_di_biao_shi_2, lai_yuan) => yu_re_xiang_qing(lai_yuan, 'playlist', ben_di_biao_shi_2)}
              onOpenReport={() => dao_hang({ page: 'report' })}
              onPrefetch={yu_re_qu_mu}
              onVisibleTracksChange={yu_re_ke_jian_qu_mu}
              onFavorite={(qu_mu) => void qie_huan_shou_cang(qu_mu)}
              onDownload={(qu_mu) => void qi_dong_xia_zai(qu_mu)}
              onComments={da_kai_ping_lun}
              onArtistClick={(ge_shou) => void da_kai_ge_shou(ge_shou)}
              onMore={(qu_mu) => she_zhi_ge_qu_xin_xi_qu_mu(qu_mu)}
               onDislike={chu_li_dislike}
              proxyImage={dai_li_image}
            />
          ) : lu_you.page === 'discover' ? (
            <DiscoverPage
              source={lai_yuan}
              list={ge_dan_lie_biao}
              sortList={pai_xu_lie_biao}
              selectedSort={yi_xuan_pai_xu}
              selectedTag={yi_xuan_biao_qian}
              hotTags={hot_tags}
              tags={biao_qian_groups}
              loading={fa_xian_loading}
              error={fa_xian_cuo_wu}
              hasMore={ge_dan_lie_biao.length < fa_xian_zong_shu}
              onSourceChange={she_zhi_lai_yuan}
              onSortChange={(pai_xu_biao_shi) => {
                she_zhi_yi_xuan_pai_xu(pai_xu_biao_shi)
                void jia_zai_fa_xian(lai_yuan, pai_xu_biao_shi, yi_xuan_biao_qian, 1, false)
              }}
              onTagChange={(biao_qian_biao_shi) => {
                she_zhi_yi_xuan_biao_qian(biao_qian_biao_shi || undefined)
                void jia_zai_fa_xian(lai_yuan, yi_xuan_pai_xu, biao_qian_biao_shi || undefined, 1, false)
              }}
              onOpen={(ben_di_pl) => void da_kai_zai_xian_ge_dan(ben_di_pl.id, ben_di_pl.source)}
               onPrefetchDetail={(ben_di_pl) => yu_re_xiang_qing(ben_di_pl.source, 'playlist', ben_di_pl.id)}
              onRetry={() => void jia_zai_fa_xian(lai_yuan, yi_xuan_pai_xu, yi_xuan_biao_qian, 1, false)}
              onLoadMore={() => void jia_zai_fa_xian(lai_yuan, yi_xuan_pai_xu, yi_xuan_biao_qian, fa_xian_ye_mian + 1, true)}
              proxyImage={dai_li_image}
            />
          ) : lu_you.page === 'charts' ? (
            <ChartsPage
              source={lai_yuan}
              charts={bang_dan_lie_biao}
              selectedChart={yi_xuan_bang_dan}
              tracks={bang_dan_qu_mu_lie_biao}
              loading={bang_dan_lie_biao_loading}
              error={bang_dan_lie_biao_cuo_wu}
              playing={dang_qian_qu_mu}
              isPlaying={shi_fou_bo_fang_zhong}
              isFavorite={shi_fou_qu_mu_shou_cang}
              onSourceChange={she_zhi_lai_yuan}
              onSelectChart={(bang_dan) => void xuan_ze_bang_dan(bang_dan)}
               onPrefetchDetail={(bang_dan) => yu_re_xiang_qing(bang_dan.source, 'chart', bang_dan.bangid)}
              onRefresh={() => void jia_zai_bang_dan_lie_biao(lai_yuan)}
              onPlayAll={() => bang_dan_qu_mu_lie_biao.length && void bo_fang_qu_mu(bang_dan_qu_mu_lie_biao[0], bang_dan_qu_mu_lie_biao)}
              onPlay={(qu_mu) => void bo_fang_qu_mu(qu_mu, bang_dan_qu_mu_lie_biao)}
              onPrefetch={yu_re_qu_mu}
              onVisibleTracksChange={yu_re_ke_jian_qu_mu}
              onFavorite={(qu_mu) => void qie_huan_shou_cang(qu_mu)}
              onDownload={(qu_mu) => void qi_dong_xia_zai(qu_mu)}
              onComments={da_kai_ping_lun}
              onArtistClick={(ge_shou) => void da_kai_ge_shou(ge_shou)}
              onMore={(qu_mu) => she_zhi_ge_qu_xin_xi_qu_mu(qu_mu)}
              proxyImage={dai_li_image}
            />
          ) : lu_you.page === 'search' ? (
            <SearchPage
              keyword={ben_di_query}
              source={lai_yuan}
              tab={sou_suo_biao_qian}
              tracks={sou_suo_qu_mu_lie_biao}
              playlists={sou_suo_ge_dan_lie_biao}
              total={sou_suo_zong_shu}
              page={sou_suo_ye_mian}
              limit={30}
              loading={sou_suo_loading}
              error={sou_suo_cuo_wu}
              playing={dang_qian_qu_mu}
              isPlaying={shi_fou_bo_fang_zhong}
              onKeywordChange={she_zhi_query}
              onSearch={() => void zhi_xing_sou_suo(ben_di_query, lai_yuan, sou_suo_biao_qian, 1)}
              onSourceChange={(lai_yuan) => {
                she_zhi_lai_yuan(lai_yuan)
                void zhi_xing_sou_suo(ben_di_query, lai_yuan, sou_suo_biao_qian, 1)
              }}
              onTabChange={(biao_qian) => {
                she_zhi_sou_suo_biao_qian(biao_qian)
                void zhi_xing_sou_suo(ben_di_query, lai_yuan, biao_qian, 1)
              }}
              onPageChange={(ye_mian_hao) => void zhi_xing_sou_suo(ben_di_query, lai_yuan, sou_suo_biao_qian, ye_mian_hao)}
              onPlay={(qu_mu) => void bo_fang_qu_mu(qu_mu, sou_suo_qu_mu_lie_biao)}
              onOpenPlaylist={(ben_di_pl) => void da_kai_zai_xian_ge_dan(ben_di_pl.id, ben_di_pl.source)}
              proxyImage={dai_li_image}
              isFavorite={shi_fou_qu_mu_shou_cang}
              onPrefetch={yu_re_qu_mu}
              onVisibleTracksChange={yu_re_ke_jian_qu_mu}
              onFavorite={(qu_mu) => void qie_huan_shou_cang(qu_mu)}
              onDownload={(qu_mu) => void qi_dong_xia_zai(qu_mu)}
              onComments={da_kai_ping_lun}
              onArtistClick={(ge_shou) => void da_kai_ge_shou(ge_shou)}
              onMore={(qu_mu) => she_zhi_ge_qu_xin_xi_qu_mu(qu_mu)}
            />
          ) : lu_you.page === 'report' ? (
            <ReportPage
              period={bao_gao_zhou_qi}
              report={bao_gao}
              loading={bao_gao_loading}
              error={bao_gao_cuo_wu}
              statsEnabled={zhuang_tai.setting.listeningStatsEnabled !== false}
              onPeriodChange={she_zhi_bao_gao_zhou_qi}
              onRefresh={() => void jia_zai_bao_gao(bao_gao_zhou_qi)}
              onClear={() => {
                void window.musicPlus.library.clearHistory().then(() => {
                  tui_ge_qu_ti_shi('已清空本地听歌统计记录', 'success')
                  void jia_zai_bao_gao(bao_gao_zhou_qi)
                })
              }}
              onStatsEnabledChange={(qi_yong) => void geng_xin_she_zhi({ listeningStatsEnabled: qi_yong })}
            />
          ) : lu_you.page === 'love' && huo_yue_ge_dan_yuan_shu_ju ? (
            <PlaylistPage
              playlistId={huo_yue_ge_dan_yuan_shu_ju.id}
              title={huo_yue_ge_dan_yuan_shu_ju.name}
              cover={huo_yue_ge_dan_yuan_shu_ju.cover}
              description={huo_yue_ge_dan_yuan_shu_ju.description}
              tracks={zhuang_tai.lists[huo_yue_ge_dan_yuan_shu_ju.id] ?? []}
              selectedIds={yi_xuan_qu_mu_ids}
              playing={dang_qian_qu_mu}
              isPlaying={shi_fou_bo_fang_zhong}
              filter={ge_dan_shai_xuan}
              sort={ge_dan_pai_xu}
              onFilterChange={she_zhi_ge_dan_shai_xuan}
              onSortChange={she_zhi_ge_dan_pai_xu}
              onPlayAll={() => {
                const lie_biao = zhuang_tai.lists[huo_yue_ge_dan_yuan_shu_ju.id] ?? []
                if (lie_biao.length) void bo_fang_qu_mu(lie_biao[0], lie_biao)
              }}
              onPlay={(qu_mu) => void bo_fang_qu_mu(qu_mu, zhuang_tai.lists[huo_yue_ge_dan_yuan_shu_ju.id] ?? [])}
              onSelect={(qu_mu, yi_xuan) => {
                she_zhi_yi_xuan_qu_mu_ids((shang_yi) => (yi_xuan ? [...new Set([...shang_yi, qu_mu.id])] : shang_yi.filter((ben_di_biao_shi) => ben_di_biao_shi !== qu_mu.id)))
              }}
              onBatchPlay={() => {
                const yi_xuan = (zhuang_tai.lists[huo_yue_ge_dan_yuan_shu_ju.id] ?? []).filter((qu_mu_xiang) => yi_xuan_qu_mu_ids.includes(qu_mu_xiang.id))
                if (yi_xuan.length) void bo_fang_qu_mu(yi_xuan[0], yi_xuan)
              }}
              onBatchAdd={() => {
                const yi_xuan = (zhuang_tai.lists[huo_yue_ge_dan_yuan_shu_ju.id] ?? []).filter((qu_mu_xiang) => yi_xuan_qu_mu_ids.includes(qu_mu_xiang.id))
                if (yi_xuan.length) she_zhi_picker_pi_liang_qu_mu_lie_biao(yi_xuan)
              }}
              onBatchRemove={() => {
                const lie_biao = zhuang_tai.lists[huo_yue_ge_dan_yuan_shu_ju.id] ?? []
                const xia_yi_lie_biao = lie_biao.filter((qu_mu_xiang) => !yi_xuan_qu_mu_ids.includes(qu_mu_xiang.id))
                void chi_jiu_hua_she_zhi('lists', { ...zhuang_tai.lists, [huo_yue_ge_dan_yuan_shu_ju.id]: xia_yi_lie_biao }).then(() => {
                  she_zhi_yi_xuan_qu_mu_ids([])
                  tui_ge_qu_ti_shi(`已批量移除 ${lie_biao.length - xia_yi_lie_biao.length} 首歌曲`, 'success')
                })
              }}
              onRemove={(qu_mu) => {
                const lie_biao = zhuang_tai.lists[huo_yue_ge_dan_yuan_shu_ju.id] ?? []
                void chi_jiu_hua_she_zhi('lists', { ...zhuang_tai.lists, [huo_yue_ge_dan_yuan_shu_ju.id]: lie_biao.filter((qu_mu_xiang) => !tong_yi_qu_mu(qu_mu_xiang, qu_mu)) }).then(() => {
                  tui_ge_qu_ti_shi(`已从歌单移除《${qu_mu.name}》`, 'info')
                })
              }}
              onFavorite={(qu_mu) => void qie_huan_shou_cang(qu_mu)}
              isFavorite={shi_fou_qu_mu_shou_cang}
              onPrefetch={yu_re_qu_mu}
              onVisibleTracksChange={yu_re_ke_jian_qu_mu}
              onDownload={(qu_mu) => void qi_dong_xia_zai(qu_mu)}
              onComments={da_kai_ping_lun}
              onArtistClick={(ge_shou) => void da_kai_ge_shou(ge_shou)}
              onSongInfo={(qu_mu) => she_zhi_ge_qu_xin_xi_qu_mu(qu_mu)}
              onImport={() => { she_zhi_dao_ru_jie_guo(null); she_zhi_dao_ru_da_kai(true) }}
              onBackupExport={() => void window.musicPlus.dialog.exportBackup().then((jie_guo) => { if (jie_guo.ok) tui_ge_qu_ti_shi('备份导出成功', 'success') })}
              onBackupImport={() => void window.musicPlus.dialog.importBackup().then(async (jie_guo) => {
                if (jie_guo.ok) {
                  she_zhi_zhuang_tai(he_bing_zhuang_tai(await window.musicPlus.state.get()))
                  tui_ge_qu_ti_shi(`已导入 ${jie_guo.importedPlaylists} 个歌单、${jie_guo.importedTracks} 首歌曲`, 'success')
                }
              })}
              onRename={huo_yue_ge_dan_yuan_shu_ju.id !== 'love' ? () => {
                she_zhi_modal_shu_ru(huo_yue_ge_dan_yuan_shu_ju.name)
                she_zhi_dialog_modal({ type: 'renamePlaylist', id: huo_yue_ge_dan_yuan_shu_ju.id, value: huo_yue_ge_dan_yuan_shu_ju.name })
              } : undefined}
              onDelete={huo_yue_ge_dan_yuan_shu_ju.id !== 'love' ? () => {
                she_zhi_dialog_modal({ type: 'deletePlaylist', id: huo_yue_ge_dan_yuan_shu_ju.id, name: huo_yue_ge_dan_yuan_shu_ju.name })
              } : undefined}
              onUploadCover={() => void window.musicPlus.dialog.openImage().then((jie_guo) => {
                if (!jie_guo) return
                void chi_jiu_hua_she_zhi('playlistCovers', { ...zhuang_tai.playlistCovers, [huo_yue_ge_dan_yuan_shu_ju.id]: jie_guo.dataUrl })
                tui_ge_qu_ti_shi('已更新歌单封面', 'success')
              }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
              onRestoreCover={() => {
                const xia_yi_feng_mian_biao = { ...zhuang_tai.playlistCovers }
                delete xia_yi_feng_mian_biao[huo_yue_ge_dan_yuan_shu_ju.id]
                void chi_jiu_hua_she_zhi('playlistCovers', xia_yi_feng_mian_biao)
                tui_ge_qu_ti_shi('已恢复默认首曲封面', 'info')
              }}
              proxyImage={dai_li_image}
            />
          ) : lu_you.page === 'library' || lu_you.page === 'recent' ? (
            <LibraryPage
              tab={lu_you.page === 'recent' ? 'recent' : (lu_you.libraryTab ?? 'local')}
              recentTracks={zhuang_tai.recentTracks}
              localTracks={zhuang_tai.localTracks}
              downloads={zhuang_tai.downloads ?? []}
              playing={dang_qian_qu_mu}
              isPlaying={shi_fou_bo_fang_zhong}
              onTabChange={(biao_qian) => dao_hang({ page: 'library', libraryTab: biao_qian })}
              onClearRecent={() => she_zhi_dialog_modal({ type: 'clearRecent' })}
              onImportLocal={() => void window.musicPlus.local.importFiles().then((qu_mu_lie_biao) => {
                she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, localTracks: qu_mu_lie_biao }))
                tui_ge_qu_ti_shi(`本地曲库共 ${qu_mu_lie_biao.length} 首`, 'success')
              }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
              onRemoveLocal={(qu_mu) => void window.musicPlus.local.removeTrack(qu_mu.id).then((qu_mu_lie_biao) => {
                she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, localTracks: qu_mu_lie_biao }))
                tui_ge_qu_ti_shi(`已移除本地曲目《${qu_mu.name}》`, 'info')
              })}
              onPlay={(qu_mu) => {
                const huo_yue_biao_qian = lu_you.page === 'recent' ? 'recent' : (lu_you.libraryTab ?? 'local')
                const lie_biao = huo_yue_biao_qian === 'recent' ? zhuang_tai.recentTracks : zhuang_tai.localTracks
                void bo_fang_qu_mu(qu_mu, lie_biao.length ? lie_biao : [qu_mu])
              }}
              onSelectDownloadDir={() => void window.musicPlus.downloads.selectDir().then((mu_lu) => {
                if (mu_lu) {
                  she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, setting: { ...shang_yi.setting, downloadDir: mu_lu } }))
                  tui_ge_qu_ti_shi(`下载目录已更新：${mu_lu}`, 'success')
                }
              })}
              onCancelDownload={(ji_lu) => void window.musicPlus.downloads.cancel(ji_lu.id).then((lie_biao) => {
                she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, downloads: lie_biao }))
                tui_ge_qu_ti_shi('已取消下载任务', 'info')
              })}
              onRemoveDownload={(ji_lu, shan_chu_wen_jian) => void window.musicPlus.downloads.remove(ji_lu.id, shan_chu_wen_jian).then((lie_biao) => {
                she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, downloads: lie_biao }))
                tui_ge_qu_ti_shi('已删除下载记录', 'info')
              })}
              onRetryDownload={(ji_lu) => void window.musicPlus.downloads.retry(ji_lu.id).then(async () => {
                const lie_biao = await window.musicPlus.downloads.list()
                she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, downloads: lie_biao }))
                tui_ge_qu_ti_shi('已重新开始下载', 'success')
              }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
              onOpenDownload={(ji_lu) => {
                if (ji_lu.status === 'completed' && ji_lu.filePath) {
                  const shi_windows_lu_jing = (lu_jing: string) => /^[a-zA-Z]:[\\/]/.test(lu_jing) || /^\\\\/.test(lu_jing)
                  const gui_fan_lu_jing = (lu_jing: string) => {
                    const tong_yi_xie_gang = lu_jing.trim().replace(/\\/g, '/').replace(/\/+/g, '/')
                    return shi_windows_lu_jing(lu_jing) ? tong_yi_xie_gang.toLowerCase() : tong_yi_xie_gang
                  }
                  const mu_biao_lu_jing = gui_fan_lu_jing(ji_lu.filePath)
                  const yi_tong_bu_ben_di = zhuang_tai.localTracks.find(
                    (qu_mu) => Boolean(qu_mu.filePath) && gui_fan_lu_jing(qu_mu.filePath!) === mu_biao_lu_jing,
                  )
                  if (yi_tong_bu_ben_di) {
                    void bo_fang_qu_mu(yi_tong_bu_ben_di, zhuang_tai.localTracks.length ? zhuang_tai.localTracks : [yi_tong_bu_ben_di])
                    return
                  }
                  const yuan_lai_yuan = ji_lu.track.source && ji_lu.track.source !== 'local' ? ji_lu.track.source : ji_lu.track.meta?.originSource
                  const yuan_biao_shi = ji_lu.track.source && ji_lu.track.source !== 'local' ? ji_lu.track.id : ji_lu.track.meta?.originId
                  const yuan_songmid = ji_lu.track.songmid ?? ji_lu.track.meta?.originSongmid ?? ji_lu.track.meta?.songId ?? ji_lu.track.songId
                  void bo_fang_qu_mu({
                    ...ji_lu.track,
                    source: 'local',
                    filePath: ji_lu.filePath,
                    meta: {
                      ...(ji_lu.track.meta ?? {}),
                      ...(yuan_lai_yuan ? { originSource: yuan_lai_yuan } : {}),
                      ...(yuan_biao_shi ? { originId: yuan_biao_shi } : {}),
                      ...(yuan_songmid != null ? { originSongmid: yuan_songmid } : {}),
                      filePath: ji_lu.filePath,
                    },
                  })
                } else {
                  void bo_fang_qu_mu(ji_lu.track)
                }
              }}
              onShowDownload={(ji_lu) => void window.musicPlus.downloads.showInFolder(ji_lu.filePath)}
              proxyImage={dai_li_image}
              isFavorite={shi_fou_qu_mu_shou_cang}
              onPrefetch={yu_re_qu_mu}
              onVisibleTracksChange={yu_re_ke_jian_qu_mu}
              onFavorite={(qu_mu) => void qie_huan_shou_cang(qu_mu)}
              onDownload={(qu_mu) => void qi_dong_xia_zai(qu_mu)}
              onComments={da_kai_ping_lun}
              onArtistClick={(ge_shou) => void da_kai_ge_shou(ge_shou)}
              onMore={(qu_mu) => she_zhi_ge_qu_xin_xi_qu_mu(qu_mu)}
            />
          ) : lu_you.page === 'apis' ? (
            <ApisPage
              apis={yin_yuan_lie_biao}
              selectedApiId={zhuang_tai.selectedApiId}
              testingApiId={ce_shi_zhong_yin_yuan_biao_shi}
              onImportFile={() => void window.musicPlus.dialog.openScript().then(async (jiao_ben) => {
                if (!jiao_ben) return
                const ji_lu = await window.musicPlus.apis.import(jiao_ben)
                await shua_xin_yin_yuan_lie_biao()
                tui_ge_qu_ti_shi(`已导入音源「${ji_lu.name}」`, 'success')
              }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
              onPasteCode={() => { she_zhi_modal_shu_ru(''); she_zhi_dialog_modal({ type: 'pasteApi' }) }}
              onSelect={(yin_yuan) => void window.musicPlus.apis.select(yin_yuan.id).then((lie_biao) => {
                she_zhi_yin_yuan_lie_biao(lie_biao)
                she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, selectedApiId: yin_yuan.id }))
                qing_kong_bei_cao_bing_chong_zhi()
                tui_ge_qu_ti_shi(`已切换主音源为「${yin_yuan.name}」`, 'success')
              }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
              onToggle={(yin_yuan, qi_yong) => void window.musicPlus.apis.toggle(yin_yuan.id, qi_yong).then((lie_biao) => {
                she_zhi_yin_yuan_lie_biao(lie_biao)
                qing_kong_bei_cao_bing_chong_zhi()
                tui_ge_qu_ti_shi(`${yin_yuan.name} 已${qi_yong ? '启用' : '停用'}`, 'info')
              }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
              onTest={(yin_yuan) => {
                she_zhi_ce_shi_zhong_yin_yuan_biao_shi(yin_yuan.id)
                void window.musicPlus.apis.test(yin_yuan.id).then((jie_guo) => {
                  tui_ge_qu_ti_shi(`${yin_yuan.name}：${jie_guo.message}`, jie_guo.ok ? 'success' : 'error', 3500)
                }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error')).finally(() => she_zhi_ce_shi_zhong_yin_yuan_biao_shi(null))
              }}
              onRemove={(yin_yuan) => she_zhi_dialog_modal({ type: 'deleteApi', id: yin_yuan.id, name: yin_yuan.name })}
            />
          ) : lu_you.page === 'account' ? (
            <AccountPage
              serverUrl={zhuang_tai.setting.serverUrl}
              username={ben_di_username}
              password={ben_di_password}
              displayName={display_ming_cheng}
              loggedIn={Boolean(zhuang_tai.accountSession?.accessToken)}
              accountName={dang_qian_zhang_hao_ming_cheng}
              syncEnabled={zhuang_tai.accountSyncState.enabled}
              strategy={zhuang_tai.accountSyncState.strategy}
              domains={zhuang_tai.accountSyncState.domains}
              syncStatus={zhuang_tai.accountSyncState.status === 'syncing' ? '同步中' : zhuang_tai.accountSyncState.status === 'success' ? '已同步' : zhuang_tai.accountSyncState.status === 'error' ? '同步异常' : '就绪'}
              lastSyncAt={zhuang_tai.accountSyncState.lastSyncAt}
              onServerUrlChange={(di_zhi) => void geng_xin_she_zhi({ serverUrl: di_zhi })}
              onUsernameChange={she_zhi_username}
              onPasswordChange={she_zhi_password}
              onDisplayNameChange={she_zhi_display_ming_cheng}
              onLogin={() => void window.musicPlus.account.request('/api/auth/login', 'POST', { username: ben_di_username, password: ben_di_password }).then(async (hui_hua) => {
                await chi_jiu_hua_she_zhi('accountSession', hui_hua)
                she_zhi_password('')
                tui_ge_qu_ti_shi('登录成功', 'success')
              }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
              onRegister={() => void window.musicPlus.account.request('/api/auth/register', 'POST', { username: ben_di_username, password: ben_di_password, displayName: display_ming_cheng || ben_di_username }).then(async (hui_hua) => {
                await chi_jiu_hua_she_zhi('accountSession', hui_hua)
                she_zhi_password('')
                tui_ge_qu_ti_shi('注册并登录成功', 'success')
              }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
              onLogout={() => void chi_jiu_hua_she_zhi('accountSession', null).then(() => tui_ge_qu_ti_shi('已退出登录', 'info'))}
              onSync={() => void window.musicPlus.account.sync(zhuang_tai.accountSyncState.domains, zhuang_tai.accountSyncState.strategy).then(async () => {
                she_zhi_zhuang_tai(he_bing_zhuang_tai(await window.musicPlus.state.get()))
                tui_ge_qu_ti_shi('跨端双向云同步已完成', 'success')
              }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
              onSyncEnabledChange={(qi_yong) => void chi_jiu_hua_she_zhi('accountSyncState', { ...zhuang_tai.accountSyncState, enabled: qi_yong })}
              onStrategyChange={(ce_lve: SyncConflictStrategy) => void chi_jiu_hua_she_zhi('accountSyncState', { ...zhuang_tai.accountSyncState, strategy: ce_lve })}
              onDomainsChange={(tong_bu_yu: SyncDomain[]) => void chi_jiu_hua_she_zhi('accountSyncState', { ...zhuang_tai.accountSyncState, domains: tong_bu_yu })}
            />
          ) : (
            <SettingsPage
              theme={zhuang_tai.theme}
              fontSize={zhuang_tai.fontSize}
              setting={zhuang_tai.setting}
              shortcuts={ben_di_shortcuts}
              version={ben_di_version}
              onThemeChange={(zhu_ti) => { void chi_jiu_hua_she_zhi('theme', zhu_ti); tui_ge_qu_ti_shi(`已切换至「${zhu_ti_zhong_wen_biao[zhu_ti] ?? zhu_ti}」主题`, 'success', 1600) }}
              onFontSizeChange={(da_xiao) => void chi_jiu_hua_she_zhi('fontSize', da_xiao)}
              onQualityChange={(bo_fang_yin_zhi) => { void geng_xin_she_zhi({ playQuality: bo_fang_yin_zhi }); tui_ge_qu_ti_shi(`默认音质已设为 ${bo_fang_yin_zhi.toUpperCase()}`, 'success') }}
              onPatchSetting={(zhi_ji_he) => void geng_xin_she_zhi(zhi_ji_he)}
              onGetCacheInfo={() => window.musicPlus.app.getCacheInfo()}
              onClearCache={async () => {
                qing_kong_bei_cao_bing_chong_zhi()
                const jie_guo = await window.musicPlus.app.clearCache()
                tui_ge_qu_ti_shi(`已释放 ${(jie_guo.clearedBytes / (1024 * 1024)).toFixed(2)} MB 缓存`, 'success')
                return jie_guo
              }}
              onSelectDownloadDir={() => void window.musicPlus.downloads.selectDir().then((mu_lu) => {
                if (mu_lu) {
                  she_zhi_zhuang_tai((shang_yi) => ({ ...shang_yi, setting: { ...shang_yi.setting, downloadDir: mu_lu } }))
                  tui_ge_qu_ti_shi(`下载目录已设为 ${mu_lu}`, 'success')
                }
              })}
              onExportBackup={() => void window.musicPlus.dialog.exportBackup().then((jie_guo) => { if (jie_guo.ok) tui_ge_qu_ti_shi('已导出数据备份', 'success') })}
              onImportBackup={() => void window.musicPlus.dialog.importBackup().then(async (jie_guo) => {
                if (jie_guo.ok) {
                  she_zhi_zhuang_tai(he_bing_zhuang_tai(await window.musicPlus.state.get()))
                  tui_ge_qu_ti_shi(`已恢复 ${jie_guo.importedPlaylists} 个歌单`, 'success')
                }
              })}
            />
          )}
          </div>
        </main>
      </div>

      {/* 底部全宽固定播放控制栏 */}
      <PlayerBar
        analyzer={desktopAudioAnalyzer}
        enableAudioReactiveUi={qi_yong_yin_pin_lv_dong}
        enable3DEffects={qi_yong_3d_xiao_guo}
        track={dang_qian_qu_mu}
        playing={shi_fou_bo_fang_zhong}
        volume={yin_liang}
        muted={jing_yin}
        playMode={bo_fang_mo_shi}
        quality={zhuang_tai.setting.playQuality}
        queueCount={dui_lie.length}
        liked={shi_fou_qu_mu_shou_cang(dang_qian_qu_mu)}
        lyricActive={xian_shi_chen_jin}
        playbackRate={bo_fang_bei_su}
        sleepRemaining={shui_mian_remaining_miao ?? undefined}
        sleepAfterCurrent={shui_mian_hou_dang_qian}
        proxyImage={dai_li_image}
        onToggle={qie_huan_bo_fang}
        onNext={() => bo_fang_bu_chang(1)}
        onPrevious={() => bo_fang_bu_chang(-1)}
        onSeek={tiao_zhuan_dao}
        onVolumeChange={qie_huan_yin_liang}
        onMuteToggle={qie_huan_mute}
        onModeChange={qie_huan_bo_fang_mo_shi}
        onQualityClick={() => she_zhi_dialog_modal({ type: 'quickQuality' })}
        onSleepClick={() => she_zhi_dialog_modal({ type: 'quickSleep' })}
        onQueueClick={() => she_zhi_xian_shi_dui_lie((shang_yi) => !shang_yi)}
        onLyricsClick={() => she_zhi_xian_shi_chen_jin((shang_yi) => !shang_yi)}
        onLike={() => dang_qian_qu_mu && void qie_huan_shou_cang(dang_qian_qu_mu)}
        onComments={() => dang_qian_qu_mu && da_kai_ping_lun(dang_qian_qu_mu)}
        onAddToPlaylist={() => dang_qian_qu_mu && she_zhi_picker_qu_mu(dang_qian_qu_mu)}
        onTrackClick={() => she_zhi_xian_shi_chen_jin(true)}
        onArtistClick={() => dang_qian_qu_mu?.singer && void da_kai_ge_shou(dang_qian_qu_mu.singer)}
      />

      {/* 沉浸式 3D 星空 + 黑胶唱片 + 空间歌词播放器 */}
      <ImmersivePlayer
        open={xian_shi_chen_jin}
        track={dang_qian_qu_mu}
        lyric={ge_ci}
        customLyric={dang_qian_qu_mu ? zhuang_tai.customLyrics?.[`${dang_qian_qu_mu.source}:${dang_qian_qu_mu.id}`] ?? zhuang_tai.customLyrics?.[dang_qian_qu_mu.id] : undefined}
        playing={shi_fou_bo_fang_zhong}
        favorite={shi_fou_qu_mu_shou_cang(dang_qian_qu_mu)}
        playMode={bo_fang_mo_shi}
        quality={zhuang_tai.setting.playQuality}
        volume={yin_liang}
        muted={jing_yin}
        playbackRate={bo_fang_bei_su}
        sleepTimerLabel={shui_mian_ding_shi_qi_biao_qian}
        sleepTimerRemainingSec={shui_mian_remaining_miao}
        sleepAfterCurrent={shui_mian_hou_dang_qian}
        immersive={zhuang_tai.immersive ?? mo_ren_bian_liang_immersive}
        enable3DEffects={qi_yong_3d_xiao_guo}
        analyzer={desktopAudioAnalyzer}
        trackSummary={qu_mu_summary}
        onClose={() => she_zhi_xian_shi_chen_jin(false)}
        onTogglePlay={qie_huan_bo_fang}
        onPrev={() => bo_fang_bu_chang(-1)}
        onNext={() => bo_fang_bu_chang(1)}
        onSeek={tiao_zhuan_dao}
        onToggleFavorite={() => dang_qian_qu_mu && void qie_huan_shou_cang(dang_qian_qu_mu)}
        onCyclePlayMode={xun_huan_bo_fang_mo_shi}
        onChangeVolume={qie_huan_yin_liang}
        onToggleMute={qie_huan_mute}
        onChangePlaybackRate={(bei_su) => { void geng_xin_she_zhi({ playbackRate: bei_su }); tui_ge_qu_ti_shi(`播放倍速：${bei_su}x`, 'info', 1600) }}
        onChangeQuality={(bo_fang_yin_zhi) => {
          void geng_xin_she_zhi({ playQuality: bo_fang_yin_zhi })
          tui_ge_qu_ti_shi(`已切换音质至 ${bo_fang_yin_zhi.toUpperCase()}`, 'success')
          if (dang_qian_qu_mu) void bo_fang_qu_mu(dang_qian_qu_mu, undefined, true)
        }}
        onSetSleepTimer={she_zhi_shui_mian_ding_shi_qi}
        onUpdateImmersive={geng_xin_chen_jin}
        onSaveCustomLyric={(qu_mu_biao_shi, ge_ci) => {
          const fu_he_biao_shi = dang_qian_qu_mu?.source ? `${dang_qian_qu_mu.source}:${qu_mu_biao_shi}` : qu_mu_biao_shi
          const xia_yi = { ...(zhuang_tai_yin_yong.current.customLyrics ?? {}) }
          if (fu_he_biao_shi !== qu_mu_biao_shi) delete xia_yi[qu_mu_biao_shi]
          if (ge_ci === null) delete xia_yi[fu_he_biao_shi]
          else xia_yi[fu_he_biao_shi] = ge_ci
          void chi_jiu_hua_she_zhi('customLyrics', xia_yi)
          tui_ge_qu_ti_shi(ge_ci === null ? '已恢复在线原歌词' : '自定义歌词已保存', 'success')
        }}
        onExportCustomLyric={(nei_rong) => {
          if (!dang_qian_qu_mu) return
          void window.musicPlus.dialog.exportLyric(`${dang_qian_qu_mu.name} - ${dang_qian_qu_mu.singer}`, nei_rong)
            .then((jie_guo) => { if (jie_guo.ok) tui_ge_qu_ti_shi('歌词已导出', 'success') })
            .catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))
        }}
        onOpenComments={() => dang_qian_qu_mu && da_kai_ping_lun(dang_qian_qu_mu)}
        onOpenArtist={(ge_shou) => { she_zhi_xian_shi_chen_jin(false); void da_kai_ge_shou(ge_shou) }}
        onOpenSongInfo={() => dang_qian_qu_mu && she_zhi_ge_qu_xin_xi_qu_mu(dang_qian_qu_mu)}
        onOpenQueue={() => she_zhi_xian_shi_dui_lie(true)}
        onAddToPlaylist={() => dang_qian_qu_mu && she_zhi_picker_qu_mu(dang_qian_qu_mu)}
        onDownload={() => dang_qian_qu_mu && void qi_dong_xia_zai(dang_qian_qu_mu)}
        onSwitchSource={() => {
          if (!dang_qian_qu_mu) return
          tui_ge_qu_ti_shi('正在重新匹配并换源播放…', 'info')
          void bo_fang_qu_mu(dang_qian_qu_mu, undefined, true)
        }}
        onShare={() => {
          if (!dang_qian_qu_mu) return
          const wen_ben = `${dang_qian_qu_mu.name} - ${dang_qian_qu_mu.singer}（来自 Auralis · 星聆）`
          void navigator.clipboard?.writeText(wen_ben).then(() => tui_ge_qu_ti_shi('已复制歌曲分享文案', 'success')).catch(() => tui_ge_qu_ti_shi(wen_ben, 'info'))
        }}
        onPickWallpaper={() => void window.musicPlus.dialog.openImage().then((jie_guo) => {
          if (jie_guo) {
            geng_xin_chen_jin({ customWallpaper: jie_guo.dataUrl })
            tui_ge_qu_ti_shi('已应用自定义播放器壁纸', 'success')
          }
        }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))}
        proxyImage={dai_li_image}
      />

      {/* 各类辅助抽屉与弹窗 */}
      <QueueDrawer
        open={xian_shi_dui_lie}
        tracks={dui_lie}
        currentTrack={dang_qian_qu_mu}
        playing={shi_fou_bo_fang_zhong}
        onClose={() => she_zhi_xian_shi_dui_lie(false)}
        onPlay={(qu_mu) => void bo_fang_qu_mu(qu_mu)}
        onClear={() => she_zhi_dialog_modal({ type: 'clearQueue' })}
        onRemove={(qu_mu) => she_zhi_dui_lie((shang_yi) => shang_yi.filter((xiang) => !tong_yi_qu_mu(xiang, qu_mu)))}
        onPrefetch={yu_re_qu_mu}
        proxyImage={dai_li_image}
      />

      <CommentsDrawer
        open={Boolean(ping_lun_qu_mu)}
        track={ping_lun_qu_mu}
        result={ping_lun_jie_guo}
        loading={ping_lun_loading}
        error={ping_lun_cuo_wu}
        onClose={guan_bi_ping_lun}
        onLoad={chu_fa_jia_zai_ping_lun}
        onOpenExternal={(di_zhi) => void window.musicPlus.app.openExternal(di_zhi)}
      />

      <ArtistDrawer
        open={Boolean(ge_shou_ming_cheng)}
        artist={ge_shou_ming_cheng ?? undefined}
        result={ge_shou_jie_guo}
        loading={ge_shou_loading}
        currentTrack={dang_qian_qu_mu}
        playing={shi_fou_bo_fang_zhong}
        onClose={() => she_zhi_ge_shou_ming_cheng(null)}
        onPlay={(qu_mu) => void bo_fang_qu_mu(qu_mu, ge_shou_jie_guo?.tracks)}
        onOpenAlbum={(qu_mu_lie_biao) => qu_mu_lie_biao.length && void bo_fang_qu_mu(qu_mu_lie_biao[0], qu_mu_lie_biao)}
        proxyImage={dai_li_image}
      />

      <SongInfoModal
        open={Boolean(ge_qu_xin_xi_qu_mu)}
        track={ge_qu_xin_xi_qu_mu}
        info={ge_qu_xin_xi_qing_qiu?.info}
        loading={ge_qu_xin_xi_qing_qiu?.loading}
        onClose={() => she_zhi_ge_qu_xin_xi_qu_mu(null)}
        onOpenExternal={(di_zhi) => void window.musicPlus.app.openExternal(di_zhi)}
      />

      <PlaylistImportModal
        open={dao_ru_da_kai}
        source={lai_yuan}
        loading={dao_ru_jia_zai_zhong}
        result={dao_ru_jie_guo}
        onClose={() => she_zhi_dao_ru_da_kai(false)}
        onImport={(shu_ru, lai_yuan) => {
          she_zhi_dao_ru_jia_zai_zhong(true)
          void window.musicPlus.music.importPlaylist(shu_ru, lai_yuan).then((jie_guo) => {
            she_zhi_dao_ru_jie_guo(jie_guo)
            tui_ge_qu_ti_shi(`成功读取歌单「${jie_guo.info.name}」（${jie_guo.list.length} 首）`, 'success')
          }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error')).finally(() => she_zhi_dao_ru_jia_zai_zhong(false))
        }}
        onConfirm={(jie_guo) => {
          void chuang_jian_ge_dan(jie_guo.info.name || '导入的歌单', jie_guo.list, jie_guo.info.cover).then(() => {
            she_zhi_dao_ru_da_kai(false)
            she_zhi_dao_ru_jie_guo(null)
          })
        }}
      />

      <PlaylistPickerModal
        open={Boolean(picker_qu_mu || picker_pi_liang_qu_mu_lie_biao)}
        track={picker_qu_mu}
        playlists={[
          { id: 'love', name: '我喜欢的音乐', count: zhuang_tai.lists.love?.length ?? 0 },
          ...ce_bian_lan_ge_dan_lie_biao.map((ge_dan_xiang) => ({ id: ge_dan_xiang.id, name: ge_dan_xiang.name, count: ge_dan_xiang.count })),
        ]}
        onClose={() => { she_zhi_picker_qu_mu(null); she_zhi_picker_pi_liang_qu_mu_lie_biao(null) }}
        onPick={(ge_dan_biao_shi, yi_xuan_qu_mu) => {
          const lie_biao = picker_pi_liang_qu_mu_lie_biao ?? (yi_xuan_qu_mu ? [yi_xuan_qu_mu] : [])
          if (lie_biao.length) void tian_jia_qu_mu_lie_biao_dao_ge_dan(ge_dan_biao_shi, lie_biao)
          she_zhi_picker_qu_mu(null)
          she_zhi_picker_pi_liang_qu_mu_lie_biao(null)
        }}
        onCreate={(ming_cheng) => {
          const lie_biao = picker_pi_liang_qu_mu_lie_biao ?? (picker_qu_mu ? [picker_qu_mu] : [])
          void chuang_jian_ge_dan(ming_cheng, lie_biao).then(() => {
            she_zhi_picker_qu_mu(null)
            she_zhi_picker_pi_liang_qu_mu_lie_biao(null)
          })
        }}
      />

      {/* 轻量操作确认 / 输入弹窗 */}
      {dialog_modal?.type === 'createPlaylist' && (
        <Modal
          open
          title="新建歌单"
          onClose={() => she_zhi_dialog_modal(null)}
          actions={
            <>
              <button className="btn" onClick={() => she_zhi_dialog_modal(null)}>取消</button>
              <button
                className="btn primary"
                disabled={!modal_shu_ru.trim()}
                onClick={() => { void chuang_jian_ge_dan(modal_shu_ru); she_zhi_dialog_modal(null) }}
              >
                创建
              </button>
            </>
          }
        >
          <input className="input" style={{ width: '100%' }} autoFocus value={modal_shu_ru} placeholder="输入歌单名称" onChange={(shi_jian) => she_zhi_modal_shu_ru(shi_jian.target.value)} onKeyDown={(shi_jian) => { if (shi_jian.key === 'Enter' && modal_shu_ru.trim()) { void chuang_jian_ge_dan(modal_shu_ru); she_zhi_dialog_modal(null) } }} />
        </Modal>
      )}

      {dialog_modal?.type === 'renamePlaylist' && (
        <Modal
          open
          title="重命名歌单"
          onClose={() => she_zhi_dialog_modal(null)}
          actions={
            <>
              <button className="btn" onClick={() => she_zhi_dialog_modal(null)}>取消</button>
              <button
                className="btn primary"
                disabled={!modal_shu_ru.trim()}
                onClick={() => {
                  const xia_yi = zhuang_tai.userList.map((xiang) => (xiang.id === dialog_modal.id ? { ...xiang, name: modal_shu_ru.trim() } : xiang))
                  void chi_jiu_hua_she_zhi('userList', xia_yi).then(() => tui_ge_qu_ti_shi('已重命名歌单', 'success'))
                  she_zhi_dialog_modal(null)
                }}
              >
                保存
              </button>
            </>
          }
        >
          <input className="input" style={{ width: '100%' }} autoFocus value={modal_shu_ru} onChange={(shi_jian) => she_zhi_modal_shu_ru(shi_jian.target.value)} />
        </Modal>
      )}

      {dialog_modal?.type === 'deletePlaylist' && (
        <Modal
          open
          title="删除歌单"
          onClose={() => she_zhi_dialog_modal(null)}
          actions={
            <>
              <button className="btn" onClick={() => she_zhi_dialog_modal(null)}>取消</button>
              <button
                className="btn primary"
                onClick={() => {
                  const xia_yi_ge_dan_ji_he = { ...zhuang_tai.lists }
                  delete xia_yi_ge_dan_ji_he[dialog_modal.id]
                  const xia_yi_feng_mian_biao = { ...zhuang_tai.playlistCovers }
                  delete xia_yi_feng_mian_biao[dialog_modal.id]
                  void chi_jiu_hua_geng_xin({
                    userList: zhuang_tai.userList.filter((xiang) => xiang.id !== dialog_modal.id),
                    lists: xia_yi_ge_dan_ji_he,
                    playlistCovers: xia_yi_feng_mian_biao,
                    deletedPlaylistIds: { ...(zhuang_tai.deletedPlaylistIds ?? {}), [dialog_modal.id]: Date.now() },
                  }).then(() => {
                    dao_hang({ page: 'recommend' })
                    tui_ge_qu_ti_shi(`已删除歌单「${dialog_modal.name}」`, 'info')
                  })
                  she_zhi_dialog_modal(null)
                }}
              >
                确认删除
              </button>
            </>
          }
        >
          <p className="muted">确定永久删除歌单「{dialog_modal.name}」及其曲目列表吗？</p>
        </Modal>
      )}

      {dialog_modal?.type === 'clearRecent' && (
        <Modal
          open
          title="清空最近播放"
          onClose={() => she_zhi_dialog_modal(null)}
          actions={
            <>
              <button className="btn" onClick={() => she_zhi_dialog_modal(null)}>取消</button>
              <button className="btn primary" onClick={() => { void chi_jiu_hua_she_zhi('recentTracks', []).then(() => tui_ge_qu_ti_shi('已清空最近播放记录', 'info')); she_zhi_dialog_modal(null) }}>确认清空</button>
            </>
          }
        >
          <p className="muted">清空后将移除所有最近播放历史，是否继续？</p>
        </Modal>
      )}

      {dialog_modal?.type === 'clearQueue' && (
        <Modal
          open
          title="清空播放队列"
          onClose={() => she_zhi_dialog_modal(null)}
          actions={
            <>
              <button className="btn" onClick={() => she_zhi_dialog_modal(null)}>取消</button>
              <button className="btn primary" onClick={() => { ting_zhi_quan_bu_bo_fang(); she_zhi_dui_lie([]); she_zhi_dialog_modal(null); tui_ge_qu_ti_shi('已清空当前播放队列', 'info') }}>确认清空</button>
            </>
          }
        >
          <p className="muted">确定清空当前待播放队列吗？</p>
        </Modal>
      )}

      {dialog_modal?.type === 'deleteApi' && (
        <Modal
          open
          title="删除自定义音源"
          onClose={() => she_zhi_dialog_modal(null)}
          actions={
            <>
              <button className="btn" onClick={() => she_zhi_dialog_modal(null)}>取消</button>
              <button
                className="btn primary"
                onClick={() => {
                  void window.musicPlus.apis.remove(dialog_modal.id).then((lie_biao) => {
                    she_zhi_yin_yuan_lie_biao(lie_biao)
                    tui_ge_qu_ti_shi(`已删除音源「${dialog_modal.name}」`, 'info')
                  }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))
                  she_zhi_dialog_modal(null)
                }}
              >
                删除
              </button>
            </>
          }
        >
          <p className="muted">确定移除自定义音源「{dialog_modal.name}」？</p>
        </Modal>
      )}

      {dialog_modal?.type === 'pasteApi' && (
        <Modal
          open
          title="粘贴 LX 规范音源脚本"
          onClose={() => she_zhi_dialog_modal(null)}
          actions={
            <>
              <button className="btn" onClick={() => she_zhi_dialog_modal(null)}>取消</button>
              <button
                className="btn primary"
                disabled={!modal_shu_ru.trim()}
                onClick={() => {
                  void window.musicPlus.apis.import(modal_shu_ru).then(async (ji_lu) => {
                    await shua_xin_yin_yuan_lie_biao()
                    tui_ge_qu_ti_shi(`已导入音源「${ji_lu.name}」`, 'success')
                    she_zhi_dialog_modal(null)
                  }).catch((cuo_wu) => tui_ge_qu_ti_shi(cleanError(cuo_wu), 'error'))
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
            value={modal_shu_ru}
            placeholder="// @name 我的音源&#10;// @version 1.0.0&#10;..."
            onChange={(shi_jian) => she_zhi_modal_shu_ru(shi_jian.target.value)}
          />
        </Modal>
      )}

      {dialog_modal?.type === 'quickQuality' && (
        <Modal open title="选择默认播放音质" onClose={() => she_zhi_dialog_modal(null)}>
          <div className="toolbar">
            {yin_zhi_lie_biao.map((yin_zhi_xiang) => (
              <button
                key={yin_zhi_xiang}
                className={`btn ${zhuang_tai.setting.playQuality === yin_zhi_xiang ? 'primary' : ''}`}
                onClick={() => {
                  void geng_xin_she_zhi({ playQuality: yin_zhi_xiang })
                  tui_ge_qu_ti_shi(`已切换音质至 ${yin_zhi_xiang === 'flac24bit' ? 'Hi-Res' : yin_zhi_xiang.toUpperCase()}`, 'success')
                  she_zhi_dialog_modal(null)
                  if (dang_qian_qu_mu) void bo_fang_qu_mu(dang_qian_qu_mu, undefined, true)
                }}
              >
                {yin_zhi_xiang === 'flac24bit' ? 'Hi-Res (24bit)' : yin_zhi_xiang.toUpperCase()}
              </button>
            ))}
          </div>
        </Modal>
      )}

      {dialog_modal?.type === 'quickSleep' && (
        <Modal open title="倍速与睡眠定时" onClose={() => she_zhi_dialog_modal(null)}>
          <div className="setting-row">
            <strong>播放倍速（当前 {bo_fang_bei_su}x）</strong>
            <div className="toolbar" style={{ marginTop: 10 }}>
              {bo_fang_bei_su_lie_biao.map((bei_su) => (
                <button
                  key={bei_su}
                  className={`pill-btn ${bo_fang_bei_su === bei_su ? 'active' : ''}`}
                  onClick={() => {
                    void geng_xin_she_zhi({ playbackRate: bei_su })
                    tui_ge_qu_ti_shi(`播放倍速已调整为 ${bei_su}x`, 'info', 1600)
                  }}
                >
                  {bei_su}x
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row" style={{ marginTop: 12 }}>
            <strong>睡眠定时（当前：{shui_mian_ding_shi_qi_biao_qian}）</strong>
            <div className="toolbar" style={{ marginTop: 10 }}>
              <button className={`pill-btn ${!shui_mian_end_at && !shui_mian_hou_dang_qian ? 'active' : ''}`} onClick={() => she_zhi_shui_mian_ding_shi_qi(null, false)}>关闭</button>
              {[15, 30, 45, 60].map((fen_zhong) => (
                <button key={fen_zhong} className="pill-btn" onClick={() => she_zhi_shui_mian_ding_shi_qi(fen_zhong, false)}>{fen_zhong} 分钟</button>
              ))}
              <button className={`pill-btn ${shui_mian_hou_dang_qian ? 'active' : ''}`} onClick={() => she_zhi_shui_mian_ding_shi_qi(null, true)}>播完当前停止</button>
            </div>
          </div>
        </Modal>
      )}

      <Toast items={ben_di_toasts} onDismiss={guan_bi_ti_shi} />
    </div>
  )
}
