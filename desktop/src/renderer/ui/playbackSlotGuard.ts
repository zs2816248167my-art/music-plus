export type PlaybackSlot = 0 | 1

export interface AudioSlotLike {
  paused: boolean
  src: string
  currentSrc?: string
  currentTime: number
  preload: string
  readyState?: number
  networkState?: number
  error?: unknown
  pause: () => void
  load: () => void
}

const wang_luo_wu_lai_yuan_zhuang_tai = 3

// 仅当媒体元素无报错、未处于 NETWORK_NO_SOURCE 且已至少加载元数据时，才允许复用同 URL 跳过 load()
export const canReuseAudioSource = (
  yin_pin: Pick<AudioSlotLike, 'src' | 'currentSrc' | 'error' | 'networkState' | 'readyState'> | null | undefined,
  mu_biao_di_zhi: string,
): boolean => {
  if (!yin_pin || !mu_biao_di_zhi) return false
  const tong_yi_di_zhi = yin_pin.src === mu_biao_di_zhi || yin_pin.currentSrc === mu_biao_di_zhi
  if (!tong_yi_di_zhi) return false
  if (yin_pin.error) return false
  if (yin_pin.networkState === wang_luo_wu_lai_yuan_zhuang_tai) return false
  return (yin_pin.readyState ?? 0) >= 1
}

// 仅当媒体元素持有有效来源且未处于错误/无源态时，才允许暂停后直接调用 play() 恢复
export const canResumeAudioElement = (
  yin_pin: Pick<AudioSlotLike, 'src' | 'currentSrc' | 'error' | 'networkState' | 'readyState'> | null | undefined,
): boolean => {
  if (!yin_pin) return false
  if (!yin_pin.currentSrc && !yin_pin.src) return false
  if (yin_pin.error) return false
  if (yin_pin.networkState === wang_luo_wu_lai_yuan_zhuang_tai) return false
  return (yin_pin.readyState ?? 0) >= 1
}

// 判断备槽是否已达到真正可即时起播状态（HAVE_FUTURE_DATA 及以上且无错）
export const isStandbyAudioReady = (
  yin_pin: Pick<AudioSlotLike, 'src' | 'currentSrc' | 'error' | 'networkState' | 'readyState'> | null | undefined,
  mu_biao_di_zhi: string,
): boolean => {
  if (!yin_pin || !mu_biao_di_zhi) return false
  const tong_yi_di_zhi = yin_pin.src === mu_biao_di_zhi || yin_pin.currentSrc === mu_biao_di_zhi
  if (!tong_yi_di_zhi || yin_pin.error || yin_pin.networkState === wang_luo_wu_lai_yuan_zhuang_tai) return false
  return (yin_pin.readyState ?? 0) >= 3
}

// 判断备槽是否处于可用状态（已装载同 URL 且未报错，即使尚在加载中也可复用免重新 load）
export const isStandbyAudioUsable = (
  yin_pin: Pick<AudioSlotLike, 'src' | 'currentSrc' | 'error' | 'networkState'> | null | undefined,
  mu_biao_di_zhi: string,
): boolean => {
  if (!yin_pin || !mu_biao_di_zhi) return false
  const tong_yi_di_zhi = yin_pin.src === mu_biao_di_zhi || yin_pin.currentSrc === mu_biao_di_zhi
  if (!tong_yi_di_zhi || yin_pin.error || yin_pin.networkState === wang_luo_wu_lai_yuan_zhuang_tai) return false
  return true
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
    const yi_tong_yuan_ke_yong = isStandbyAudioUsable(can_shu.audio, yin_pin_di_zhi)
    this.pauseSlot(can_shu.audio)
    if (!yi_tong_yuan_ke_yong) {
      can_shu.audio.src = yin_pin_di_zhi
      can_shu.audio.preload = 'auto'
      can_shu.audio.load()
    }
    can_shu.accept({ slot: can_shu.standbySlot, key: can_shu.key, resolved: can_shu.resolved })
    return true
  }
}
