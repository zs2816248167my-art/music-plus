import { inferLanguage, inferStyles, normalizeText } from './features'
import type { CanonicalPlaylist, RecommendationProfile } from './types'

export interface PlaylistScoreOptions { dislikeRules?: unknown }

export interface ScoredPlaylist {
  playlist: CanonicalPlaylist
  score: number
  hardBlocked: boolean
}

function matchesRule(text: string, rules: unknown): boolean {
  if (!rules) return false
  const values = Array.isArray(rules) ? rules : typeof rules === 'object' ? [...Object.keys(rules as Record<string, unknown>), ...Object.values(rules as Record<string, unknown>)] : [rules]
  const lower = text.toLocaleLowerCase()
  return values.some(item => typeof item === 'string' && item.trim() && lower.includes(item.toLocaleLowerCase()))
}

function weightedContains(text: string, values: Array<{ id: string, weight: number }> | Array<{ name: string, weight: number }>): number {
  const normalized = normalizeText(text)
  const top = values[0]?.weight ?? 0
  if (!top) return 0
  return Math.min(1, values.reduce((sum, item, index) => {
    const key = 'id' in item ? item.id : item.name
    return normalized.includes(normalizeText(key)) ? sum + (item.weight / top) * Math.pow(0.78, index) : sum
  }, 0))
}

export function scorePlaylist(playlist: CanonicalPlaylist, profile: RecommendationProfile, options: PlaylistScoreOptions = {}): number {
  return scorePlaylistDetails(playlist, profile, options).score
}

export function scorePlaylistDetails(playlist: CanonicalPlaylist, profile: RecommendationProfile, options: PlaylistScoreOptions = {}): ScoredPlaylist {
  const text = `${playlist.name} ${playlist.desc ?? ''} ${playlist.author ?? ''}`
  const styles = inferStyles(text)
  const language = inferLanguage(text)
  const normalized = normalizeText(text)
  const hardBlocked = matchesRule(text, options.dislikeRules) || profile.blockedTrackIds.some(id => id && normalized.includes(normalizeText(id)))
  const artistMatch = weightedContains(text, profile.artists)
  const styleMatch = weightedContains(text, profile.styles)
  const languageMatch = weightedContains(text, profile.languages)
  const moodMatch = weightedContains(text, profile.moods)
  const albumMatch = weightedContains(text, profile.albums)
  const tokenMatch = weightedContains(text, profile.tokens)
  const negativeArtist = Object.entries(profile.negativeArtists).reduce((sum, [artist, weight]) => normalized.includes(artist) ? sum + weight * 0.45 : sum, 0)
  const negativeStyle = Object.entries(profile.negativeStyles).reduce((sum, [style, weight]) => styles.includes(style) ? sum + weight * 0.3 : sum, 0)
  const styleScene = Object.values(profile.timeBuckets).some(scene => scene.topStyles.some(style => styles.includes(style))) ? 0.4 : 0
  const languageScene = Object.values(profile.timeBuckets).some(scene => scene.topLanguages.includes(language)) ? 0.25 : 0
  const popularity = Math.min(0.8, Math.log1p(Math.max(0, playlist.playCount ?? 0)) / 18)
  const score = hardBlocked ? Number.NEGATIVE_INFINITY : artistMatch * 3.2 + styleMatch * 2.6 + languageMatch * 2 + moodMatch * 1.2 + albumMatch * 0.8 + tokenMatch * 0.6 + styleScene + languageScene + popularity - negativeArtist - negativeStyle
  return { playlist, score, hardBlocked }
}

export function rankPlaylists(playlists: CanonicalPlaylist[], profile: RecommendationProfile, options: PlaylistScoreOptions & { limit?: number } = {}): CanonicalPlaylist[] {
  const byKey = new Map<string, ScoredPlaylist>()
  for (const playlist of playlists) {
    if (!playlist?.id || !playlist.name) continue
    const key = `${playlist.source}:${playlist.id}`
    const scored = scorePlaylistDetails(playlist, profile, options)
    if (scored.hardBlocked) continue
    const previous = byKey.get(key)
    if (!previous || scored.score > previous.score) byKey.set(key, scored)
  }
  const remaining = [...byKey.values()].sort((a, b) => b.score - a.score || a.playlist.id.localeCompare(b.playlist.id))
  const result: CanonicalPlaylist[] = []
  const authors = new Map<string, number>()
  const limit = options.limit ?? remaining.length
  while (remaining.length && result.length < limit) {
    const index = remaining.findIndex(item => !item.playlist.author || (authors.get(normalizeText(item.playlist.author)) ?? 0) < 2)
    if (index < 0) break
    const [item] = remaining.splice(index, 1)
    result.push(item.playlist)
    const author = normalizeText(item.playlist.author)
    if (author) authors.set(author, (authors.get(author) ?? 0) + 1)
  }
  return result
}

export const rankRecommendedPlaylists = rankPlaylists
export const scorePlaylistCandidate = scorePlaylist
export const rankPlaylistCandidates = rankPlaylists
