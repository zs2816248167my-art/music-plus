import type { RecommendationFeedbackState } from '../sync/types'
import { extractTrackFeatures, getTimeBucket, getTrackDedupeKey, normalizeText, splitArtists } from './features'
import type { CanonicalTrack, ListeningSignal, RecommendationProfile, TimeBucket, VersionFlag } from './types'

const DAY = 86_400_000
const buckets: TimeBucket[] = ['morning', 'daytime', 'evening', 'late_night']
const versions: VersionFlag[] = ['live', 'dj', 'instrumental', 'cover', 'remix', 'speedup', 'original']

type LegacySignal = ListeningSignal & { music?: CanonicalTrack, track?: CanonicalTrack, playedAt?: number }

function asSignal(input: LegacySignal): ListeningSignal {
  const track = input.track ?? input.music
  if (!track) throw new TypeError('听歌记录缺少 track')
  return { ...input, track, playedAt: Number(input.playedAt ?? 0) }
}

export function getListeningEvidence(input: LegacySignal) {
  const signal = asSignal(input)
  const duration = extractTrackFeatures(signal.track).durationSec
  const measured = (signal.measuredSessions ?? 0) > 0
  const sessions = Math.max(1, measured ? signal.measuredSessions ?? 1 : signal.playCount ?? 1)
  const seconds = Math.max(0, measured ? signal.measuredListenedSeconds ?? 0 : signal.listenedSeconds ?? 0)
  const ratio = Math.min(1, Math.max(0, measured
    ? (signal.listenedRatioTotal ?? 0) / sessions
    : duration ? seconds / (sessions * duration) : 0))
  const completed = Math.max(0, signal.completedCount ?? 0)
  const averageSeconds = seconds / sessions
  const favorite = Boolean(signal.isFavorite ?? signal.inUserPlaylist)
  const invalidShort = duration > 0 ? ratio < 0.2 && averageSeconds < 30 : averageSeconds < 30
  return {
    sessions,
    seconds,
    ratio,
    averageSeconds,
    completed,
    favorite,
    eligible: favorite || !invalidShort,
    isFastSkip: invalidShort && !favorite,
  }
}

function add(map: Map<string, number>, key: string, amount: number): void {
  if (key) map.set(key, (map.get(key) ?? 0) + amount)
}

function sorted(map: Map<string, number>, limit = 12): Array<{ id: string, weight: number }> {
  return [...map.entries()].map(([id, weight]) => ({ id, weight })).sort((a, b) => b.weight - a.weight).slice(0, limit)
}

function matchRule(track: CanonicalTrack, rules: unknown): boolean {
  if (!rules) return false
  const text = `${track.name}@${track.singer} ${track.name} ${track.singer}`.toLocaleLowerCase()
  const values = Array.isArray(rules) ? rules : typeof rules === 'object' ? Object.keys(rules as Record<string, unknown>) : [rules]
  return values.some(rule => typeof rule === 'string' && text.includes(rule.toLocaleLowerCase()))
}

function emptyBuckets(): Record<TimeBucket, { styles: Map<string, number>, languages: Map<string, number>, moods: Map<string, number> }> {
  return Object.fromEntries(buckets.map(bucket => [bucket, { styles: new Map(), languages: new Map(), moods: new Map() }])) as Record<TimeBucket, { styles: Map<string, number>, languages: Map<string, number>, moods: Map<string, number> }>
}

export function buildUserProfile(
  inputs: LegacySignal[],
  options: { feedback?: RecommendationFeedbackState, dislikeRules?: unknown, now?: number, timeBucket?: TimeBucket } = {},
): RecommendationProfile {
  const now = options.now ?? Date.now()
  const feedback = options.feedback
  const longTerm = new Map<string, number>()
  const shortTerm = new Map<string, number>()
  const artists = new Map<string, { name: string, weight: number }>()
  const languages = new Map<string, number>()
  const styles = new Map<string, number>()
  const moods = new Map<string, number>()
  const albums = new Map<string, number>()
  const tokens = new Map<string, number>()
  const versionTotals = new Map<VersionFlag, number>(versions.map(version => [version, 0]))
  const timeData = emptyBuckets()
  const nostalgiaSeeds: Array<{ track: CanonicalTrack, weight: number, ageDays: number }> = []
  const recentTrackIds: string[] = []
  const recentTrackKeys: string[] = []
  const signals = inputs.map(asSignal).filter(signal => signal.track.id && signal.track.name)
  for (const signal of signals) {
    const evidence = getListeningEvidence(signal)
    if (!evidence.eligible) continue
    const ageDays = Math.max(0, (now - signal.playedAt) / DAY)
    const longDecay = Math.exp(-ageDays * Math.LN2 / 45)
    const shortDecay = Math.exp(-ageDays * Math.LN2 / 3)
    const completionBonus = evidence.ratio >= 0.85 ? 1.4 : evidence.ratio >= 0.65 ? 0.65 : 0
    const repeatBonus = Math.log1p(evidence.sessions) * 0.55
    const base = 1 + repeatBonus + completionBonus + (evidence.favorite ? 2.6 : 0) + (signal.inUserPlaylist ? 1.4 : 0)
    const longWeight = base * longDecay
    const shortWeight = base * shortDecay
    const feature = extractTrackFeatures(signal.track)
    for (const artist of splitArtists(signal.track.singer)) {
      const key = normalizeText(artist)
      const current = artists.get(key)
      artists.set(key, { name: current?.name ?? artist, weight: (current?.weight ?? 0) + longWeight })
      add(longTerm, `artist:${key}`, longWeight)
      add(shortTerm, `artist:${key}`, shortWeight)
    }
    if (feature.language) {
      add(languages, feature.language, longWeight)
      add(longTerm, `language:${feature.language}`, longWeight)
      add(shortTerm, `language:${feature.language}`, shortWeight)
    }
    for (const style of feature.styles) {
      add(styles, style, longWeight)
      add(longTerm, `style:${style}`, longWeight)
      add(shortTerm, `style:${style}`, shortWeight)
    }
    for (const mood of feature.moods) {
      add(moods, mood, longWeight)
      add(longTerm, `mood:${mood}`, longWeight)
      add(shortTerm, `mood:${mood}`, shortWeight)
    }
    if (feature.album) add(albums, feature.album, longWeight)
    for (const token of feature.tokens) add(tokens, token, longWeight * 0.18)
    for (const version of feature.versionFlags) versionTotals.set(version, (versionTotals.get(version) ?? 0) + longWeight)
    const bucket = getTimeBucket(signal.playedAt)
    for (const style of feature.styles) add(timeData[bucket].styles, style, longWeight)
    if (feature.language) add(timeData[bucket].languages, feature.language, longWeight)
    for (const mood of feature.moods) add(timeData[bucket].moods, mood, longWeight)
    recentTrackIds.push(signal.track.id)
    recentTrackKeys.push(getTrackDedupeKey(signal.track))
    if (ageDays >= 30 && (evidence.favorite || evidence.ratio >= 0.75)) nostalgiaSeeds.push({ track: signal.track, weight: longWeight, ageDays })
  }
  const blocked = new Set(feedback?.dislikedTrackIds ?? [])
  const negativeArtists: Record<string, number> = {}
  const negativeStyles: Record<string, number> = {}
  for (const [key, item] of Object.entries(feedback?.dislikedArtists ?? {})) negativeArtists[normalizeText(key)] = item.weight
  for (const item of Object.values(feedback?.skippedTracks ?? {})) {
    if (item.count >= 2) {
      for (const artist of splitArtists(item.singer)) negativeArtists[normalizeText(artist)] = Math.max(negativeArtists[normalizeText(artist)] ?? 0, item.count)
      for (const style of item.styles ?? []) negativeStyles[normalizeText(style)] = Math.max(negativeStyles[normalizeText(style)] ?? 0, item.count)
    }
  }
  const dislikeRules = options.dislikeRules
  for (const signal of signals) if (matchRule(signal.track, dislikeRules)) blocked.add(signal.track.id)
  const totalVersionWeight = [...versionTotals.values()].reduce((sum, value) => sum + value, 0)
  const versionPreferences = Object.fromEntries(versions.map(version => [version, totalVersionWeight ? (versionTotals.get(version) ?? 0) / totalVersionWeight : 0])) as Record<VersionFlag, number>
  const timeBuckets = Object.fromEntries(buckets.map(bucket => [bucket, {
    topStyles: sorted(timeData[bucket].styles, 3).map(item => item.id),
    topLanguages: sorted(timeData[bucket].languages, 3).map(item => item.id),
    topMoods: sorted(timeData[bucket].moods, 3).map(item => item.id),
  }])) as RecommendationProfile['timeBuckets']
  const explorationSuccess = feedback?.explorationSuccessCount ?? 0
  const explorationTotal = feedback?.explorationTotalCount ?? 0
  const successRate = explorationTotal ? explorationSuccess / explorationTotal : 0.5
  const coldStart = signals.filter(signal => getListeningEvidence(signal).eligible).length === 0
  const explorationRate = coldStart ? 0.35 : Math.min(0.25, Math.max(0.12, 0.18 + (0.5 - successRate) * 0.12))
  const currentBucket = options.timeBucket ?? getTimeBucket(now)
  const bucket = timeBuckets[currentBucket]
  return {
    isColdStart: coldStart,
    totalSignals: signals.length,
    longTerm: Object.fromEntries(longTerm),
    shortTerm: Object.fromEntries(shortTerm),
    artists: [...artists.values()].sort((a, b) => b.weight - a.weight).slice(0, 20),
    languages: sorted(languages, 8),
    styles: sorted(styles, 14),
    moods: sorted(moods, 10),
    albums: sorted(albums, 10).map(item => ({ name: item.id, weight: item.weight })),
    tokens: sorted(tokens, 32),
    versionPreferences,
    timeBuckets: { ...timeBuckets, [currentBucket]: bucket },
    negativeArtists,
    negativeStyles,
    blockedTrackIds: [...blocked].slice(0, 500),
    dislikedTrackIds: [...(feedback?.dislikedTrackIds ?? [])].slice(0, 500),
    recentImpressions: feedback?.recentImpressions ?? {},
    nostalgiaSeeds: nostalgiaSeeds.sort((a, b) => b.weight - a.weight).map(item => item.track).slice(0, 20),
    explorationRate,
    recentTrackIds: [...new Set(recentTrackIds)].slice(0, 200),
    recentTrackKeys: [...new Set(recentTrackKeys)].slice(0, 200),
    feedbackUpdatedAt: feedback?.updatedAt ?? 0,
  }
}

