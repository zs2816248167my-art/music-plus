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

const RESERVED_LIST_IDS = new Set(['default', 'love', 'temp'])

const defaults = (): Store => ({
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
  listeningEvents: [],
  downloads: [],
  customLyrics: {},
  immersive: structuredClone(DEFAULT_IMMERSIVE_CONFIG),
})

const domainForKey = (key: keyof Store): SyncDomain | null => {
  if (key === 'userList' || key === 'lists' || key === 'playlistCovers') return 'playlists'
  if (key === 'recentTracks' || key === 'listeningDays' || key === 'playProgress' || key === 'listeningEvents') return 'recentTracks'
  if (key === 'dislikeList' || key === 'searchHistory' || key === 'recommendationFeedback') return 'preferences'
  if (key === 'userApis' || key === 'selectedApiId') return 'userApis'
  if (key === 'setting' || key === 'theme' || key === 'fontSize') return 'settings'
  return null
}

const canUseSafeStorage = (): boolean => {
  try {
    return Boolean(safeStorage?.isEncryptionAvailable?.())
  } catch {
    return false
  }
}

const getDefaultDirectory = (): string => {
  try {
    return app.getPath('userData')
  } catch {
    return join(process.cwd(), '.music-plus-data')
  }
}

export class JsonStorage {
  readonly filePath: string
  private data: Store
  private persistTimer: ReturnType<typeof setTimeout> | null = null
  private persistQueue: Promise<void> = Promise.resolve()
  private pendingVersion = 0
  private persistedVersion = 0
  private syncEpoch = 0

  constructor(directory = getDefaultDirectory()) {
    mkdirSync(directory, { recursive: true })
    this.filePath = join(directory, 'music-plus.json')
    this.data = this.normalize({ ...defaults(), ...this.read() })
    this.flushSync()
  }

  get(): Store {
    return structuredClone(this.data)
  }

  getSnapshot(): Readonly<Store> {
    return this.data
  }

  set(key: keyof Store, value: unknown): Store {
    const current = this.data[key]
    const next = key === 'setting' && value && typeof value === 'object'
      ? { ...(current as Record<string, unknown>), ...(value as Record<string, unknown>) }
      : key === 'immersive' && value && typeof value === 'object'
        ? {
            ...(current as Record<string, unknown>),
            ...(value as Record<string, unknown>),
            reactiveVisuals: {
              ...((current as Partial<ImmersiveConfig>)?.reactiveVisuals ?? {}),
              ...((value as Partial<ImmersiveConfig>).reactiveVisuals ?? {}),
            },
          }
        : value
    ;(this.data as unknown as Record<string, unknown>)[key] = next
    this.data = this.normalize(this.data)
    this.touchDomain(domainForKey(key))
    this.schedulePersist()
    return this.get()
  }

  patch(values: Partial<Store>): Store {
    const changedDomains = new Set<SyncDomain>()
    for (const [key, value] of Object.entries(values) as Array<[keyof Store, unknown]>) {
      const domain = domainForKey(key)
      if (domain) changedDomains.add(domain)
      if (key === 'setting' && value && typeof value === 'object') {
        this.data.setting = { ...this.data.setting, ...(value as Record<string, unknown>) }
      } else if (key === 'immersive' && value && typeof value === 'object') {
        this.data.immersive = {
          ...this.data.immersive,
          ...(value as Record<string, unknown>),
          reactiveVisuals: {
            ...(this.data.immersive?.reactiveVisuals ?? {}),
            ...((value as Partial<ImmersiveConfig>).reactiveVisuals ?? {}),
          },
        } as ImmersiveConfig
      } else {
        ;(this.data as unknown as Record<string, unknown>)[key] = value
      }
    }
    for (const domain of changedDomains) this.touchDomain(domain)
    this.data = this.normalize(this.data)
    this.schedulePersist()
    return this.get()
  }

  private normalize(value: Partial<Store>): Store {
    const base = defaults()
    const lists = { ...base.lists, ...(value.lists ?? {}) }
    const userList = (value.userList ?? base.userList).filter(item => item && !RESERVED_LIST_IDS.has(String(item.id)))
    const selectedApiId = typeof value.selectedApiId === 'string' && (
      isBuiltinUserApiId(value.selectedApiId) || (value.userApis ?? []).some(api => api.id === value.selectedApiId)
    ) ? value.selectedApiId : BUILTIN_USER_API_ID
    const allowedThemes = new Set(['midnight', 'aurora', 'vinyl', 'light'])
    const theme = typeof value.theme === 'string' && allowedThemes.has(value.theme) ? value.theme : base.theme
    const immersiveInput = value.immersive && typeof value.immersive === 'object' ? value.immersive as Partial<ImmersiveConfig> : {}
    const reactiveInput = immersiveInput.reactiveVisuals && typeof immersiveInput.reactiveVisuals === 'object' ? immersiveInput.reactiveVisuals as Partial<ReactiveVisualsConfig> : {}
    const baseImmersive = base.immersive ?? DEFAULT_IMMERSIVE_CONFIG
    const baseFeedback: RecommendationFeedbackState = base.recommendationFeedback ?? { dislikedTrackIds: [], dislikedArtists: {}, skippedTracks: {}, recentImpressions: {}, explorationSuccessCount: 0, explorationTotalCount: 0, updatedAt: 0 }
    const feedbackInput = value.recommendationFeedback && typeof value.recommendationFeedback === 'object' ? value.recommendationFeedback : null
    return {
      ...base,
      ...value,
      theme,
      selectedApiId,
      userList,
      lists,
      localTracks: value.localTracks ?? base.localTracks,
      playlistCovers: value.playlistCovers ?? base.playlistCovers,
      recommendationFeedback: feedbackInput
        ? {
            ...baseFeedback,
            ...feedbackInput,
            dislikedTrackIds: Array.isArray(feedbackInput.dislikedTrackIds) ? feedbackInput.dislikedTrackIds.slice(-500) : baseFeedback.dislikedTrackIds,
            dislikedArtists: feedbackInput.dislikedArtists && typeof feedbackInput.dislikedArtists === 'object' ? { ...feedbackInput.dislikedArtists } : baseFeedback.dislikedArtists,
            skippedTracks: feedbackInput.skippedTracks && typeof feedbackInput.skippedTracks === 'object' ? { ...feedbackInput.skippedTracks } : baseFeedback.skippedTracks,
            recentImpressions: feedbackInput.recentImpressions && typeof feedbackInput.recentImpressions === 'object' ? { ...feedbackInput.recentImpressions } : baseFeedback.recentImpressions,
          }
        : baseFeedback,
      dailyRecommendationCache: value.dailyRecommendationCache && typeof value.dailyRecommendationCache === 'object' ? value.dailyRecommendationCache : base.dailyRecommendationCache,
      setting: { ...base.setting, ...(value.setting ?? {}) },
      listeningEvents: Array.isArray(value.listeningEvents) ? value.listeningEvents.filter(Boolean).slice(-3000) : base.listeningEvents,
      downloads: Array.isArray(value.downloads) ? value.downloads : base.downloads,
      customLyrics: value.customLyrics && typeof value.customLyrics === 'object' ? { ...value.customLyrics } : base.customLyrics,
      immersive: {
        ...baseImmersive,
        ...immersiveInput,
        reactiveVisuals: { ...baseImmersive.reactiveVisuals, ...reactiveInput },
      },
      accountSyncState: { ...base.accountSyncState, ...(value.accountSyncState ?? {}) },
      domainUpdatedAt: { ...base.domainUpdatedAt, ...(value.domainUpdatedAt ?? {}) },
    }
  }

  private touchDomain(domain: SyncDomain | null): void {
    if (!domain) return
    this.data.domainUpdatedAt = { ...(this.data.domainUpdatedAt ?? {}), [domain]: Date.now() }
  }

  private read(): Partial<Store> {
    if (!existsSync(this.filePath)) return {}
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as Record<string, unknown>
      if (typeof parsed.encryptedAccountSession === 'string' && canUseSafeStorage()) {
        try {
          parsed.accountSession = JSON.parse(safeStorage.decryptString(Buffer.from(parsed.encryptedAccountSession, 'base64')))
        } catch {
          parsed.accountSession = null
        }
      }
      delete parsed.encryptedAccountSession
      return parsed as Partial<Store>
    } catch {
      return {}
    }
  }

  flushSync(): void {
    if (this.persistTimer) clearTimeout(this.persistTimer)
    this.persistTimer = null
    const version = ++this.pendingVersion
    this.syncEpoch += 1
    const persisted = this.serialize()
    this.writeSync(persisted)
    this.persistedVersion = Math.max(this.persistedVersion, version)
  }

  async flush(): Promise<void> {
    if (this.persistTimer) clearTimeout(this.persistTimer)
    this.persistTimer = null
    const version = this.pendingVersion
    const epoch = this.syncEpoch
    const persisted = this.serialize()
    const task = this.persistQueue.then(async () => {
      await mkdir(dirname(this.filePath), { recursive: true })
      const temporary = `${this.filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
      try {
        await writeFile(temporary, persisted, 'utf8')
        if (epoch !== this.syncEpoch || version < this.persistedVersion) {
          await unlink(temporary).catch(() => undefined)
          return
        }
        await rename(temporary, this.filePath)
        this.persistedVersion = Math.max(this.persistedVersion, version)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EPERM' && (error as NodeJS.ErrnoException).code !== 'EBUSY') throw error
        if (epoch !== this.syncEpoch || version < this.persistedVersion) {
          await unlink(temporary).catch(() => undefined)
          return
        }
        await writeFile(this.filePath, persisted, 'utf8')
        await unlink(temporary).catch(() => undefined)
        this.persistedVersion = Math.max(this.persistedVersion, version)
      }
    })
    this.persistQueue = task.catch(() => undefined)
    await task
    if (this.pendingVersion > version) await this.flush()
  }

  private schedulePersist(): void {
    this.pendingVersion += 1
    if (this.persistTimer) clearTimeout(this.persistTimer)
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null
      void this.flush().catch(error => console.warn('[storage] async flush failed:', error instanceof Error ? error.message : String(error)))
    }, 300)
  }

  private serialize(): string {
    const persisted = { ...this.data } as Record<string, unknown>
    if (persisted.accountSession && canUseSafeStorage()) {
      persisted.encryptedAccountSession = safeStorage.encryptString(JSON.stringify(persisted.accountSession)).toString('base64')
      delete persisted.accountSession
    }
    return JSON.stringify(persisted, null, 2)
  }

  private writeSync(payload: string): void {
    const temporary = `${this.filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
    writeFileSync(temporary, payload, 'utf8')
    try {
      renameSync(temporary, this.filePath)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EPERM' && (error as NodeJS.ErrnoException).code !== 'EBUSY') throw error
      writeFileSync(this.filePath, payload, 'utf8')
      try { unlinkSync(temporary) } catch {}
    }
  }
}
