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

// 双音频槽位并发切换与预热装填守卫
export class PlaybackSlotGuard {
  private dang_qian_xu_hao = 0
  private cao_wei_xu_hao: [number, number] = [0, 0]
  private huo_yue_cao_wei: PlaybackSlot = 0

  get seq(): number {
    return this.dang_qian_xu_hao
  }

  get bindings(): [number, number] {
    return [...this.cao_wei_xu_hao] as [number, number]
  }

  nextSequence(): number {
    this.dang_qian_xu_hao += 1
    this.cao_wei_xu_hao = [0, 0]
    return this.dang_qian_xu_hao
  }

  bindSlot(cao_wei: PlaybackSlot, xu_hao = this.dang_qian_xu_hao): void {
    this.cao_wei_xu_hao[cao_wei] = xu_hao
  }

  unbindAll(): void {
    this.cao_wei_xu_hao = [0, 0]
  }

  setActiveSlot(cao_wei: PlaybackSlot): void {
    this.huo_yue_cao_wei = cao_wei
  }

  getActiveSlot(): PlaybackSlot {
    return this.huo_yue_cao_wei
  }

  isCurrent(xu_hao: number): boolean {
    return xu_hao === this.dang_qian_xu_hao
  }

  isSlotBound(cao_wei: PlaybackSlot, xu_hao = this.dang_qian_xu_hao): boolean {
    return this.cao_wei_xu_hao[cao_wei] === xu_hao && xu_hao !== 0
  }

  canAcceptSlotEvent(cao_wei: PlaybackSlot, xu_hao = this.cao_wei_xu_hao[cao_wei]): boolean {
    return (
      cao_wei === this.huo_yue_cao_wei &&
      this.cao_wei_xu_hao[cao_wei] === this.dang_qian_xu_hao &&
      this.cao_wei_xu_hao[cao_wei] === xu_hao &&
      xu_hao !== 0
    )
  }

  pauseSlot(yin_pin: AudioSlotLike | null | undefined): void {
    yin_pin?.pause()
  }

  pauseAll(yin_pin_lie_biao: readonly (AudioSlotLike | null | undefined)[]): void {
    yin_pin_lie_biao.forEach((yin_pin) => this.pauseSlot(yin_pin))
  }

  pauseIfStale(yin_pin: AudioSlotLike | null | undefined, xu_hao: number): boolean {
    if (this.isCurrent(xu_hao)) return false
    this.pauseSlot(yin_pin)
    return true
  }

  applyPrefetchToStandby<TResolved>(can_shu: PrefetchApplyArgs<TResolved>): boolean {
    if (
      !this.isCurrent(can_shu.requestSeq) ||
      can_shu.key !== can_shu.currentKey ||
      can_shu.standbySlot === this.huo_yue_cao_wei ||
      !can_shu.audio
    ) return false
    const yin_pin_di_zhi = can_shu.getUrl(can_shu.resolved)
    this.pauseSlot(can_shu.audio)
    can_shu.audio.src = yin_pin_di_zhi
    can_shu.audio.preload = 'auto'
    can_shu.audio.load()
    can_shu.accept({ slot: can_shu.standbySlot, key: can_shu.key, resolved: can_shu.resolved })
    return true
  }
}
