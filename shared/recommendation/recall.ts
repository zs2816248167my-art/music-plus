import { getTimeBucket, getTrackDedupeKey } from './features'
import type { CanonicalTrack, CandidateContext, RecallChannel, RecallPlan, RecommendationProfile, RecommendationProvider } from './types'

export interface RecallOptions {
  now?: number
  timeBucket?: ReturnType<typeof getTimeBucket>
  page?: number
  limitPerQuery?: number
  maxResults?: number
}

export interface RecallResult {
  tracks: CanonicalTrack[]
  contexts: Map<string, CandidateContext>
}

function addPlan(plans: RecallPlan[], channel: RecallChannel, query: string, page = 1, limit = 15): void {
  const trimmed = query.trim()
  if (trimmed && !plans.some(plan => plan.channel === channel && plan.query === trimmed)) plans.push({ channel, query: trimmed, page, limit })
}

export function buildRecallPlan(profile: RecommendationProfile, options: RecallOptions = {}): RecallPlan[] {
  const bucket = options.timeBucket ?? getTimeBucket(options.now ?? Date.now())
  const plans: RecallPlan[] = []
  for (const artist of profile.artists.slice(0, 4)) addPlan(plans, 'artist_deep', artist.name, options.page ?? 1)
  for (const style of profile.timeBuckets[bucket].topStyles.slice(0, 2).concat(profile.styles.slice(0, 2).map(item => item.id))) {
    const language = profile.timeBuckets[bucket].topLanguages[0] ?? profile.languages[0]?.id ?? ''
    addPlan(plans, 'scene_style', [style, language].filter(Boolean).join(' '))
  }
  for (const seed of profile.recentTrackKeys.slice(0, 3)) addPlan(plans, 'item_to_item', seed.replace('::', ' '))
  for (const album of profile.albums.slice(0, 2)) addPlan(plans, 'album', album.name)
  for (const token of profile.tokens.slice(0, 2)) addPlan(plans, 'exploration', token.id)
  const language = profile.languages[0]?.id ?? ''
  addPlan(plans, 'exploration', language ? `热门${language}` : '热门歌曲')
  addPlan(plans, 'exploration', '新歌推荐')
  for (const artist of profile.artists.slice(0, 2)) addPlan(plans, 'playlist_cooccurrence', artist.name)
  for (const style of profile.styles.slice(0, 2)) addPlan(plans, 'playlist_cooccurrence', style.id)
  return plans.slice(0, 20)
}

function contextFor(map: Map<string, CandidateContext>, track: CanonicalTrack, channel: RecallChannel, rank: number): CandidateContext {
  const key = getTrackDedupeKey(track)
  const current = map.get(key) ?? {
    hits: 0,
    bestRank: Number.MAX_SAFE_INTEGER,
    channels: new Set<RecallChannel>(),
    cooccurrenceCount: 0,
    cooccurrenceScore: 0,
    cooccurrenceSeedNames: [],
    cooccurrencePlaylistCount: 0,
    sourcePlaylistNames: [],
    isNostalgia: false,
    isExploration: false,
  }
  current.hits += 1
  current.bestRank = Math.min(current.bestRank, rank)
  current.channels.add(channel)
  map.set(key, current)
  return current
}

export async function runMultiChannelRecall(provider: RecommendationProvider, profile: RecommendationProfile, options: RecallOptions = {}): Promise<RecallResult> {
  const plans = buildRecallPlan(profile, options)
  const tracks = new Map<string, CanonicalTrack>()
  const contexts = new Map<string, CandidateContext>()
  const addTrack = (track: CanonicalTrack, channel: RecallChannel, rank: number, extra?: Partial<CandidateContext>) => {
    if (!track?.id || !track.name || !track.singer) return
    const key = getTrackDedupeKey(track)
    if (profile.blockedTrackIds.includes(track.id) || profile.recentTrackKeys.includes(key)) return
    tracks.set(key, tracks.get(key) ?? track)
    const context = contextFor(contexts, track, channel, rank)
    if (extra) {
      Object.assign(context, extra)
      context.channels.add(channel)
    }
  }
  const safe = async <T>(work: () => Promise<T>, fallback: T): Promise<T> => {
    try { return await work() } catch { return fallback }
  }
  const channels = await Promise.allSettled([
    (async() => {
      for (const plan of plans.filter(item => item.channel === 'artist_deep' || item.channel === 'scene_style' || item.channel === 'item_to_item' || item.channel === 'album')) {
        const result = await safe(async() => provider.searchSongs(plan.query, plan.page ?? 1, plan.limit ?? options.limitPerQuery ?? 15), [])
        result.forEach((track, rank) => { addTrack(track, plan.channel, rank) })
      }
    })(),
    (async() => {
      if (!provider.searchPlaylists || !provider.getPlaylistTracks) return
      const playlistResults = await Promise.all(plans.filter(item => item.channel === 'playlist_cooccurrence').map(async plan => safe(async() => provider.searchPlaylists!(plan.query, 1, 10), [])))
      const playlists = [...new Map(playlistResults.flat().map(item => [`${item.source}:${item.id}`, item])).values()]
        .sort((a, b) => (Number.isFinite(b.playCount) ? b.playCount! : 0) - (Number.isFinite(a.playCount) ? a.playCount! : 0)).slice(0, 4)
      const seedNames = plans.filter(item => item.channel === 'playlist_cooccurrence').map(item => item.query)
      const playlistTracks = await Promise.all(playlists.map(async playlist => safe(async() => provider.getPlaylistTracks!(playlist, 80), [])))
      const counts = new Map<string, { track: CanonicalTrack, count: number, score: number, names: string[] }>()
      playlistTracks.forEach((list, playlistIndex) => {
        const playlist = playlists[playlistIndex]
        list.forEach((track, rank) => {
          const key = getTrackDedupeKey(track)
          if (profile.blockedTrackIds.includes(track.id) || profile.recentTrackKeys.includes(key)) return
          const item = counts.get(key) ?? { track, count: 0, score: 0, names: [] }
          item.count += 1
          const safePlayCount = Number.isFinite(playlist.playCount) ? Math.max(0, playlist.playCount!) : 0
          const safeTotal = Number.isFinite(playlist.total) ? Math.max(1, playlist.total!) : 100
          item.score += Math.log1p(safePlayCount) * (1 / (1 + rank * 0.08)) / Math.log2(2 + safeTotal)
          if (playlist.name && !item.names.includes(playlist.name)) item.names.push(playlist.name)
          counts.set(key, item)
        })
      })
      for (const item of [...counts.values()].sort((a, b) => b.score - a.score).slice(0, options.maxResults ?? 120)) {
        addTrack(item.track, 'playlist_cooccurrence', 0, {
          cooccurrenceCount: item.count,
          cooccurrenceScore: item.score,
          cooccurrenceSeedNames: seedNames.slice(0, 3),
          cooccurrencePlaylistCount: item.count,
          sourcePlaylistNames: item.names.slice(0, 3),
        })
      }
    })(),
    (async() => {
      for (const track of profile.nostalgiaSeeds) addTrack(track, 'nostalgia', 0, { isNostalgia: true })
    })(),
    (async() => {
      const chart = provider.getChartTracks ? await safe(async() => provider.getChartTracks!(options.maxResults ?? 60), []) : []
      const queries = plans.filter(item => item.channel === 'exploration')
      for (const track of chart) addTrack(track, 'exploration', 0, { isExploration: true })
      for (const plan of queries.slice(0, 3)) {
        const result = await safe(async() => provider.searchSongs(plan.query, 1, plan.limit ?? options.limitPerQuery ?? 15), [])
        result.forEach((track, rank) => { addTrack(track, 'exploration', rank, { isExploration: true }) })
      }
    })(),
  ])
  void channels
  if (!tracks.size && provider.getHotPlaylists && provider.getPlaylistTracks) {
    const hot = await safe(async() => provider.getHotPlaylists?.(4) ?? Promise.resolve([]), [])
    const lists = await Promise.all(hot.slice(0, 4).map(async playlist => safe(async() => provider.getPlaylistTracks?.(playlist, 40) ?? Promise.resolve([]), [])))
    lists.flat().forEach((track, rank) => { addTrack(track, 'exploration', rank, { isExploration: true }) })
  }
  return { tracks: [...tracks.values()], contexts: new Map([...contexts.entries()].map(([key, value]) => [key, value])) }
}

