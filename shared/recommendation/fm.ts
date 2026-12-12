import { extractTrackFeatures, getTrackDedupeKey } from './features'
import type { CanonicalTrack, FMFeedbackEvent, FMState } from './types'

export interface FMSession {
  state: FMState
  queue: CanonicalTrack[]
  history: CanonicalTrack[]
}

export type FMFeedbackInput = FMFeedbackEvent | {
  event: FMFeedbackEvent
  track?: CanonicalTrack
  elapsedSeconds?: number
}

export interface FMQueueOptions { limit?: number, explorationJump?: number }

function emptyState(): FMState {
  return { artistBoosts: {}, styleBoosts: {}, moodBoosts: {}, languageBoosts: {}, seenTrackIds: [], consecutiveSkips: 0 }
}

function add(map: Record<string, number>, key: string, amount: number): void {
  if (!key) return
  map[key] = (map[key] ?? 0) + amount
}

function trackKeys(track: CanonicalTrack) {
  const features = extractTrackFeatures(track)
  return {
    artists: features.artists,
    styles: features.styles,
    moods: features.moods,
    language: features.language,
  }
}

export function createFMSession(queue?: CanonicalTrack[], options?: { state?: Partial<FMState>, history?: CanonicalTrack[] }): FMSession
export function createFMSession(options?: { queue?: CanonicalTrack[], state?: Partial<FMState>, history?: CanonicalTrack[] }): FMSession
export function createFMSession(queueOrOptions: CanonicalTrack[] | { queue?: CanonicalTrack[], state?: Partial<FMState>, history?: CanonicalTrack[] } = [], suppliedOptions: { state?: Partial<FMState>, history?: CanonicalTrack[] } = {}): FMSession {
  const queue = Array.isArray(queueOrOptions) ? queueOrOptions : queueOrOptions.queue ?? []
  const options = Array.isArray(queueOrOptions) ? suppliedOptions : queueOrOptions
  const base = emptyState()
  const state: FMState = {
    ...base,
    ...options.state,
    artistBoosts: { ...base.artistBoosts, ...(options.state?.artistBoosts ?? {}) },
    styleBoosts: { ...base.styleBoosts, ...(options.state?.styleBoosts ?? {}) },
    moodBoosts: { ...base.moodBoosts, ...(options.state?.moodBoosts ?? {}) },
    languageBoosts: { ...base.languageBoosts, ...(options.state?.languageBoosts ?? {}) },
    seenTrackIds: [...(options.state?.seenTrackIds ?? [])],
    consecutiveSkips: options.state?.consecutiveSkips ?? 0,
  }
  return { state, queue: [...queue], history: [...(options.history ?? [])] }
}

export function applyFMFeedback(session: FMSession, input: FMFeedbackInput, track?: CanonicalTrack): FMSession
export function applyFMFeedback(state: FMState, input: FMFeedbackInput, track?: CanonicalTrack): FMState
export function applyFMFeedback(target: FMSession | FMState, input: FMFeedbackInput, explicitTrack?: CanonicalTrack): FMSession | FMState {
  const session = 'state' in target ? target : undefined
  const state: FMState = session ? session.state : (target as FMState)
  const event = typeof input === 'string' ? input : input.event
  const track = explicitTrack ?? (typeof input === 'string' ? undefined : input.track)
  if (track?.id && !state.seenTrackIds.includes(track.id)) state.seenTrackIds = [...state.seenTrackIds, track.id].slice(-200)
  if (event === 'play_start') {
    state.consecutiveSkips = 0
  } else if (event === 'complete' || event === 'like') {
    if (track) {
      const keys = trackKeys(track)
      const amount = event === 'like' ? 1.8 : 1
      keys.artists.forEach(key => { add(state.artistBoosts, key, amount) })
      keys.styles.forEach(key => { add(state.styleBoosts, key, amount * 0.8) })
      keys.moods.forEach(key => { add(state.moodBoosts, key, amount * 0.55) })
      if (keys.language) add(state.languageBoosts, keys.language, amount * 0.55)
    }
    state.consecutiveSkips = 0
  } else if (event === 'skip_fast' || event === 'dislike') {
    if (track) {
      const keys = trackKeys(track)
      const amount = event === 'dislike' ? -2.5 : -1.2
      keys.artists.forEach(key => { add(state.artistBoosts, key, amount) })
      keys.styles.forEach(key => { add(state.styleBoosts, key, amount * 0.9) })
      keys.moods.forEach(key => { add(state.moodBoosts, key, amount * 0.65) })
      if (keys.language) add(state.languageBoosts, keys.language, amount * 0.35)
    }
    state.consecutiveSkips += 1
  }
  if (session && (event === 'skip_fast' || event === 'dislike')) rerankFMQueue(session.queue, state)
  return target
}

function fmScore(track: CanonicalTrack, state: FMState, options: FMQueueOptions): number {
  const keys = trackKeys(track)
  const base = keys.artists.reduce((sum, key) => sum + (state.artistBoosts[key] ?? 0), 0) +
    keys.styles.reduce((sum, key) => sum + (state.styleBoosts[key] ?? 0), 0) +
    keys.moods.reduce((sum, key) => sum + (state.moodBoosts[key] ?? 0), 0) +
    (keys.language ? state.languageBoosts[keys.language] ?? 0 : 0)
  const seenPenalty = state.seenTrackIds.includes(track.id) ? 2 : 0
  const jump = state.consecutiveSkips >= 2 ? (options.explorationJump ?? 2.2) : 0
  const sameClusterPenalty = state.consecutiveSkips >= 2
    ? keys.styles.reduce((sum, key) => sum + Math.max(0, state.styleBoosts[key] ?? 0), 0) * 0.8
    : 0
  return base - seenPenalty - sameClusterPenalty + (jump && !base ? jump : 0)
}

export function rerankFMQueue(queue: CanonicalTrack[], sessionOrState: FMSession | FMState, options?: FMQueueOptions): CanonicalTrack[]
export function rerankFMQueue(session: FMSession, options?: FMQueueOptions): CanonicalTrack[]
export function rerankFMQueue(queueOrSession: CanonicalTrack[] | FMSession, sessionOrOptions?: FMSession | FMState | FMQueueOptions, suppliedOptions: FMQueueOptions = {}): CanonicalTrack[] {
  const queue = Array.isArray(queueOrSession) ? queueOrSession : queueOrSession.queue
  const sessionOrState = Array.isArray(queueOrSession) ? sessionOrOptions as FMSession | FMState : queueOrSession
  const options = Array.isArray(queueOrSession) ? suppliedOptions : (sessionOrOptions as FMQueueOptions | undefined) ?? {}
  const session = 'state' in sessionOrState ? sessionOrState : undefined
  const state: FMState = session ? session.state : (sessionOrState as FMState)
  const deduped = new Map<string, CanonicalTrack>()
  queue.forEach(track => {
    if (!track?.id || !track.name || !track.singer) return
    const key = getTrackDedupeKey(track)
    if (!deduped.has(key)) deduped.set(key, track)
  })
  const result = [...deduped.values()].sort((a, b) => fmScore(b, state, options) - fmScore(a, state, options) || a.id.localeCompare(b.id))
  const limited = options.limit ? result.slice(0, options.limit) : result
  if (session) session.queue = [...limited]
  return limited
}

export const createPrivateFMSession = createFMSession
export const updateFMFeedback = applyFMFeedback
