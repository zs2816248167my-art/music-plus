export type PlaybackSlot = 0 | 1

export interface AudioSlotLike {
  paused: boolean
  src: string
  currentTime: number
  preload: string
  pause: () => void
  load: () => void
}

export interface PrefetchApplyArgs<TResolved> {
  requestSeq: number
  key: string
  currentKey: string
  standbySlot: PlaybackSlot
  audio: AudioSlotLike | null | undefined
  resolved: TResolved
  getUrl: (resolved: TResolved) => string
  accept: (value: { slot: PlaybackSlot; key: string; resolved: TResolved }) => void
}

export class PlaybackSlotGuard {
  private currentSeq = 0
  private slotSeq: [number, number] = [0, 0]
  private activeSlot: PlaybackSlot = 0

  get seq(): number {
    return this.currentSeq
  }

  get bindings(): [number, number] {
    return [...this.slotSeq] as [number, number]
  }

  nextSequence(): number {
    this.currentSeq += 1
    this.slotSeq = [0, 0]
    return this.currentSeq
  }

  bindSlot(slot: PlaybackSlot, seq = this.currentSeq): void {
    this.slotSeq[slot] = seq
  }

  unbindAll(): void {
    this.slotSeq = [0, 0]
  }

  setActiveSlot(slot: PlaybackSlot): void {
    this.activeSlot = slot
  }

  getActiveSlot(): PlaybackSlot {
    return this.activeSlot
  }

  isCurrent(seq: number): boolean {
    return seq === this.currentSeq
  }

  isSlotBound(slot: PlaybackSlot, seq = this.currentSeq): boolean {
    return this.slotSeq[slot] === seq && seq !== 0
  }

  canAcceptSlotEvent(slot: PlaybackSlot, seq = this.slotSeq[slot]): boolean {
    return slot === this.activeSlot && this.slotSeq[slot] === this.currentSeq && this.slotSeq[slot] === seq && seq !== 0
  }

  pauseSlot(audio: AudioSlotLike | null | undefined): void {
    audio?.pause()
  }

  pauseAll(audios: readonly (AudioSlotLike | null | undefined)[]): void {
    audios.forEach((audio) => this.pauseSlot(audio))
  }

  pauseIfStale(audio: AudioSlotLike | null | undefined, seq: number): boolean {
    if (this.isCurrent(seq)) return false
    this.pauseSlot(audio)
    return true
  }

  applyPrefetchToStandby<TResolved>(args: PrefetchApplyArgs<TResolved>): boolean {
    if (
      !this.isCurrent(args.requestSeq) ||
      args.key !== args.currentKey ||
      args.standbySlot === this.activeSlot ||
      !args.audio
    ) return false
    const url = args.getUrl(args.resolved)
    this.pauseSlot(args.audio)
    args.audio.src = url
    args.audio.preload = 'auto'
    args.audio.load()
    args.accept({ slot: args.standbySlot, key: args.key, resolved: args.resolved })
    return true
  }
}
