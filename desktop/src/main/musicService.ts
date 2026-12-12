import { createCipheriv, createHash } from 'node:crypto'
import type { AudioQuality, ArtistAlbumItem, ArtistDetailResult, ChartInfo, CommentItem, CommentPageResult, FMNextResult, OfficialSongInfo, OnlineMusicSource, PlaylistCard, PlaylistDetailResult, PlaylistTagGroup, PlaylistTagItem, RecommendationFeedbackPayload, RecommendResult, ResolveResult, SearchResult, Track } from '../shared/ipcTypes'
import { applyFMFeedback, createEmptyFeedbackState, createFMSession, getTimeBucket, parsePlayCount, recommendPlaylists, recommendTracks, recordFeedbackAction, rerankFMQueue, type CanonicalPlaylist, type CanonicalTrack, type FMSession, type ListeningSignal, type RecommendationProvider } from '../../../shared/recommendation'
import { computeListeningReport, inferTrackLanguage, inferTrackStyles } from './listeningStats'
import type { Store } from './storage'
import type { UserApiManager } from './userApiSandbox'
import type { AudioProxy } from './audioProxy'
import { SWRCache } from './cache'
import { readTrackMetadata } from '../shared/trackMetadata'

declare const require: NodeRequire

const sdk = require('./sdkBundle.cjs') as {
  sdkSources: Record<string, any>
  BUILTIN_USER_API_ID: string
  rankMusicVersions: (track: Track, candidates: Track[]) => Track[]
  getMusicIdentity: (track: Track) => unknown
  musicVersionScore: (track: Track, candidate: Track) => number
}

const sdkSources = sdk.sdkSources
const onlineSources = ['kw', 'kg', 'tx', 'wy', 'mg'] as const
const qualityOrder: Record<AudioQuality, AudioQuality[]> = {
  '128k': ['128k', '320k', 'flac', 'flac24bit'],
  '320k': ['320k', '128k', 'flac', 'flac24bit'],
  flac: ['flac', '320k', '128k', 'flac24bit'],
  flac24bit: ['flac24bit', 'flac', '320k', '128k'],
}

const stringValue = (value: unknown): string => value == null ? '' : String(value)

const localDate = (timestamp: number): string => {
  const date = new Date(timestamp)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

const canonicalTrack = (track: Track): CanonicalTrack => ({
  id: String(track.id),
  source: String(track.source),
  name: track.name,
  singer: track.singer,
  albumName: track.albumName,
  interval: track.interval,
  img: track.img,
  raw: track,
})

const desktopTrack = (track: CanonicalTrack): Track => ({ ...(track.raw && typeof track.raw === 'object' ? track.raw as Track : {}), id: String(track.id), source: track.source, name: track.name, singer: track.singer, albumName: track.albumName, interval: track.interval == null ? undefined : String(track.interval), img: track.img })

const canonicalPlaylist = (playlist: PlaylistCard): CanonicalPlaylist => ({ id: playlist.id, source: playlist.source, name: playlist.name, author: playlist.author, desc: playlist.desc, cover: playlist.cover, playCount: parsePlayCount(playlist.playCount), total: playlist.total, raw: playlist })

export function buildSignalsFromState(state: Store): ListeningSignal[] {
  const byKey = new Map<string, ListeningSignal>()
  const ensure = (track: Track, playedAt = 0): ListeningSignal => {
    const key = `${track.source}:${track.id}`
    const existing = byKey.get(key)
    if (existing) return existing
    const value: ListeningSignal = { track: canonicalTrack(track), playedAt: playedAt || track.playedAt || 0, playCount: 0, listenedSeconds: 0, measuredSessions: 0, measuredListenedSeconds: 0, completedCount: 0 }
    byKey.set(key, value)
    return value
  }
  for (const track of state.recentTracks ?? []) {
    const signal = ensure(track, track.playedAt)
    signal.playCount = Math.max(signal.playCount ?? 0, 1)
    signal.measuredSessions = Math.max(signal.measuredSessions ?? 0, 1)
    signal.playedAt = Math.max(signal.playedAt, track.playedAt ?? 0)
  }
  for (const event of state.listeningEvents ?? []) {
    const track = normalizeTrack({ id: event.trackId, name: event.name, singer: event.singer, albumName: event.albumName, source: event.source, interval: event.interval, img: event.img }, event.source)
    const signal = ensure(track, event.playedAt)
    signal.playCount = (signal.playCount ?? 0) + 1
    signal.measuredSessions = (signal.measuredSessions ?? 0) + 1
    signal.listenedSeconds = (signal.listenedSeconds ?? 0) + Math.max(0, Number(event.durationSec) || 0)
    signal.measuredListenedSeconds = signal.listenedSeconds
    signal.playedAt = Math.max(signal.playedAt, event.playedAt || 0)
    const duration = parseDurationSeconds(track.interval)
    if (duration > 0 && Number(event.durationSec) >= duration * 0.8) signal.completedCount = (signal.completedCount ?? 0) + 1
  }
  const loved = new Set((state.lists?.love ?? []).map(track => `${track.source}:${track.id}`))
  const playlistTrackKeys = new Set<string>()
  for (const list of Object.entries(state.lists ?? {})) {
    if (list[0] === 'love' || list[0] === 'default' || list[0] === 'temp') continue
    for (const track of list[1] ?? []) playlistTrackKeys.add(`${track.source}:${track.id}`)
  }
  for (const signal of byKey.values()) {
    const key = `${signal.track.source}:${signal.track.id}`
    signal.isFavorite = loved.has(key)
    signal.inUserPlaylist = playlistTrackKeys.has(key)
  }
  return [...byKey.values()].sort((a, b) => b.playedAt - a.playedAt)
}

const parseDurationSeconds = (value: string | number | undefined): number => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  const parts = String(value ?? '').split(':').map(Number)
  if (!parts.length || parts.some(part => !Number.isFinite(part))) return 0
  return parts.reduce((total, part) => total * 60 + part, 0)
}

const unwrap = (value: any): any => value?.data ?? value?.result ?? value

export function parsePlaylistInput(input: string, fallbackSource: OnlineMusicSource = 'wy'): { source: OnlineMusicSource; id: string } | null {
  const value = String(input ?? '').trim()
  if (!value) return null
  if (/^\d+$/.test(value)) return { source: fallbackSource, id: value }
  let url: URL
  try { url = new URL(value) } catch { return null }
  const host = url.hostname.toLowerCase()
  const source: OnlineMusicSource | null = host.includes('163.com') ? 'wy' : host.includes('y.qq.com') || host.includes('qq.com') ? 'tx' : host.includes('kuwo.cn') ? 'kw' : host.includes('kugou.com') ? 'kg' : host.includes('migu.cn') ? 'mg' : null
  if (!source) return null
  const hashQuery = url.hash.includes('?') ? new URLSearchParams(url.hash.slice(url.hash.indexOf('?') + 1)) : null
  const queryId = url.searchParams.get('id') || url.searchParams.get('playlistId') || url.searchParams.get('listid') || hashQuery?.get('id') || hashQuery?.get('playlistId') || hashQuery?.get('listid')
  const combinedPath = `${url.pathname} ${url.hash}`
  const pathMatch = combinedPath.match(/(?:playlist|playlist_detail|list|songlist)[\\/_-]?(\d+)/i)
  const id = queryId || pathMatch?.[1] || combinedPath.match(/(\d{4,})/)?.[1]
  return id ? { source, id } : null
}

export function normalizeTrack(raw: any, source: string): Track {
  const meta = raw?.meta && typeof raw.meta === 'object' ? raw.meta : {}
  const value = { ...meta, ...(raw ?? {}) }
  const songmid = value.songmid ?? meta.songId ?? value.songId ?? value.id
  const id = stringValue(value.id ?? (songmid ? `${source}_${songmid}` : value.hash ?? meta.id))
  const { picUrl, ...metadata } = readTrackMetadata(value, value.source ?? source)
  const types = value.types ?? meta.qualitys ?? []
  const _types = value._types ?? meta._qualitys ?? {}
  const track: Track = {
    ...raw,
    id: id || `${source}:${stringValue(value.name ?? value.songname)}`,
    songmid,
    source: value.source ?? source,
    ...metadata,
    albumMid: value.albumMid ?? meta.albumMid,
    hash: value.hash ?? meta.hash,
    strMediaMid: value.strMediaMid ?? meta.strMediaMid,
    songId: value.songId ?? meta.id,
    copyrightId: value.copyrightId ?? meta.copyrightId,
    lrcUrl: value.lrcUrl ?? meta.lrcUrl,
    mrcUrl: value.mrcUrl ?? meta.mrcUrl,
    trcUrl: value.trcUrl ?? meta.trcUrl,
    types,
    _types,
    meta: {
      ...meta,
      songId: songmid,
      albumName: metadata.albumName,
      picUrl,
      albumId: metadata.albumId,
      albumMid: value.albumMid ?? meta.albumMid,
      qualitys: value.qualitys ?? types,
      _qualitys: value._qualitys ?? _types,
      hash: value.hash ?? meta.hash,
      strMediaMid: value.strMediaMid ?? meta.strMediaMid,
      id: value.songId ?? meta.id,
      copyrightId: value.copyrightId ?? meta.copyrightId,
      lrcUrl: value.lrcUrl ?? meta.lrcUrl,
      mrcUrl: value.mrcUrl ?? meta.mrcUrl,
      trcUrl: value.trcUrl ?? meta.trcUrl,
    },
  }
  return track
}

const normalizeList = (items: any[], source: string): Track[] => items.map(item => normalizeTrack(item, source))

const formatPlaylist = (item: any, source: string): PlaylistCard => ({
  id: stringValue(item.id ?? item.rid),
  name: stringValue(item.name ?? item.title ?? '未命名歌单'),
  cover: stringValue(item.cover ?? item.img ?? item.coverImgUrl ?? item.picUrl ?? item.imgurl),
  author: item.author ?? item.creator?.nickname,
  playCount: item.playCount ?? item.play_count,
  total: item.total ?? item.trackCount,
  desc: item.desc ?? item.description,
  source: source as PlaylistCard['source'],
})

const normalizeResponse = (value: any, source: string): { list: Track[]; total: number; page: number; limit: number } => {
  const body = unwrap(value) ?? {}
  const list = body.list ?? body.songs ?? body.tracks ?? body.data?.list ?? []
  return { list: normalizeList(Array.isArray(list) ? list : [], source), total: Number(body.total ?? body.totalCount ?? list.length), page: Number(body.page ?? 1), limit: Number(body.limit ?? 30) }
}

const formatSeconds = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--/--'
  const m = Math.trunc(seconds / 60)
  const s = Math.trunc(seconds % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const encryptEapi = (path: string, payload: Record<string, unknown>): string => {
  const text = JSON.stringify(payload)
  const digest = createHash('md5').update(`nobody${path}use${text}md5forencrypt`).digest('hex')
  const data = `${path}-36cd479b6b5-${text}-36cd479b6b5-${digest}`
  const cipher = createCipheriv('aes-128-ecb', Buffer.from('e82ckenh8dichen8', 'utf8'), null)
  return Buffer.concat([cipher.update(Buffer.from(data, 'utf8')), cipher.final()]).toString('hex').toUpperCase()
}

const neteaseSearchFallback = async (keyword: string, page: number): Promise<SearchResult> => {
  const response = await fetch('https://interface.music.163.com/eapi/batch', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/60.0.3112.90 Safari/537.36',
      origin: 'https://music.163.com',
      referer: 'https://music.163.com/',
    },
    body: new URLSearchParams({
      params: encryptEapi('/api/cloudsearch/pc', { s: keyword, type: 1, limit: 30, offset: (page - 1) * 30, total: page === 1 }),
    }),
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error(`网易云搜索失败（${response.status}）`)
  const body = await response.json() as any
  const result = body.result ?? body.data?.result ?? {}
  const songs = Array.isArray(result.songs) ? result.songs : []
  const list = songs.map((song: any) => {
    const types: Array<{ type: string; size?: string }> = []
    const _types: Record<string, { size?: string }> = {}
    if (song.hr) { types.push({ type: 'flac24bit' }); _types.flac24bit = {} }
    if (song.sq) { types.push({ type: 'flac' }); _types.flac = {} }
    if (song.h) { types.push({ type: '320k' }); _types['320k'] = {} }
    types.push({ type: '128k' }); _types['128k'] = {}
    return normalizeTrack({
      id: `wy_${song.id}`,
      songmid: song.id,
      songId: song.id,
      name: song.name,
      singer: song.ar?.map((item: any) => item.name).join('、'),
      albumName: song.al?.name,
      albumId: song.al?.id,
      img: song.al?.picUrl,
      interval: song.dt ? formatSeconds(Math.round(song.dt / 1000)) : undefined,
      types,
      _types,
    }, 'wy')
  })
  return { list, total: Number(result.songCount ?? list.length), page, limit: 30, source: 'wy' }
}

const neteasePlaylistFallback = async (id: string, page: number): Promise<PlaylistDetailResult> => {
  const response = await fetch(`https://music.163.com/api/v6/playlist/detail?id=${encodeURIComponent(id)}&n=1000`, { headers: { 'user-agent': 'Mozilla/5.0', referer: 'https://music.163.com/' }, signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`网易云歌单请求失败（${response.status}）`)
  const body = await response.json() as any
  const playlist = body.playlist
  if (!playlist) throw new Error('网易云未返回歌单详情')
  let tracks = Array.isArray(playlist.tracks) ? playlist.tracks : []
  const trackIds: string[] = Array.isArray(playlist.trackIds) ? playlist.trackIds.map((item: any) => stringValue(item?.id ?? item)).filter(Boolean) : []
  const tracksById = new Map<string, any>(tracks.map((song: any) => [stringValue(song?.id), song]))
  const missingIds = trackIds.filter(id => !tracksById.has(id))
  if (missingIds.length) {
    try {
      const detail = await fetch(`https://music.163.com/api/song/detail?ids=${encodeURIComponent(JSON.stringify(missingIds))}`, { headers: { 'user-agent': 'Mozilla/5.0', referer: 'https://music.163.com/' }, signal: AbortSignal.timeout(15000) })
      if (detail.ok) {
        const body = await detail.json() as any
        for (const song of Array.isArray(body.songs) ? body.songs : []) {
          const songId = stringValue(song?.id)
          if (songId && !tracksById.has(songId)) tracksById.set(songId, song)
        }
      }
    } catch {
      // 歌单已返回部分歌曲时保留可用结果。
    }
  }
  if (trackIds.length) {
    const declaredIds = new Set(trackIds)
    tracks = trackIds.flatMap(id => tracksById.has(id) ? [tracksById.get(id)] : [])
      .concat(tracks.filter((song: any) => !declaredIds.has(stringValue(song?.id))))
  }
  const limit = 1000
  return {
    list: normalizeList(tracks.slice((page - 1) * limit, page * limit), 'wy'),
    total: Number(playlist.trackCount ?? (trackIds.length || tracks.length)),
    page,
    limit,
    source: 'wy',
    info: { name: stringValue(playlist.name), cover: stringValue(playlist.coverImgUrl), desc: playlist.description, author: playlist.creator?.nickname, playCount: String(playlist.playCount ?? '') },
  }
}

export class MusicService {
  private readonly apiCache: SWRCache<unknown>
  private readonly resolveCache = new Map<string, { value: ResolveResult; expiresAt: number }>()
  private readonly inFlightResolve = new Map<string, Promise<ResolveResult | null>>()
  private readonly apiSourceFailureMap = new Map<string, { count: number; cooldownUntil: number }>()
  private prefetchActive = 0
  private readonly prefetchWaiters: Array<() => void> = []
  private fmSession: FMSession | null = null
  private fmSource: OnlineMusicSource | null = null
  private fmReplenish: Promise<void> | null = null
  private fmFillInFlight: Promise<void> | null = null
  private readonly fmReasons = new Map<string, string[]>()

  constructor(private readonly store: StoreLike, private readonly userApiManager: UserApiManager, private readonly audioProxy: AudioProxy, cachePath?: string) {
    this.apiCache = new SWRCache({ maxEntries: 512, diskPath: cachePath })
  }

  async warmup(source: OnlineMusicSource = 'wy'): Promise<void> {
    await Promise.allSettled([
      this.hotSearch(source),
      this.charts(source),
      this.playlists(source),
      this.playlistTags(source),
    ])
  }

  async prefetchDetail(source: OnlineMusicSource, kind: 'playlist' | 'chartTracks', id: string): Promise<void> {
    if (!id) return
    if (kind === 'playlist') await this.playlist(source, id, 1)
    else await this.chartTracks(source, id, 1)
  }

  private cache<T>(key: string, loader: () => Promise<T>, freshTtlMs: number, staleTtlMs: number, refresh = false, persist = false): Promise<T> {
    return this.apiCache.get(key, loader, { freshTtlMs, staleTtlMs, refresh, persist }) as Promise<T>
  }

  private readStore(): Store {
    return this.store.getSnapshot?.() ?? this.store.get()
  }

  async playlists(source: string, sortId?: string, page = 1, tagId?: string, options?: { refresh?: boolean }): Promise<{ list: PlaylistCard[]; sortList: Array<{ id: string; name: string }>; total: number; page: number }> {
    const key = `playlists:${source}:${sortId ?? ''}:${page}:${tagId ?? ''}`
    return this.cache(key, () => this.playlistsFresh(source, sortId, page, tagId), 5 * 60_000, 30 * 60_000, options?.refresh, true)
  }

  private async playlistsFresh(source: string, sortId?: string, page = 1, tagId?: string): Promise<{ list: PlaylistCard[]; sortList: Array<{ id: string; name: string }>; total: number; page: number }> {
    const sdkSource = sdkSources[source]
    if (!sdkSource?.songList?.getList) throw new Error('音乐平台不支持歌单')
    const actualSortId = sortId ?? sdkSource.songList.sortList?.[0]?.id ?? 'hot'
    const result = await sdkSource.songList.getList(actualSortId, tagId ?? '', page)
    const body = unwrap(result) ?? {}
    const rawList = Array.isArray(body.list) ? body.list : []
    const sortList = (sdkSource.songList.sortList ?? body.sortList ?? []).map((item: any) => ({ id: stringValue(item.id ?? item.tid), name: stringValue(item.name) }))
    return { list: rawList.map((item: any) => formatPlaylist(item, source)), sortList, total: Number(body.total ?? rawList.length), page }
  }

  async hotSearch(source: OnlineMusicSource, options?: { refresh?: boolean }): Promise<string[]> {
    return this.cache(`hotSearch:${source}`, () => this.hotSearchFresh(source), 15 * 60_000, 2 * 60 * 60_000, options?.refresh, true)
  }

  private async hotSearchFresh(source: OnlineMusicSource): Promise<string[]> {
    const target = sdkSources[source]
    const candidates: Array<() => Promise<any>> = []
    if (typeof target?.hotSearch?.getList === 'function') candidates.push(() => target.hotSearch.getList())
    if (typeof target?.musicSearch?.hotSearch === 'function') candidates.push(() => target.musicSearch.hotSearch())
    if (typeof target?.musicSearch?.getHotSearch === 'function') candidates.push(() => target.musicSearch.getHotSearch())
    for (const run of candidates) {
      try {
        const raw = await run()
        const awaited = raw?.promise ? await raw.promise : raw
        const value = unwrap(awaited)
        const list = Array.isArray(value) ? value : value?.list ?? value?.data ?? value?.hotSearchList ?? []
        const words = list.map((item: any) => typeof item === 'string' ? item : stringValue(item?.name ?? item?.keyword ?? item?.searchWord ?? item?.first)).filter(Boolean)
        if (words.length) return words
      } catch { /* 尝试下一个兼容接口 */ }
    }
    return []
  }

  async tipSearch(keyword: string, source: OnlineMusicSource, options?: { refresh?: boolean }): Promise<string[]> {
    const trimmed = keyword.trim()
    if (!trimmed) return []
    return this.cache(`tipSearch:${source}:${trimmed.toLowerCase()}`, () => this.tipSearchFresh(trimmed, source), 5 * 60_000, 20 * 60_000, options?.refresh)
  }

  private async tipSearchFresh(trimmed: string, source: OnlineMusicSource): Promise<string[]> {
    const sourcesToTry: OnlineMusicSource[] = [source, ...(source === 'kw' ? [] : ['kw' as OnlineMusicSource])]
    const runs: Array<() => Promise<string[]>> = []
    for (const src of sourcesToTry) {
      const target = sdkSources[src]
      const candidates: Array<() => Promise<any>> = []
      if (typeof target?.tipSearch?.search === 'function') candidates.push(() => target.tipSearch.search(trimmed))
      if (typeof target?.musicSearch?.tipSearch === 'function') candidates.push(() => target.musicSearch.tipSearch(trimmed))
      for (const run of candidates) runs.push(async () => {
        const raw = await run()
        const awaited = raw?.promise ? await raw.promise : raw
        const value = unwrap(awaited)
        const list = Array.isArray(value) ? value : value?.list ?? value?.data ?? value?.suggestions ?? []
        const words = list.map((item: any) => typeof item === 'string' ? item : stringValue(item?.name ?? item?.keyword ?? item?.word)).filter(Boolean)
        if (!words.length) throw new Error('empty tip result')
        return words.slice(0, 10)
      })
    }
    if (!runs.length) return []
    try { return await Promise.any(runs.map(run => run())) } catch { return [] }
  }

  async searchPlaylists(keyword: string, source: OnlineMusicSource, page = 1, options?: { refresh?: boolean }): Promise<{ list: PlaylistCard[]; total: number; page: number }> {
    return this.cache(`searchPlaylists:${source}:${keyword.trim().toLowerCase()}:${page}`, () => this.searchPlaylistsFresh(keyword, source, page), 5 * 60_000, 20 * 60_000, options?.refresh)
  }

  private async searchPlaylistsFresh(keyword: string, source: OnlineMusicSource, page = 1): Promise<{ list: PlaylistCard[]; total: number; page: number }> {
    const search = sdkSources[source]?.songList?.search
    if (typeof search !== 'function') return { list: [], total: 0, page }
    try {
      const body = unwrap(await search.call(sdkSources[source].songList, keyword, page, 30)) ?? {}
      const list = Array.isArray(body.list) ? body.list : body.playlists ?? body.data?.list ?? []
      return { list: list.map((item: any) => formatPlaylist(item, source)), total: Number(body.total ?? list.length), page }
    } catch {
      return { list: [], total: 0, page }
    }
  }

  async playlistTags(source: OnlineMusicSource, options?: { refresh?: boolean }): Promise<{ hotTag: PlaylistTagItem[]; tags: PlaylistTagGroup[] }> {
    return this.cache(`playlistTags:${source}`, () => this.playlistTagsFresh(source), 30 * 60_000, 6 * 60 * 60_000, options?.refresh, true)
  }

  private async playlistTagsFresh(source: OnlineMusicSource): Promise<{ hotTag: PlaylistTagItem[]; tags: PlaylistTagGroup[] }> {
    const target = sdkSources[source]?.songList
    for (const fn of [target?.getTags, target?.tags, sdkSources[source]?.playlistTags]) {
      if (typeof fn !== 'function') continue
      try {
        const body = unwrap(await fn.call(target ?? sdkSources[source])) ?? {}
        const hot = body.hotTag ?? body.hotTags ?? body.hot ?? []
        const groups = body.tags ?? body.list ?? []
        return {
          hotTag: (Array.isArray(hot) ? hot : []).map((item: any) => ({ id: stringValue(item.id ?? item.tagId ?? item.name), name: stringValue(item.name ?? item.tagName) })).filter(item => item.name),
          tags: (Array.isArray(groups) ? groups : []).map((group: any) => ({ name: stringValue(group.name ?? group.title), list: (group.list ?? group.tags ?? []).map((item: any) => ({ id: stringValue(item.id ?? item.tagId ?? item.name), name: stringValue(item.name ?? item.tagName) })).filter((item: PlaylistTagItem) => item.name) })).filter((group: PlaylistTagGroup) => group.name),
        }
      } catch { /* 尝试下一个兼容接口 */ }
    }
    return { hotTag: [], tags: [] }
  }

  async importPlaylist(input: string, fallbackSource?: OnlineMusicSource): Promise<PlaylistDetailResult> {
    const parsed = parsePlaylistInput(input, fallbackSource)
    if (!parsed) throw new Error('无法识别歌单链接或歌单 ID')
    return this.playlist(parsed.source, parsed.id)
  }

  async playlist(source: string, id: string, page = 1, options?: { refresh?: boolean }): Promise<PlaylistDetailResult> {
    return this.cache(`playlist:${source}:${id}:${page}`, () => this.playlistFresh(source, id, page), 5 * 60_000, 30 * 60_000, options?.refresh)
  }

  private async playlistFresh(source: string, id: string, page = 1): Promise<PlaylistDetailResult> {
    try {
      const result = await sdkSources[source]?.songList?.getListDetail(id, page)
      const body = unwrap(result) ?? {}
      const list = normalizeList(Array.isArray(body.list) ? body.list : [], source)
      return { list, total: Number(body.total ?? list.length), page: Number(body.page ?? page), limit: Number(body.limit ?? 1000), source: source as PlaylistDetailResult['source'], info: { name: stringValue(body.info?.name), cover: stringValue(body.info?.cover ?? body.info?.img), desc: body.info?.desc, author: body.info?.author, playCount: body.info?.playCount ?? body.info?.play_count } }
    } catch (error) {
      if (source !== 'wy') throw error
      return neteasePlaylistFallback(id, page)
    }
  }

  async charts(source: string, options?: { refresh?: boolean }): Promise<ChartInfo[]> {
    return this.cache(`charts:${source}`, () => this.chartsFresh(source), 15 * 60_000, 2 * 60 * 60_000, options?.refresh, true)
  }

  private async chartsFresh(source: string): Promise<ChartInfo[]> {
    const leaderboard = sdkSources[source]?.leaderboard
    let result: any
    try { result = await leaderboard?.getBoards?.() } catch { result = null }
    if (!result) result = leaderboard?.list
    const rows = Array.isArray(result) ? result : result?.list ?? result?.boards ?? []
    return rows.map((item: any, index: number) => ({ id: stringValue(item.id ?? item.bangid ?? index), bangid: stringValue(item.bangid ?? item.id), name: stringValue(item.name ?? item.title), source: source as ChartInfo['source'] }))
  }

  async chartTracks(source: string, bangid: string, page = 1, options?: { refresh?: boolean }): Promise<SearchResult> {
    return this.cache(`chartTracks:${source}:${bangid}:${page}`, () => this.chartTracksFresh(source, bangid, page), 5 * 60_000, 30 * 60_000, options?.refresh)
  }

  private async chartTracksFresh(source: string, bangid: string, page = 1): Promise<SearchResult> {
    const result = await sdkSources[source]?.leaderboard?.getList(bangid, page)
    const normalized = normalizeResponse(result, source)
    return { ...normalized, source: source as SearchResult['source'] }
  }

  async comments(track: Track, options?: { source?: 'wy' | 'tx'; type?: 'hot' | 'new'; page?: number; refresh?: boolean }): Promise<CommentPageResult> {
    const source = options?.source ?? (track.source === 'tx' ? 'tx' : 'wy')
    const type = options?.type ?? 'new'
    const page = options?.page ?? 1
    const key = `comments:${source}:${type}:${page}:${track.source}:${track.id}`
    return this.cache(key, () => this.commentsFresh(track, source, type, page), 3 * 60_000, 10 * 60_000, options?.refresh)
  }

  private async commentsFresh(track: Track, source: 'wy' | 'tx', type: 'hot' | 'new', page: number): Promise<CommentPageResult> {
    let matched = track
    if (track.source !== source) {
      const result = await this.search(`${track.name} ${track.singer}`.trim(), source, 1)
      matched = sdk.rankMusicVersions(track, result.list).slice(0, 1)[0]
      if (!matched) throw new Error('未找到对应平台歌曲，无法读取评论')
    }
    const target = sdkSources[source]
    const sdkCommentFn = type === 'hot' ? target?.comment?.getHotComment : target?.comment?.getComment
    if (typeof sdkCommentFn === 'function') {
      try {
        const raw = sdkCommentFn.call(target.comment, this.toSdkTrack(matched), page, 20)
        const awaited = raw?.promise ? await raw.promise : await raw
        const value = unwrap(awaited) ?? {}
        const rows = Array.isArray(value) ? value : value.comments ?? value.list ?? value.data ?? []
        return { list: rows.map((item: any) => this.normalizeComment(item)), total: Number(value.total ?? rows.length), page, limit: 20, source, type, webUrl: this.commentWebUrl(source, matched) }
      } catch { /* 尝试 HTTP 兜底 */ }
    }
    const id = String(matched.songId ?? matched.songmid ?? matched.meta?.songId ?? '').replace(/[^0-9]/g, '')
    if (!id) throw new Error('歌曲缺少可用评论 ID')
    if (source === 'wy') {
      const offset = (page - 1) * 20
      const sortType = type === 'hot' ? 2 : 3
      const response = await fetch(`https://music.163.com/api/v1/resource/comments/R_SO_4_${encodeURIComponent(id)}?limit=20&offset=${offset}&sortType=${sortType}`, { headers: { 'user-agent': 'Mozilla/5.0', referer: 'https://music.163.com/' }, signal: AbortSignal.timeout(15000) })
      if (!response.ok) throw new Error(`网易云评论请求失败（${response.status}）`)
      const body = await response.json() as any
      const rows = Array.isArray(type === 'hot' ? body.hotComments ?? body.comments : body.comments) ? (type === 'hot' ? body.hotComments ?? body.comments : body.comments) : []
      return { list: rows.map((item: any) => this.normalizeComment(item)), total: Number(body.total ?? rows.length), page, limit: 20, source, type, webUrl: this.commentWebUrl(source, matched) }
    }
    const response = await fetch(`https://c.y.qq.com/base/fcgi-bin/fcg_global_comment_h5.fcg?g_tk=5381&loginUin=0&hostUin=0&format=json&inCharset=utf8&outCharset=utf-8&notice=0&needNewCode=1&cid=205360772&reqtype=2&biztype=1&topid=${encodeURIComponent(id)}&cmd=${type === 'hot' ? 8 : 6}&needmusiccrit=1&pagenum=${page - 1}&pagesize=20`, { signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw new Error(`QQ 音乐评论请求失败（${response.status}）`)
    const body = await response.json() as any
    const rows = body.comment?.commentlist ?? body.commentlist ?? []
    return { list: rows.map((item: any) => this.normalizeComment(item)), total: Number(body.comment?.commenttotal ?? rows.length), page, limit: 20, source, type, webUrl: this.commentWebUrl(source, matched) }
  }

  async artist(name: string, source: OnlineMusicSource = 'wy', options?: { refresh?: boolean }): Promise<ArtistDetailResult> {
    return this.cache(`artist:${source}:${name.trim().toLowerCase()}`, () => this.artistFresh(name, source), 10 * 60_000, 30 * 60_000, options?.refresh)
  }

  private async artistFresh(name: string, source: OnlineMusicSource = 'wy'): Promise<ArtistDetailResult> {
    const result = await this.search(name, source, 1)
    const tracks = result.list.filter(track => track.singer.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(track.singer.toLowerCase()))
    const sourceTracks = tracks.length ? tracks : result.list
    const albums = new Map<string, ArtistAlbumItem>()
    for (const track of sourceTracks) {
      const albumName = track.albumName?.trim()
      if (!albumName) continue
      const album = albums.get(albumName) ?? { id: String(track.albumId ?? albumName), name: albumName, cover: track.img, trackCount: 0, tracks: [] }
      album.trackCount += 1
      album.tracks.push(track)
      if (!album.cover && track.img) album.cover = track.img
      albums.set(albumName, album)
    }
    return { name, source, avatar: sourceTracks[0]?.img, totalTracks: sourceTracks.length, tracks: sourceTracks, albums: [...albums.values()] }
  }

  async officialInfo(track: Track): Promise<OfficialSongInfo> {
    const source = typeof track.source === 'string' ? track.source : ''
    const songId = [track.songId, track.songmid, track.meta?.songId, track.id].find(value =>
      typeof value === 'string' ? value.trim() !== '' : typeof value === 'number' && Number.isFinite(value))
    const id = stringValue(songId)
    const webUrl = !id ? undefined : source === 'wy' ? `https://music.163.com/song?id=${encodeURIComponent(id)}` : source === 'tx' ? `https://y.qq.com/n/ryqq/songDetail/${encodeURIComponent(id)}` : source === 'kw' ? `https://www.kuwo.cn/play_detail/${encodeURIComponent(id)}` : source === 'kg' ? `https://www.kugou.com/song/#${encodeURIComponent(id)}` : source === 'mg' ? `https://music.migu.cn/v3/music/song/${encodeURIComponent(id)}` : undefined
    const { name, singer, albumName, interval, img } = readTrackMetadata(track, source)
    const types = Array.isArray(track.types) ? track.types : Array.isArray(track.meta?.qualitys) ? track.meta.qualitys : []
    const qualities = types.flatMap(item => typeof item?.type === 'string' && item.type.trim() ? [item.type] : [])
    return { name, singer, albumName, interval, source, songId: id || undefined, picUrl: img, webUrl, qualities }
  }

  async recommendations(preferredSource?: OnlineMusicSource, options: { refresh?: boolean } = {}): Promise<RecommendResult> {
    const state = this.readStore()
    const source = preferredSource ?? (state.recentTracks.find(track => onlineSources.includes(track.source as any))?.source as OnlineMusicSource | undefined) ?? 'wy'
    const now = Date.now()
    const date = localDate(now)
    const cached = state.dailyRecommendationCache
    const isDisliked = (track: Track, feedback = state.recommendationFeedback): boolean => {
      const key = `${track.source}:${track.id}`
      const legacyKey = `${track.name}@${track.singer}`
      return Boolean(feedback?.dislikedTrackIds?.includes(track.id) || state.dislikeList?.includes(key) || state.dislikeList?.includes(legacyKey))
    }
    if (!options.refresh && cached?.date === date && cached.source === source) {
      return { ...cached.result, songs: cached.result.songs.filter(track => !isDisliked(track)) }
    }

    const signals = buildSignalsFromState(state)
    const provider = this.createProvider(source)
    const feedback = state.recommendationFeedback ?? createEmptyFeedbackState(now)
    const nextPage = cached?.date === date && cached.source === source ? Math.max(1, cached.page + 1) : 1
    const [recommended, playlists] = await Promise.all([
      recommendTracks(provider, signals, { now, feedback, page: nextPage, limit: 30, maxResults: 160 }),
      recommendPlaylists(provider, signals, { now, feedback, page: nextPage, limit: 12, maxResults: 60 }),
    ])
    const songs = recommended.map(item => desktopTrack(item.track)).filter(track => !isDisliked(track, feedback)).slice(0, 30)
    const reasonsByTrackId: Record<string, string[]> = {}
    for (const item of recommended) {
      const track = desktopTrack(item.track)
      const reasons = item.reasons.map(reason => reason.text)
      reasonsByTrackId[`${track.source}:${track.id}`] = reasons
      reasonsByTrackId[track.id] = reasons
    }
    const report = computeListeningReport((state.listeningEvents ?? []).map(event => ({ ...event })), 'year')
    const first = signals[0]?.track
    const result: RecommendResult = {
      songs,
      playlists: playlists.map(canonical => {
        const raw = canonical.raw && typeof canonical.raw === 'object' ? canonical.raw as PlaylistCard : undefined
        const playCount = raw?.playCount ?? (canonical.playCount != null && Number.isFinite(canonical.playCount) ? String(canonical.playCount) : undefined)
        return { ...(raw ?? {}), id: canonical.id, name: canonical.name, source: canonical.source as OnlineMusicSource, cover: canonical.cover ?? '', author: canonical.author, desc: canonical.desc, total: canonical.total, playCount }
      }),
      topLanguage: report.topLanguage?.id ?? (first ? inferTrackLanguage(desktopTrack(first)) : ''),
      topStyle: report.topStyle?.id ?? (first ? inferTrackStyles(desktopTrack(first))[0] : ''),
      source,
      reasonsByTrackId,
      dailyDate: date,
      timeBucket: getTimeBucket(now),
      isColdStart: signals.length === 0,
    }
    const impressions = songs.reduce((current, track) => recordFeedbackAction(current, { type: 'impression', track: canonicalTrack(track), now }), feedback)
    this.store.patch({ dailyRecommendationCache: { date, source, result, page: nextPage }, recommendationFeedback: impressions })
    return result
  }

  async fmNext(preferredSource?: OnlineMusicSource, options: { reset?: boolean } = {}): Promise<FMNextResult> {
    const source = preferredSource ?? 'wy'
    if (!options.reset && this.fmSession && this.fmSource === source && this.fmSession.queue.length >= 15) {
      const result = this.takeFMQueue()
      if (this.fmSession.queue.length < 20) void this.replenishFM(source)
      return result
    }
    const state = this.readStore()
    if (options.reset || !this.fmSession || this.fmSource !== source) {
      this.fmSession = createFMSession()
      this.fmSource = source
      this.fmReasons.clear()
    }
    await this.ensureFMQueue(source, state)
    return this.takeFMQueue()
  }

  private takeFMQueue(): FMNextResult {
    if (!this.fmSession) return { tracks: [], reasonsByTrackId: {}, timeBucket: getTimeBucket(Date.now()), consecutiveSkips: 0 }
    const batch = this.fmSession.queue.splice(0, 15)
    this.fmSession.history = [...this.fmSession.history, ...batch].slice(-100)
    const reasonsByTrackId: Record<string, string[]> = {}
    for (const track of batch) {
      const key = `${track.source}:${track.id}`
      const reasons = this.fmReasons.get(key) ?? []
      reasonsByTrackId[key] = reasons
      reasonsByTrackId[track.id] = reasons
    }
    return { tracks: batch.map(desktopTrack), reasonsByTrackId, timeBucket: getTimeBucket(Date.now()), consecutiveSkips: this.fmSession.state.consecutiveSkips }
  }

  private async fillFMQueue(source: OnlineMusicSource, state = this.readStore()): Promise<void> {
    if (!this.fmSession) return
    const signals = buildSignalsFromState(state)
    const provider = this.createProvider(source)
    const feedback = state.recommendationFeedback ?? createEmptyFeedbackState(Date.now())
    const page = this.fmSession.history.length > 0 ? Math.floor(this.fmSession.history.length / 15) + 1 : 1
    const recommended = await recommendTracks(provider, signals, { now: Date.now(), feedback, page, limit: 60, maxResults: 180 })
    const known = new Set([...this.fmSession.history, ...this.fmSession.queue].map(track => `${track.source}:${track.id}`))
    for (const item of recommended) {
      const track = desktopTrack(item.track)
      const key = `${track.source}:${track.id}`
      if (!known.has(key)) {
        this.fmSession.queue.push(canonicalTrack(track))
        known.add(key)
      }
      this.fmReasons.set(key, item.reasons.map(reason => reason.text))
    }
    const ranked = rerankFMQueue(this.fmSession)
    this.fmSession.queue = ranked
  }

  private async replenishFM(source: OnlineMusicSource): Promise<void> {
    if (this.fmReplenish) return this.fmReplenish
    this.fmReplenish = this.ensureFMQueue(source).finally(() => {
      this.fmReplenish = null
    })
    await this.fmReplenish
  }

  private async ensureFMQueue(source: OnlineMusicSource, state = this.readStore()): Promise<void> {
    if (this.fmFillInFlight) return this.fmFillInFlight
    this.fmFillInFlight = this.fillFMQueue(source, state).finally(() => {
      this.fmFillInFlight = null
    })
    await this.fmFillInFlight
  }

  recordRecommendationFeedback(payload: RecommendationFeedbackPayload): void {
    const now = Date.now()
    const state = this.readStore()
    const track = payload.track ? canonicalTrack(payload.track) : undefined
    const current = state.recommendationFeedback ?? createEmptyFeedbackState(now)
    let feedback = current
    if (payload.type === 'dislike_track') feedback = recordFeedbackAction(current, { type: 'dislike_track', track, now })
    else if (payload.type === 'dislike_artist') feedback = recordFeedbackAction(current, { type: 'dislike_artist', track, artist: payload.artist, now })
    else if (payload.type === 'skip_fast') feedback = recordFeedbackAction(current, { type: 'skip', track, now })
    else if (payload.type === 'impression') feedback = recordFeedbackAction(current, { type: 'impression', track, now })
    else if (payload.type === 'complete' || payload.type === 'like') feedback = recordFeedbackAction(current, { type: 'exploration_success', now })
    const patch: Partial<Store> = { recommendationFeedback: feedback }
    if (payload.type === 'dislike_track' && payload.track) {
      const legacyKey = `${payload.track.name}@${payload.track.singer}`
      patch.dislikeList = [...new Set([...(state.dislikeList ?? []), legacyKey])].slice(-500)
      if (state.dailyRecommendationCache) {
        patch.dailyRecommendationCache = { ...state.dailyRecommendationCache, result: { ...state.dailyRecommendationCache.result, songs: state.dailyRecommendationCache.result.songs.filter(item => item.id !== payload.track?.id && `${item.name}@${item.singer}` !== legacyKey) } }
      }
    }
    this.store.patch(patch)
    if (this.fmSession && track) {
      const event = payload.type === 'dislike_track' ? 'dislike' : payload.type === 'skip_fast' ? 'skip_fast' : payload.type === 'complete' ? 'complete' : payload.type === 'like' ? 'like' : null
      if (event) applyFMFeedback(this.fmSession, { event, track, elapsedSeconds: payload.elapsedSeconds })
    }
  }

  private createProvider(source: OnlineMusicSource): RecommendationProvider {
    return {
      searchSongs: async (query, page, limit) => (await this.search(query, source, page)).list.slice(0, limit).map(canonicalTrack),
      searchPlaylists: async (query, page, limit) => (await this.searchPlaylists(query, source, page)).list.slice(0, limit).map(canonicalPlaylist),
      getPlaylistTracks: async (playlist, limit = 100) => (await this.playlist(source, playlist.id, 1)).list.slice(0, limit).map(canonicalTrack),
      getChartTracks: async (limit = 100) => {
        const charts = await this.charts(source)
        if (!charts[0]) return []
        return (await this.chartTracks(source, charts[0].bangid, 1)).list.slice(0, limit).map(canonicalTrack)
      },
      getHotPlaylists: async (limit = 30) => (await this.playlists(source, undefined, 1)).list.slice(0, limit).map(canonicalPlaylist),
    }
  }

  private normalizeComment(item: any): CommentItem {
    const user = item.user ?? item.u ?? item.nick ?? {}
    const replies = item.beReplied ?? item.reply ?? item.replies ?? []
    return {
      id: stringValue(item.commentId ?? item.id ?? item.cid),
      text: stringValue(item.content ?? item.text ?? item.comment),
      userName: stringValue(user.nickname ?? user.nick ?? item.userName ?? item.nick),
      avatar: user.avatarUrl ?? user.avatar ?? item.avatar,
      timeStr: item.timeStr ?? (item.time ? new Date(Number(item.time)).toLocaleString() : undefined),
      likedCount: Number(item.likedCount ?? item.likeCount ?? item.praisenum ?? 0),
      reply: Array.isArray(replies) ? replies.map((reply: any) => this.normalizeComment(reply)) : undefined,
    }
  }

  private commentWebUrl(source: 'wy' | 'tx', track: Track): string {
    const id = String(track.songId ?? track.songmid ?? track.meta?.songId ?? track.id)
    return source === 'wy' ? `https://music.163.com/song?id=${encodeURIComponent(id)}` : `https://y.qq.com/n/ryqq/songDetail/${encodeURIComponent(id)}`
  }

  async search(keyword: string, source: string, page = 1, options?: { refresh?: boolean }): Promise<SearchResult> {
    return this.cache(`search:${source}:${keyword.trim().toLowerCase()}:${page}`, () => this.searchFresh(keyword, source, page), 3 * 60_000, 15 * 60_000, options?.refresh)
  }

  private async searchFresh(keyword: string, source: string, page = 1): Promise<SearchResult> {
    try {
      const result = await sdkSources[source]?.musicSearch?.search(keyword, page, 30)
      const normalized = normalizeResponse(result, source)
      return { ...normalized, source: source as SearchResult['source'] }
    } catch (error) {
      if (source !== 'wy') throw error
      return neteaseSearchFallback(keyword, page)
    }
  }

  async lyric(track: Track, options?: { refresh?: boolean }): Promise<{ lyric: string; tlyric?: string; rlyric?: string; lxlyric?: string }> {
    if (track.source === 'local' || track.filePath) return { lyric: track.lrc ?? '' }
    return this.cache(`lyric:${track.source}:${track.id}`, () => this.lyricFresh(track), 30 * 60_000, 24 * 60 * 60_000, options?.refresh)
  }

  private async lyricFresh(track: Track): Promise<{ lyric: string; tlyric?: string; rlyric?: string; lxlyric?: string }> {
    if (track.source === 'local' || track.filePath) return { lyric: track.lrc ?? '' }
    try {
      const result = await sdkSources[track.source]?.getLyric?.(this.toSdkTrack(track))?.promise
      const body = unwrap(result) ?? result ?? {}
      const lyric = typeof body === 'string' ? body : body.lyric ?? body.lrc?.lyric ?? ''
      if (lyric) return { lyric, tlyric: body.tlyric, rlyric: body.rlyric, lxlyric: body.lxlyric }
    } catch (error) {
      if (track.source === 'mg' && track.lrcUrl) {
        const response = await fetch(track.lrcUrl, { signal: AbortSignal.timeout(10000) })
        if (response.ok) return { lyric: await response.text() }
      }
    }
    const fallbackSources = onlineSources.filter(source => source !== track.source)
    let found: { lyric: string; tlyric?: string; rlyric?: string; lxlyric?: string } | null = null
    let next = 0
    const worker = async (): Promise<void> => {
      while (!found && next < fallbackSources.length) {
        const source = fallbackSources[next++]
        try {
          const result = await this.search(`${track.name} ${track.singer}`.trim(), source, 1)
          const matched = sdk.rankMusicVersions(track, result.list).slice(0, 1)[0]
          if (!matched) continue
          const fallback = await sdkSources[source]?.getLyric?.(this.toSdkTrack(matched))?.promise
          const body = unwrap(fallback) ?? fallback ?? {}
          const lyric = typeof body === 'string' ? body : body.lyric ?? body.lrc?.lyric ?? ''
          if (lyric) found = { lyric, tlyric: body.tlyric, rlyric: body.rlyric, lxlyric: body.lxlyric }
        } catch {
          // 继续尝试其他平台。
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(2, fallbackSources.length) }, () => worker()))
    if (found) return found
    return { lyric: '' }
  }

  async pic(track: Track, options?: { refresh?: boolean }): Promise<string> {
    if (track.img) return track.img
    return this.cache(`pic:${track.source}:${track.id}`, async () => {
      const result = await sdkSources[track.source]?.getPic?.(this.toSdkTrack(track))
      const value = typeof result === 'string' ? result : unwrap(result)?.url ?? unwrap(result)?.picUrl ?? ''
      return String(value)
    }, 30 * 60_000, 24 * 60 * 60_000, options?.refresh)
  }

  async resolve(track: Track, options?: { quality?: AudioQuality; refresh?: boolean }): Promise<ResolveResult> {
    if (track.source === 'local' || track.filePath) {
      if (!track.filePath) throw new Error('本地歌曲缺少文件路径')
      const url = this.audioProxy.registerLocalFile(track.filePath)
      return { url, rawUrl: url, quality: 'local', source: 'local', timing: { resolveMs: 0, cacheHit: false, prerollHit: false } }
    }
    const currentStore = this.readStore()
    const quality = options?.quality ?? (currentStore.setting.playQuality as AudioQuality) ?? '320k'
    const cacheKey = `${track.source}:${track.id}:${quality}:${currentStore.selectedApiId ?? ''}`
    const startedAt = performance.now()
    if (!options?.refresh) {
      const cached = this.resolveCache.get(cacheKey)
      if (cached && cached.expiresAt > Date.now()) {
        return { ...cached.value, timing: { resolveMs: Math.round(performance.now() - startedAt), cacheHit: true, prerollHit: this.audioProxy.hasPreroll(cached.value.rawUrl) } }
      }
    }
    const sharedTask = this.inFlightResolve.get(cacheKey)
    let task = sharedTask
    if (!task) {
      task = this.resolveFresh(track, quality, cacheKey)
      this.inFlightResolve.set(cacheKey, task)
      void task.finally(() => {
        if (this.inFlightResolve.get(cacheKey) === task) this.inFlightResolve.delete(cacheKey)
      }).catch(() => undefined)
    }
    let result = await task
    if (!result && sharedTask) {
      const fallbackTask = this.resolveFresh(track, quality, cacheKey)
      this.inFlightResolve.set(cacheKey, fallbackTask)
      void fallbackTask.finally(() => {
        if (this.inFlightResolve.get(cacheKey) === fallbackTask) this.inFlightResolve.delete(cacheKey)
      }).catch(() => undefined)
      result = await fallbackTask
    }
    if (!result) throw new Error('未获取到可播放地址（内置或当前音源节点可能暂不可用），请前往「自定义音源」导入/切换有效 LX 音源后重试')
    return { ...result, timing: { resolveMs: Math.round(performance.now() - startedAt), cacheHit: false, prerollHit: this.audioProxy.hasPreroll(result.rawUrl) } }
  }

  async prefetch(track: Track, options?: { quality?: AudioQuality }): Promise<ResolveResult | null> {
    const currentStore = this.readStore()
    const quality = options?.quality ?? (currentStore.setting.playQuality as AudioQuality) ?? '320k'
    if (track.source === 'local' || track.filePath) return this.resolve(track, { quality })
    const cacheKey = `${track.source}:${track.id}:${quality}:${currentStore.selectedApiId ?? ''}`
    const cached = this.resolveCache.get(cacheKey)
    if (cached && cached.expiresAt > Date.now() && this.audioProxy.hasPreroll(cached.value.rawUrl)) return { ...cached.value, timing: { resolveMs: 0, cacheHit: true, prerollHit: true } }
    if (this.prefetchActive >= 2) await new Promise<void>(resolve => this.prefetchWaiters.push(resolve))
    this.prefetchActive += 1
    try {
      let task = this.inFlightResolve.get(cacheKey)
      if (!task) {
        task = this.resolveDirectOnly(track, quality, cacheKey)
        this.inFlightResolve.set(cacheKey, task)
        void task.finally(() => {
          if (this.inFlightResolve.get(cacheKey) === task) this.inFlightResolve.delete(cacheKey)
        }).catch(() => undefined)
      }
      const result = await task
      return result ? { ...result, timing: { resolveMs: 0, cacheHit: false, prerollHit: this.audioProxy.hasPreroll(result.rawUrl) } } : null
    } catch {
      return null
    } finally {
      this.prefetchActive -= 1
      this.prefetchWaiters.shift()?.()
    }
  }

  private getOrderedApis(currentStore: Store): any[] {
    const builtinControl = Array.isArray(currentStore.setting.disabledBuiltinApiIds)
      ? currentStore.setting.disabledBuiltinApiIds
      : currentStore.setting.builtinApiEnabled === false
        ? false
        : true
    const apiRecords = this.userApiManager.getRuntimeList(currentStore.userApis, builtinControl).filter(api => api.enabled !== false)
    const selectedApiId = currentStore.selectedApiId ?? sdk.BUILTIN_USER_API_ID
    const selected = apiRecords.filter(api => api.id === selectedApiId)
    const custom = apiRecords.filter(api => api.id !== selectedApiId && api.builtin !== true)
    const builtin = apiRecords.filter(api => api.id !== selectedApiId && api.builtin === true)
    return [...selected, ...custom, ...builtin]
  }

  private async resolveFresh(track: Track, quality: AudioQuality, cacheKey: string): Promise<ResolveResult | null> {
    const currentStore = this.readStore()
    const orderedApis = this.getOrderedApis(currentStore)
    const direct = await this.tryResolve(track, quality, orderedApis)
    if (direct) {
      const value = { ...direct, source: track.source }
      this.resolveCache.set(cacheKey, { value, expiresAt: Date.now() + 15 * 60 * 1000 })
      return value
    }
    if (currentStore.setting.autoSwitchSource !== false) {
      const candidates = (await Promise.all(onlineSources.filter(source => source !== track.source).map(source => this.search(`${track.name} ${track.singer}`.trim(), source, 1).catch(() => null)))).flatMap(value => value?.list ?? [])
      const ranked = sdk.rankMusicVersions(track, candidates)
      const topBatch = ranked.slice(0, 3)
      if (topBatch.length > 0) {
        try {
          const winner = await Promise.any(topBatch.map(async candidate => {
            const switched = await this.tryResolve(candidate, quality, orderedApis)
            if (!switched) throw new Error('unresolved')
            return { ...switched, switchedFrom: track.source, matchedTrack: candidate }
          }))
          this.resolveCache.set(cacheKey, { value: winner, expiresAt: Date.now() + 15 * 60 * 1000 })
          return winner
        } catch {
          // 继续尝试剩余候选。
        }
      }
      for (const candidate of ranked.slice(3)) {
        const switched = await this.tryResolve(candidate, quality, orderedApis)
        if (switched) {
          const value = { ...switched, switchedFrom: track.source, matchedTrack: candidate }
          this.resolveCache.set(cacheKey, { value, expiresAt: Date.now() + 15 * 60 * 1000 })
          return value
        }
      }
    }
    return null
  }

  private async resolveDirectOnly(track: Track, preferred: AudioQuality, cacheKey: string): Promise<ResolveResult | null> {
    const direct = await this.tryResolve(track, preferred, this.getOrderedApis(this.readStore()))
    if (!direct) return null
    const value = { ...direct, source: track.source }
    this.resolveCache.set(cacheKey, { value, expiresAt: Date.now() + 15 * 60 * 1000 })
    return value
  }

  private async tryResolve(track: Track, preferred: AudioQuality, apiRecords: any[]): Promise<{ url: string; rawUrl: string; quality: string; source: string; apiName?: string } | null> {
    const now = Date.now()
    const cooling = apiRecords.filter(api => (this.apiSourceFailureMap.get(`${api.id}:${track.source}`)?.cooldownUntil ?? 0) > now)
    const ordered = cooling.length === apiRecords.length ? apiRecords : apiRecords.filter(api => !cooling.includes(api))
    const resolveApi = async (api: any): Promise<{ url: string; rawUrl: string; quality: string; source: string; apiName?: string } | null> => {
      const failureKey = `${api.id}:${track.source}`
      try {
        const loaded = await this.userApiManager.ensureLoaded(api)
        const capability = loaded.runtime?.sources?.[track.source]
        if (!capability?.actions.includes('musicUrl')) return null
        const qualities = qualityOrder[preferred] ?? qualityOrder['320k']
        const available = qualities.filter(item => capability.qualitys.length === 0 || capability.qualitys.includes(item)).slice(0, 2)
        if (available.length === 0) return null
        for (const candidateQuality of available) {
          try {
            const rawUrl = await this.userApiManager.requestMusicUrl(api.id, track.source, track, candidateQuality)
            await this.audioProxy.prefetchAndVerify(rawUrl)
            this.apiSourceFailureMap.delete(failureKey)
            return { url: this.audioProxy.wrapAudio(rawUrl), rawUrl, quality: candidateQuality, source: track.source, apiName: api.name }
          } catch {
            // 继续尝试下一兼容音质。
          }
        }
        const prior = this.apiSourceFailureMap.get(failureKey)
        const count = (prior?.count ?? 0) + 1
        this.apiSourceFailureMap.set(failureKey, { count, cooldownUntil: count >= 2 ? Date.now() + 90_000 : 0 })
      } catch {
        const prior = this.apiSourceFailureMap.get(failureKey)
        const count = (prior?.count ?? 0) + 1
        this.apiSourceFailureMap.set(failureKey, { count, cooldownUntil: count >= 2 ? Date.now() + 90_000 : 0 })
      }
      return null
    }
    if (ordered.length >= 2) {
      let secondStarted = false
      let secondTimer: ReturnType<typeof setTimeout> | undefined
      let resolveSecond!: (value: { index: number; value: Awaited<ReturnType<typeof resolveApi>> }) => void
      const second = new Promise<{ index: number; value: Awaited<ReturnType<typeof resolveApi>> }>(resolve => {
        resolveSecond = resolve
      })
      const startSecond = (): void => {
        if (secondStarted) return
        secondStarted = true
        if (secondTimer) {
          clearTimeout(secondTimer)
          secondTimer = undefined
        }
        void resolveApi(ordered[1]).then(value => resolveSecond({ index: 1, value }))
      }
      secondTimer = setTimeout(startSecond, 900)
      const first = resolveApi(ordered[0]).then(value => {
        if (value) {
          if (secondTimer) {
            clearTimeout(secondTimer)
            secondTimer = undefined
          }
        } else {
          // 主音源快速失败时无需干等 900ms，立即启动备用源
          startSecond()
        }
        return { index: 0, value }
      })
      const firstResult = await Promise.race([first, second])
      if (firstResult.value) return firstResult.value
      if (firstResult.index === 0) {
        const secondResult = await second
        if (secondResult.value) return secondResult.value
      } else {
        const firstResultAfterHedge = await first
        if (firstResultAfterHedge.value) return firstResultAfterHedge.value
      }
      for (const api of ordered.slice(2)) {
        const result = await resolveApi(api)
        if (result) return result
      }
      return null
    }
    for (const api of ordered) {
      const result = await resolveApi(api)
      if (result) return result
    }
    return null
  }

  private toSdkTrack(track: Track): any {
    return { ...track, ...(track.meta ?? {}), source: track.source, songmid: track.songmid ?? track.meta?.songId, id: track.id }
  }
}

type StoreLike = { get(): Store; getSnapshot?: () => Readonly<Store>; patch(values: Partial<Store>): Store }
