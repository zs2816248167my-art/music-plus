import { useSyncExternalStore } from 'react'

export interface PlaybackSnapshot {
  currentTime: number
  duration: number
  buffered: number
}

const initialSnapshot: PlaybackSnapshot = { currentTime: 0, duration: 0, buffered: 0 }
let snapshot = initialSnapshot
const listeners = new Set<() => void>()

const finiteOrZero = (value: number): number => (Number.isFinite(value) && value >= 0 ? value : 0)

const publish = (next: PlaybackSnapshot): void => {
  if (
    next.currentTime === snapshot.currentTime &&
    next.duration === snapshot.duration &&
    next.buffered === snapshot.buffered
  ) return
  snapshot = next
  listeners.forEach((listener) => listener())
}

export const setPlaybackTime = (time: number, duration: number, buffered = snapshot.buffered): void => {
  publish({
    currentTime: finiteOrZero(time),
    duration: finiteOrZero(duration),
    buffered: finiteOrZero(buffered),
  })
}

export const getPlaybackSnapshot = (): PlaybackSnapshot => snapshot

export const subscribePlayback = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const usePlaybackClock = (): PlaybackSnapshot => useSyncExternalStore(subscribePlayback, getPlaybackSnapshot, getPlaybackSnapshot)
