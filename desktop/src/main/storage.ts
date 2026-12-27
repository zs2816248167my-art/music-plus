import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { mkdir, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { DesktopState, ImmersiveConfig, ReactiveVisualsConfig } from '../shared/ipcTypes'
import type { RecommendationFeedbackState, SyncDomain } from '../../../shared/sync/types'
import { BUILTIN_USER_API_ID, isBuiltinUserApiId } from './userApiSandbox'

export type Store = DesktopState

export const DEFAULT_REACTIVE_VISUALS: ReactiveVisualsConfig = {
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

export const DEFAULT_IMMERSIVE_CONFIG: ImmersiveConfig = {
  visualEffectsEnabled: true,
  lyricMotionEnabled: true,
  lyricPulseEnabled: true,
  starPulseEnabled: true,
  backgroundMotion: true,
  respectReducedMotion: true,
  particleQuality: 'auto',
  lyricDisplayMode: 'multiple',
  lyricColor: '#FFFFFF',
  lyricFontSize: 32,
  lyricFontFamily: 'default',
  lyricAlign: 'center',
  showTranslation: true,
  showRoma: false,
  s2t: false,
  customWallpaper: null,
  reactiveVisuals: { ...DEFAULT_REACTIVE_VISUALS },
}

const bao_liu_ge_dan_biao_shi_ji_he = new Set(['default', 'love', 'temp'])

const sheng_cheng_mo_ren_zhuang_tai = (): Store => ({
  userList: [],
  lists: { default: [], love: [], temp: [] },
  localTracks: [],
  playlistCovers: {},
  recentTracks: [],
  listeningDays: [],
  playProgress: null,
  dislikeList: [],
  searchHistory: [],
  recommendationFeedback: {
    dislikedTrackIds: [],
    dislikedArtists: {},
    skippedTracks: {},
    recentImpressions: {},
    explorationSuccessCount: 0,
    explorationTotalCount: 0,
    updatedAt: 0,
  },
  userApis: [],
  selectedApiId: BUILTIN_USER_API_ID,
  setting: {
    minimizeToTray: true,
    playMode: 'list',
    playQuality: '320k',
    autoSwitchSource: true,
    serverUrl: 'http://localhost:3000',
    motionIntensity: 'ultra',
    enable3DEffects: true,
    enableAudioReactiveUi: true,
    recommendHeroMode: 'coverflow',
  },
  theme: 'light',
  fontSize: 16,
  accountSession: null,
  accountSyncState: {
    enabled: true,
    strategy: 'merge',
    domains: ['playlists', 'recentTracks', 'preferences', 'userApis', 'settings'],
    status: 'idle',
    lastSyncAt: null,
    versions: {},
  },
  domainUpdatedAt: {},
  deletedPlaylistIds: {},
  listeningEvents: [],
  downloads: [],
  customLyrics: {},
  immersive: structuredClone(DEFAULT_IMMERSIVE_CONFIG),
})

const ying_she_tong_bu_yu = (zi_duan_jian: keyof Store): SyncDomain | null => {
  if (
    zi_duan_jian === 'userList' ||
    zi_duan_jian === 'lists' ||
    zi_duan_jian === 'playlistCovers' ||
    zi_duan_jian === 'deletedPlaylistIds'
  ) return 'playlists'
  if (
    zi_duan_jian === 'recentTracks' ||
    zi_duan_jian === 'listeningDays' ||
    zi_duan_jian === 'playProgress' ||
    zi_duan_jian === 'listeningEvents'
  ) {
    return 'recentTracks'
  }
  if (zi_duan_jian === 'dislikeList' || zi_duan_jian === 'searchHistory' || zi_duan_jian === 'recommendationFeedback') {
    return 'preferences'
  }
  if (zi_duan_jian === 'userApis' || zi_duan_jian === 'selectedApiId') return 'userApis'
  if (zi_duan_jian === 'setting' || zi_duan_jian === 'theme' || zi_duan_jian === 'fontSize') return 'settings'
  return null
}

const shi_fou_ke_yong_an_quan_cun_chu = (): boolean => {
  try {
    return Boolean(safeStorage?.isEncryptionAvailable?.())
  } catch {
    return false
  }
}

const huo_qu_mo_ren_cun_chu_mu_lu = (): string => {
  try {
    return app.getPath('userData')
  } catch {
    return join(process.cwd(), '.music-plus-data')
  }
}

export class JsonStorage {
  readonly filePath: string
  private dang_qian_shu_ju: Store
  private chi_jiu_hua_ding_shi_qi: ReturnType<typeof setTimeout> | null = null
  private chi_jiu_hua_dui_lie: Promise<void> = Promise.resolve()
  private dai_xie_ban_ben_hao = 0
  private yi_xie_ban_ben_hao = 0
  private tong_bu_xie_ru_ji_yuan = 0

  constructor(cun_chu_mu_lu = huo_qu_mo_ren_cun_chu_mu_lu()) {
    mkdirSync(cun_chu_mu_lu, { recursive: true })
    this.filePath = join(cun_chu_mu_lu, 'music-plus.json')
    this.dang_qian_shu_ju = this.gui_fan_hua_zhuang_tai({ ...sheng_cheng_mo_ren_zhuang_tai(), ...this.du_qu_ci_pan_shu_ju() })
    this.flushSync()
  }

  get(): Store {
    return structuredClone(this.dang_qian_shu_ju)
  }

  getSnapshot(): Readonly<Store> {
    return this.dang_qian_shu_ju
  }

  set(zi_duan_jian: keyof Store, zi_duan_zhi: unknown): Store {
    const jiu_zi_duan_zhi = this.dang_qian_shu_ju[zi_duan_jian]
    const xin_zi_duan_zhi =
      zi_duan_jian === 'setting' && zi_duan_zhi && typeof zi_duan_zhi === 'object'
        ? { ...(jiu_zi_duan_zhi as Record<string, unknown>), ...(zi_duan_zhi as Record<string, unknown>) }
        : zi_duan_jian === 'immersive' && zi_duan_zhi && typeof zi_duan_zhi === 'object'
          ? {
              ...(jiu_zi_duan_zhi as Record<string, unknown>),
              ...(zi_duan_zhi as Record<string, unknown>),
              reactiveVisuals: {
                ...((jiu_zi_duan_zhi as Partial<ImmersiveConfig>)?.reactiveVisuals ?? {}),
                ...((zi_duan_zhi as Partial<ImmersiveConfig>).reactiveVisuals ?? {}),
              },
            }
          : zi_duan_zhi
    ;(this.dang_qian_shu_ju as unknown as Record<string, unknown>)[zi_duan_jian] = xin_zi_duan_zhi
    this.dang_qian_shu_ju = this.gui_fan_hua_zhuang_tai(this.dang_qian_shu_ju)
    this.biao_ji_tong_bu_yu_geng_xin(ying_she_tong_bu_yu(zi_duan_jian))
    this.diao_du_chi_jiu_hua()
    return this.get()
  }

  patch(bu_ding_dui_xiang: Partial<Store>): Store {
    const bian_geng_tong_bu_yu_ji_he = new Set<SyncDomain>()
    for (const [zi_duan_jian, zi_duan_zhi] of Object.entries(bu_ding_dui_xiang) as Array<[keyof Store, unknown]>) {
      if (zi_duan_zhi === undefined) continue
      const suo_shu_tong_bu_yu = ying_she_tong_bu_yu(zi_duan_jian)
      if (suo_shu_tong_bu_yu) bian_geng_tong_bu_yu_ji_he.add(suo_shu_tong_bu_yu)
      if (zi_duan_jian === 'setting' && zi_duan_zhi && typeof zi_duan_zhi === 'object') {
        this.dang_qian_shu_ju.setting = { ...this.dang_qian_shu_ju.setting, ...(zi_duan_zhi as Record<string, unknown>) }
      } else if (zi_duan_jian === 'immersive' && zi_duan_zhi && typeof zi_duan_zhi === 'object') {
        this.dang_qian_shu_ju.immersive = {
          ...this.dang_qian_shu_ju.immersive,
          ...(zi_duan_zhi as Record<string, unknown>),
          reactiveVisuals: {
            ...(this.dang_qian_shu_ju.immersive?.reactiveVisuals ?? {}),
            ...((zi_duan_zhi as Partial<ImmersiveConfig>).reactiveVisuals ?? {}),
          },
        } as ImmersiveConfig
      } else {
        ;(this.dang_qian_shu_ju as unknown as Record<string, unknown>)[zi_duan_jian] = zi_duan_zhi
      }
    }
    for (const suo_shu_tong_bu_yu of bian_geng_tong_bu_yu_ji_he) {
      this.biao_ji_tong_bu_yu_geng_xin(suo_shu_tong_bu_yu)
    }
    this.dang_qian_shu_ju = this.gui_fan_hua_zhuang_tai(this.dang_qian_shu_ju)
    this.diao_du_chi_jiu_hua()
    return this.get()
  }

  private gui_fan_hua_zhuang_tai(shu_ru_zhuang_tai: Partial<Store>): Store {
    const ji_chu_zhuang_tai = sheng_cheng_mo_ren_zhuang_tai()
    const yuan_shi_ge_dan_ying_she =
      shu_ru_zhuang_tai.lists && typeof shu_ru_zhuang_tai.lists === 'object' && !Array.isArray(shu_ru_zhuang_tai.lists)
        ? shu_ru_zhuang_tai.lists
        : {}
    const ge_dan_ying_she: Store['lists'] = { ...ji_chu_zhuang_tai.lists }
    for (const [ge_dan_jian, qu_mu_lie_biao] of Object.entries(yuan_shi_ge_dan_ying_she)) {
      if (Array.isArray(qu_mu_lie_biao)) ge_dan_ying_she[ge_dan_jian] = qu_mu_lie_biao.filter(Boolean)
    }
    const yong_hu_ge_dan_lie_biao = (Array.isArray(shu_ru_zhuang_tai.userList) ? shu_ru_zhuang_tai.userList : ji_chu_zhuang_tai.userList).filter(
      ge_dan_xiang => ge_dan_xiang && typeof ge_dan_xiang === 'object' && !bao_liu_ge_dan_biao_shi_ji_he.has(String(ge_dan_xiang.id)),
    )
    const gui_fan_zi_ding_yi_yin_yuan = Array.isArray(shu_ru_zhuang_tai.userApis)
      ? shu_ru_zhuang_tai.userApis.filter(yin_yuan => Boolean(yin_yuan && typeof yin_yuan === 'object'))
      : ji_chu_zhuang_tai.userApis
    const dang_qian_xuan_zhong_yin_yuan_biao_shi =
      typeof shu_ru_zhuang_tai.selectedApiId === 'string' &&
      (isBuiltinUserApiId(shu_ru_zhuang_tai.selectedApiId) ||
        gui_fan_zi_ding_yi_yin_yuan.some(yin_yuan_xiang => yin_yuan_xiang.id === shu_ru_zhuang_tai.selectedApiId))
        ? shu_ru_zhuang_tai.selectedApiId
        : BUILTIN_USER_API_ID
    const yun_xu_zhu_ti_ji_he = new Set(['midnight', 'aurora', 'vinyl', 'light', 'cyber'])
    const you_xiao_zhu_ti =
      typeof shu_ru_zhuang_tai.theme === 'string' && yun_xu_zhu_ti_ji_he.has(shu_ru_zhuang_tai.theme)
        ? shu_ru_zhuang_tai.theme
        : ji_chu_zhuang_tai.theme
    const you_xiao_zi_hao =
      typeof shu_ru_zhuang_tai.fontSize === 'number' && Number.isFinite(shu_ru_zhuang_tai.fontSize)
        ? Math.min(28, Math.max(11, shu_ru_zhuang_tai.fontSize))
        : ji_chu_zhuang_tai.fontSize
    const gui_fan_yi_shan_ge_dan: Record<string, number> = {}
    if (shu_ru_zhuang_tai.deletedPlaylistIds && typeof shu_ru_zhuang_tai.deletedPlaylistIds === 'object') {
      for (const [ge_dan_id, shan_chu_shi_jian] of Object.entries(shu_ru_zhuang_tai.deletedPlaylistIds)) {
        const shi_jian_chuo = Number(shan_chu_shi_jian)
        if (!ge_dan_id || bao_liu_ge_dan_biao_shi_ji_he.has(ge_dan_id) || !Number.isFinite(shi_jian_chuo) || shi_jian_chuo <= 0) continue
        gui_fan_yi_shan_ge_dan[ge_dan_id] = shi_jian_chuo
      }
    }
    const xian_liang_yi_shan_ge_dan = Object.fromEntries(
      Object.entries(gui_fan_yi_shan_ge_dan)
        .sort((qian, hou) => hou[1] - qian[1])
        .slice(0, 500),
    )
    const chen_jin_shi_shu_ru =
      shu_ru_zhuang_tai.immersive && typeof shu_ru_zhuang_tai.immersive === 'object'
        ? (shu_ru_zhuang_tai.immersive as Partial<ImmersiveConfig>)
        : {}
    const yin_xiao_dong_xiao_shu_ru =
      chen_jin_shi_shu_ru.reactiveVisuals && typeof chen_jin_shi_shu_ru.reactiveVisuals === 'object'
        ? (chen_jin_shi_shu_ru.reactiveVisuals as Partial<ReactiveVisualsConfig>)
        : {}
    const mo_ren_chen_jin_shi = ji_chu_zhuang_tai.immersive ?? DEFAULT_IMMERSIVE_CONFIG
    const mo_ren_tui_jian_fan_kui: RecommendationFeedbackState = ji_chu_zhuang_tai.recommendationFeedback ?? {
      dislikedTrackIds: [],
      dislikedArtists: {},
      skippedTracks: {},
      recentImpressions: {},
      explorationSuccessCount: 0,
      explorationTotalCount: 0,
      updatedAt: 0,
    }
    const tui_jian_fan_kui_shu_ru =
      shu_ru_zhuang_tai.recommendationFeedback && typeof shu_ru_zhuang_tai.recommendationFeedback === 'object'
        ? shu_ru_zhuang_tai.recommendationFeedback
        : null
    return {
      ...ji_chu_zhuang_tai,
      ...shu_ru_zhuang_tai,
      theme: you_xiao_zhu_ti,
      fontSize: you_xiao_zi_hao,
      selectedApiId: dang_qian_xuan_zhong_yin_yuan_biao_shi,
      userList: yong_hu_ge_dan_lie_biao,
      lists: ge_dan_ying_she,
      localTracks: Array.isArray(shu_ru_zhuang_tai.localTracks)
        ? shu_ru_zhuang_tai.localTracks.filter(Boolean)
        : ji_chu_zhuang_tai.localTracks,
      playlistCovers:
        shu_ru_zhuang_tai.playlistCovers && typeof shu_ru_zhuang_tai.playlistCovers === 'object' && !Array.isArray(shu_ru_zhuang_tai.playlistCovers)
          ? { ...shu_ru_zhuang_tai.playlistCovers }
          : ji_chu_zhuang_tai.playlistCovers,
      recentTracks: Array.isArray(shu_ru_zhuang_tai.recentTracks)
        ? shu_ru_zhuang_tai.recentTracks.filter(Boolean)
        : ji_chu_zhuang_tai.recentTracks,
      listeningDays: Array.isArray(shu_ru_zhuang_tai.listeningDays)
        ? shu_ru_zhuang_tai.listeningDays.filter(xiang => typeof xiang === 'string')
        : ji_chu_zhuang_tai.listeningDays,
      playProgress:
        shu_ru_zhuang_tai.playProgress && typeof shu_ru_zhuang_tai.playProgress === 'object' && !Array.isArray(shu_ru_zhuang_tai.playProgress)
          ? shu_ru_zhuang_tai.playProgress
          : null,
      dislikeList: Array.isArray(shu_ru_zhuang_tai.dislikeList)
        ? shu_ru_zhuang_tai.dislikeList.filter(xiang => typeof xiang === 'string')
        : ji_chu_zhuang_tai.dislikeList,
      searchHistory: Array.isArray(shu_ru_zhuang_tai.searchHistory)
        ? shu_ru_zhuang_tai.searchHistory.filter(xiang => typeof xiang === 'string')
        : ji_chu_zhuang_tai.searchHistory,
      userApis: gui_fan_zi_ding_yi_yin_yuan,
      deletedPlaylistIds: xian_liang_yi_shan_ge_dan,
      recommendationFeedback: tui_jian_fan_kui_shu_ru
        ? {
            ...mo_ren_tui_jian_fan_kui,
            ...tui_jian_fan_kui_shu_ru,
            dislikedTrackIds: Array.isArray(tui_jian_fan_kui_shu_ru.dislikedTrackIds)
              ? tui_jian_fan_kui_shu_ru.dislikedTrackIds.slice(-500)
              : mo_ren_tui_jian_fan_kui.dislikedTrackIds,
            dislikedArtists:
              tui_jian_fan_kui_shu_ru.dislikedArtists && typeof tui_jian_fan_kui_shu_ru.dislikedArtists === 'object'
                ? { ...tui_jian_fan_kui_shu_ru.dislikedArtists }
                : mo_ren_tui_jian_fan_kui.dislikedArtists,
            skippedTracks:
              tui_jian_fan_kui_shu_ru.skippedTracks && typeof tui_jian_fan_kui_shu_ru.skippedTracks === 'object'
                ? { ...tui_jian_fan_kui_shu_ru.skippedTracks }
                : mo_ren_tui_jian_fan_kui.skippedTracks,
            recentImpressions:
              tui_jian_fan_kui_shu_ru.recentImpressions && typeof tui_jian_fan_kui_shu_ru.recentImpressions === 'object'
                ? { ...tui_jian_fan_kui_shu_ru.recentImpressions }
                : mo_ren_tui_jian_fan_kui.recentImpressions,
          }
        : mo_ren_tui_jian_fan_kui,
      dailyRecommendationCache:
        shu_ru_zhuang_tai.dailyRecommendationCache && typeof shu_ru_zhuang_tai.dailyRecommendationCache === 'object'
          ? shu_ru_zhuang_tai.dailyRecommendationCache
          : ji_chu_zhuang_tai.dailyRecommendationCache,
      setting: { ...ji_chu_zhuang_tai.setting, ...(shu_ru_zhuang_tai.setting ?? {}) },
      listeningEvents: Array.isArray(shu_ru_zhuang_tai.listeningEvents)
        ? shu_ru_zhuang_tai.listeningEvents.filter(Boolean).slice(-3000)
        : ji_chu_zhuang_tai.listeningEvents,
      downloads: Array.isArray(shu_ru_zhuang_tai.downloads) ? shu_ru_zhuang_tai.downloads : ji_chu_zhuang_tai.downloads,
      customLyrics:
        shu_ru_zhuang_tai.customLyrics && typeof shu_ru_zhuang_tai.customLyrics === 'object'
          ? { ...shu_ru_zhuang_tai.customLyrics }
          : ji_chu_zhuang_tai.customLyrics,
      immersive: {
        ...mo_ren_chen_jin_shi,
        ...chen_jin_shi_shu_ru,
        reactiveVisuals: { ...mo_ren_chen_jin_shi.reactiveVisuals, ...yin_xiao_dong_xiao_shu_ru },
      },
      accountSyncState: { ...ji_chu_zhuang_tai.accountSyncState, ...(shu_ru_zhuang_tai.accountSyncState ?? {}) },
      domainUpdatedAt: { ...ji_chu_zhuang_tai.domainUpdatedAt, ...(shu_ru_zhuang_tai.domainUpdatedAt ?? {}) },
    }
  }

  private biao_ji_tong_bu_yu_geng_xin(tong_bu_yu: SyncDomain | null): void {
    if (!tong_bu_yu) return
    this.dang_qian_shu_ju.domainUpdatedAt = {
      ...(this.dang_qian_shu_ju.domainUpdatedAt ?? {}),
      [tong_bu_yu]: Date.now(),
    }
  }

  private du_qu_ci_pan_shu_ju(): Partial<Store> {
    if (!existsSync(this.filePath)) return {}
    try {
      const jie_xi_dui_xiang = JSON.parse(readFileSync(this.filePath, 'utf8')) as Record<string, unknown>
      if (typeof jie_xi_dui_xiang.encryptedAccountSession === 'string' && shi_fou_ke_yong_an_quan_cun_chu()) {
        try {
          jie_xi_dui_xiang.accountSession = JSON.parse(
            safeStorage.decryptString(Buffer.from(jie_xi_dui_xiang.encryptedAccountSession, 'base64')),
          )
        } catch {
          jie_xi_dui_xiang.accountSession = null
        }
      }
      delete jie_xi_dui_xiang.encryptedAccountSession
      return jie_xi_dui_xiang as Partial<Store>
    } catch {
      return {}
    }
  }

  flushSync(): void {
    if (this.chi_jiu_hua_ding_shi_qi) clearTimeout(this.chi_jiu_hua_ding_shi_qi)
    this.chi_jiu_hua_ding_shi_qi = null
    const mu_biao_ban_ben_hao = ++this.dai_xie_ban_ben_hao
    this.tong_bu_xie_ru_ji_yuan += 1
    const xu_lie_hua_nei_rong = this.xu_lie_hua_zhuang_tai()
    this.tong_bu_xie_ru_ci_pan(xu_lie_hua_nei_rong)
    this.yi_xie_ban_ben_hao = Math.max(this.yi_xie_ban_ben_hao, mu_biao_ban_ben_hao)
  }

  async flush(): Promise<void> {
    if (this.chi_jiu_hua_ding_shi_qi) clearTimeout(this.chi_jiu_hua_ding_shi_qi)
    this.chi_jiu_hua_ding_shi_qi = null
    const mu_biao_ban_ben_hao = this.dai_xie_ban_ben_hao
    const dang_qian_ji_yuan = this.tong_bu_xie_ru_ji_yuan
    const xu_lie_hua_nei_rong = this.xu_lie_hua_zhuang_tai()
    const xie_ru_ren_wu = this.chi_jiu_hua_dui_lie.then(async () => {
      await mkdir(dirname(this.filePath), { recursive: true })
      const lin_shi_wen_jian = `${this.filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
      try {
        await writeFile(lin_shi_wen_jian, xu_lie_hua_nei_rong, 'utf8')
        if (dang_qian_ji_yuan !== this.tong_bu_xie_ru_ji_yuan || mu_biao_ban_ben_hao < this.yi_xie_ban_ben_hao) {
          await unlink(lin_shi_wen_jian).catch(() => undefined)
          return
        }
        await rename(lin_shi_wen_jian, this.filePath)
        this.yi_xie_ban_ben_hao = Math.max(this.yi_xie_ban_ben_hao, mu_biao_ban_ben_hao)
      } catch (cuo_wu) {
        const xi_tong_cuo_wu_ma = (cuo_wu as NodeJS.ErrnoException).code
        if (xi_tong_cuo_wu_ma !== 'EPERM' && xi_tong_cuo_wu_ma !== 'EBUSY') throw cuo_wu
        if (dang_qian_ji_yuan !== this.tong_bu_xie_ru_ji_yuan || mu_biao_ban_ben_hao < this.yi_xie_ban_ben_hao) {
          await unlink(lin_shi_wen_jian).catch(() => undefined)
          return
        }
        await writeFile(this.filePath, xu_lie_hua_nei_rong, 'utf8')
        await unlink(lin_shi_wen_jian).catch(() => undefined)
        this.yi_xie_ban_ben_hao = Math.max(this.yi_xie_ban_ben_hao, mu_biao_ban_ben_hao)
      }
    })
    this.chi_jiu_hua_dui_lie = xie_ru_ren_wu.catch(() => undefined)
    await xie_ru_ren_wu
    if (this.dai_xie_ban_ben_hao > mu_biao_ban_ben_hao) await this.flush()
  }

  private diao_du_chi_jiu_hua(): void {
    this.dai_xie_ban_ben_hao += 1
    if (this.chi_jiu_hua_ding_shi_qi) clearTimeout(this.chi_jiu_hua_ding_shi_qi)
    this.chi_jiu_hua_ding_shi_qi = setTimeout(() => {
      this.chi_jiu_hua_ding_shi_qi = null
      void this.flush().catch(cuo_wu =>
        console.warn('[storage] 异步持久化失败:', cuo_wu instanceof Error ? cuo_wu.message : String(cuo_wu)),
      )
    }, 300)
  }

  private xu_lie_hua_zhuang_tai(): string {
    const dai_luo_pan_dui_xiang = { ...this.dang_qian_shu_ju } as Record<string, unknown>
    if (dai_luo_pan_dui_xiang.accountSession && shi_fou_ke_yong_an_quan_cun_chu()) {
      dai_luo_pan_dui_xiang.encryptedAccountSession = safeStorage
        .encryptString(JSON.stringify(dai_luo_pan_dui_xiang.accountSession))
        .toString('base64')
      delete dai_luo_pan_dui_xiang.accountSession
    }
    return JSON.stringify(dai_luo_pan_dui_xiang, null, 2)
  }

  private tong_bu_xie_ru_ci_pan(xu_lie_hua_nei_rong: string): void {
    const lin_shi_wen_jian = `${this.filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
    writeFileSync(lin_shi_wen_jian, xu_lie_hua_nei_rong, 'utf8')
    try {
      renameSync(lin_shi_wen_jian, this.filePath)
    } catch (cuo_wu) {
      const xi_tong_cuo_wu_ma = (cuo_wu as NodeJS.ErrnoException).code
      if (xi_tong_cuo_wu_ma !== 'EPERM' && xi_tong_cuo_wu_ma !== 'EBUSY') throw cuo_wu
      writeFileSync(this.filePath, xu_lie_hua_nei_rong, 'utf8')
      try {
        unlinkSync(lin_shi_wen_jian)
      } catch {
        // 忽略临时文件清理异常
      }
    }
  }
}
