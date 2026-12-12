import { computeTrackSimilarity, extractTrackFeatures, getTrackDedupeKey, normalizeText, splitArtists } from './features'
import { rankCandidates } from './rank'
import type { CanonicalTrack, RecommendationProfile, ScoredCandidate } from './types'

export interface RerankOptions {
  limit?: number
  daily?: boolean
  explorationRate?: number
  mmrLambda?: number
  nostalgiaTarget?: number
}

function primaryArtistKeys(candidate: ScoredCandidate): string[] {
  return splitArtists(candidate.track.singer).map(normalizeText).filter(Boolean)
}

function albumKey(candidate: ScoredCandidate): string {
  return normalizeText(candidate.track.albumName)
}

function styleKey(candidate: ScoredCandidate): string {
  return extractTrackFeatures(candidate.track).styles[0] ?? ''
}

function dedupe(candidates: ScoredCandidate[]): ScoredCandidate[] {
  const map = new Map<string, ScoredCandidate>()
  for (const candidate of candidates) {
    const key = getTrackDedupeKey(candidate.track)
    const previous = map.get(key)
    if (!previous || candidate.score > previous.score) map.set(key, candidate)
  }
  return [...map.values()]
}

function violates(candidate: ScoredCandidate, selected: ScoredCandidate[], artists: Map<string, number>, albums: Map<string, number>): boolean {
  const keys = primaryArtistKeys(candidate)
  if (keys.some(key => (artists.get(key) ?? 0) >= 2)) return true
  const album = albumKey(candidate)
  if (album && (albums.get(album) ?? 0) >= 2) return true
  const recent = selected.slice(-2)
  if (recent.some(item => primaryArtistKeys(item).some(key => keys.includes(key)))) return true
  const currentStyle = styleKey(candidate)
  if (currentStyle) {
    const tail = selected.slice(-3).map(styleKey)
    if (tail.length === 3 && tail.every(style => style === currentStyle)) return true
  }
  return false
}

function mmrScore(candidate: ScoredCandidate, selected: ScoredCandidate[], lambda: number): number {
  if (!selected.length) return candidate.score
  const similarity = Math.max(...selected.map(item => computeTrackSimilarity(candidate.track, item.track)), 0)
  return candidate.score * lambda - similarity * (1 - lambda) * 3
}

function choosePool(remaining: ScoredCandidate[], selected: ScoredCandidate[], options: RerankOptions): ScoredCandidate[] {
  const limit = options.limit ?? 30
  const rate = Math.min(0.5, Math.max(0, options.explorationRate ?? 0.18))
  const targetExploration = Math.min(remaining.filter(item => item.isExploration).length, Math.ceil(limit * rate))
  const explorationCount = selected.filter(item => item.isExploration).length
  const targetNostalgia = Math.min(options.nostalgiaTarget ?? 2, remaining.filter(item => item.isNostalgia).length)
  const nostalgiaCount = selected.filter(item => item.isNostalgia).length
  const position = selected.length
  const mustExplore = position >= 3 && explorationCount < targetExploration && (position === 3 || (position > 3 && position % Math.max(3, Math.floor(limit / Math.max(1, targetExploration))) === 0))
  const mustNostalgia = position >= 6 && nostalgiaCount < targetNostalgia && (position === 7 || position === 17)
  if (mustNostalgia && remaining.some(item => item.isNostalgia)) return remaining.filter(item => item.isNostalgia)
  if (mustExplore && remaining.some(item => item.isExploration)) return remaining.filter(item => item.isExploration)
  if (position < 3 && remaining.some(item => !item.isExploration && !item.isNostalgia)) return remaining.filter(item => !item.isExploration && !item.isNostalgia)
  return remaining
}

export function rerankCandidates(candidates: ScoredCandidate[], options?: RerankOptions): ScoredCandidate[]
export function rerankCandidates(candidates: CanonicalTrack[], profile: RecommendationProfile, options?: RerankOptions): ScoredCandidate[]
export function rerankCandidates(candidates: ScoredCandidate[] | CanonicalTrack[], optionsOrProfile: RerankOptions | RecommendationProfile = {}, suppliedOptions: RerankOptions = {}): ScoredCandidate[] {
  if (candidates.length && !('breakdown' in candidates[0])) {
    return rerankCandidates(rankCandidates(candidates as CanonicalTrack[], optionsOrProfile as RecommendationProfile), suppliedOptions)
  }
  const options = optionsOrProfile as RerankOptions
  const limit = options.limit ?? 30
  const lambda = Math.min(1, Math.max(0, options.mmrLambda ?? 0.82))
  const remaining = dedupe(candidates as ScoredCandidate[]).sort((a, b) => b.score - a.score || a.track.id.localeCompare(b.track.id))
  const selected: ScoredCandidate[] = []
  const artists = new Map<string, number>()
  const albums = new Map<string, number>()
  while (remaining.length && selected.length < limit) {
    const pool = choosePool(remaining, selected, options)
    let bestIndex = -1
    let bestScore = Number.NEGATIVE_INFINITY
    for (const candidate of pool) {
      if (violates(candidate, selected, artists, albums)) continue
      const score = mmrScore(candidate, selected, lambda)
      if (score > bestScore) {
        bestScore = score
        bestIndex = remaining.indexOf(candidate)
      }
    }
    if (bestIndex < 0) break
    const [chosen] = remaining.splice(bestIndex, 1)
    selected.push(chosen)
    for (const artist of primaryArtistKeys(chosen)) artists.set(artist, (artists.get(artist) ?? 0) + 1)
    const album = albumKey(chosen)
    if (album) albums.set(album, (albums.get(album) ?? 0) + 1)
  }
  return selected
}

export function rerankTracks(tracks: ScoredCandidate[] | CanonicalTrack[], profile?: RecommendationProfile, options: RerankOptions = {}): ScoredCandidate[] {
  if (!tracks.length || 'breakdown' in tracks[0]) return rerankCandidates(tracks as ScoredCandidate[], options)
  if (!profile) return []
  return rerankCandidates(rankCandidates(tracks as CanonicalTrack[], profile), options)
}

export const rerankDailyCandidates = (candidates: ScoredCandidate[], options: RerankOptions = {}) => rerankCandidates(candidates, { daily: true, limit: 30, ...options })
export const dedupeCandidates = dedupe
export const rerankRecommendations = rerankCandidates
export const rerankDaily = rerankDailyCandidates
