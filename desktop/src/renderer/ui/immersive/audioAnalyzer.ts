import type { ReactiveVisualsConfig } from '../../../shared/ipcTypes'

export interface AudioMotionFrame {
  spectrum: Float32Array
  bass: number
  mid: number
  treble: number
  beat: number
  beatImpulse: number
  active: boolean
}

const BAND_COUNT = 32
const MIN_HZ = 30
const MAX_HZ = 16_000
const SILENCE_GATE = 0.008
const MIN_KICK_INTERVAL_MS = 120

const clamp01 = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))

export class DesktopAudioAnalyzer {
  private context: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private frequencyData = new Uint8Array(0)
  private spectrum = new Float32Array(BAND_COUNT)
  private readonly sources = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>()
  private destinationConnected = false
  private lowAverage = 0
  private beatImpulse = 0
  private lastKickAt = -Infinity
  private lastSampleAt = 0

  private ensureGraph() {
    if (this.context && this.analyser) return
    const AudioContextCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextCtor) return
    this.context = new AudioContextCtor()
    this.analyser = this.context.createAnalyser()
    this.analyser.fftSize = 2048
    this.analyser.smoothingTimeConstant = 0.72
    this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount)
  }

  attachAudioElement(audio: HTMLAudioElement) {
    if (!audio) return
    this.ensureGraph()
    if (!this.analyser || !this.context || this.sources.has(audio)) return
    try {
      const source = this.context.createMediaElementSource(audio)
      source.connect(this.analyser)
      if (!this.destinationConnected) {
        this.analyser.connect(this.context.destination)
        this.destinationConnected = true
      }
      this.sources.set(audio, source)
    } catch {
      // 浏览器拒绝重复挂接时保持原音频播放链路不变。
    }
  }

  async resume() {
    this.ensureGraph()
    if (this.context?.state === 'suspended') await this.context.resume()
  }

  resetHistory() {
    this.spectrum.fill(0)
    this.lowAverage = 0
    this.beatImpulse = 0
    this.lastKickAt = -Infinity
    this.lastSampleAt = 0
  }

  private silent(): AudioMotionFrame {
    this.spectrum.fill(0)
    this.beatImpulse = 0
    return { spectrum: this.spectrum, bass: 0, mid: 0, treble: 0, beat: 0, beatImpulse: 0, active: false }
  }

  sample(fx: ReactiveVisualsConfig, playing: boolean): AudioMotionFrame {
    this.ensureGraph()
    const analyser = this.analyser
    const context = this.context
    if (!playing || !analyser || !context || context.state !== 'running') return this.silent()
    analyser.getByteFrequencyData(this.frequencyData)
    const sampleRate = context.sampleRate
    const binHz = sampleRate / analyser.fftSize
    const logSpan = Math.log(MAX_HZ / MIN_HZ)
    let totalEnergy = 0
    let bass = 0
    let mid = 0
    let treble = 0
    for (let band = 0; band < BAND_COUNT; band += 1) {
      const lowHz = MIN_HZ * Math.exp(logSpan * band / BAND_COUNT)
      const highHz = MIN_HZ * Math.exp(logSpan * (band + 1) / BAND_COUNT)
      const start = Math.max(0, Math.floor(lowHz / binHz))
      const end = Math.min(this.frequencyData.length - 1, Math.max(start, Math.ceil(highHz / binHz)))
      let sum = 0
      let count = 0
      for (let index = start; index <= end; index += 1) {
        sum += this.frequencyData[index] / 255
        count += 1
      }
      const value = clamp01(count ? sum / count : 0)
      this.spectrum[band] = value
      totalEnergy += value
      if (band < 11) bass += value
      else if (band < 25) mid += value
      else treble += value
    }
    bass = clamp01(bass / 11)
    mid = clamp01(mid / 14)
    treble = clamp01(treble / 7)
    const active = totalEnergy / BAND_COUNT > SILENCE_GATE
    if (!active) return this.silent()

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const elapsed = this.lastSampleAt > 0 ? Math.min(0.2, Math.max(0.001, (now - this.lastSampleAt) / 1000)) : 1 / 60
    this.lastSampleAt = now
    const lowHz = Math.max(20, fx.kickLowHz)
    const highHz = Math.max(lowHz + 1, fx.kickHighHz)
    const firstBand = Math.max(0, Math.floor(Math.log(lowHz / MIN_HZ) / logSpan * BAND_COUNT))
    const lastBand = Math.min(BAND_COUNT - 1, Math.ceil(Math.log(highHz / MIN_HZ) / logSpan * BAND_COUNT))
    let kick = 0
    let kickCount = 0
    for (let band = firstBand; band <= lastBand; band += 1) {
      kick += this.spectrum[band]
      kickCount += 1
    }
    kick = kickCount ? kick / kickCount : bass
    const rise = Math.max(0, kick - this.lowAverage)
    this.lowAverage += (kick - this.lowAverage) * (1 - Math.pow(0.001, elapsed / 0.35))
    const threshold = fx.kickAuto ? 0.055 / Math.max(0.25, fx.kickSensitivity) : 0.11 / Math.max(0.25, fx.kickSensitivity)
    const canKick = now - this.lastKickAt >= MIN_KICK_INTERVAL_MS
    if (kick > 0.05 && rise > threshold && canKick) {
      this.lastKickAt = now
      this.beatImpulse = clamp01(rise * (3.4 + fx.kickSensitivity * 1.4))
    } else {
      this.beatImpulse *= Math.pow(0.001, elapsed / 0.18)
    }
    return {
      spectrum: this.spectrum,
      bass,
      mid,
      treble,
      beat: clamp01(kick),
      beatImpulse: clamp01(this.beatImpulse),
      active: true,
    }
  }
}

export const desktopAudioAnalyzer = new DesktopAudioAnalyzer()
