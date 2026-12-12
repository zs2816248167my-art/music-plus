import { useEffect, useMemo, useRef } from 'react'
import type { ImmersiveConfig, Track } from '../../../shared/ipcTypes'
import { DesktopAudioAnalyzer } from './audioAnalyzer'
import { ambientStarBuffers, computeStageCamera, createAmbientStars, hashSeed, projectAmbientStars, starCountForQuality } from './starfieldEngine'

export interface StarfieldCanvasProps {
  track: Track | null
  immersive: ImmersiveConfig
  analyzer: DesktopAudioAnalyzer
  playing: boolean
  audioElements?: Array<HTMLAudioElement | null>
  dominantHue?: string
  dragRotation?: { pitch: number; yaw: number }
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
const EMPTY_AUDIO_ELEMENTS: Array<HTMLAudioElement | null> = []

const hexToRgb = (value: string) => {
  const source = value.replace('#', '')
  const normalized = source.length === 3 ? source.split('').map((item) => item + item).join('') : source
  const parsed = Number.parseInt(normalized, 16)
  if (!Number.isFinite(parsed)) return [168, 246, 255]
  return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255]
}

export default function StarfieldCanvas({ track, immersive, analyzer, playing, audioElements = EMPTY_AUDIO_ELEMENTS, dominantHue, dragRotation }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<number | undefined>()
  const imageRef = useRef<HTMLImageElement | null>(null)
  const visibleRef = useRef(true)
  const immersiveRef = useRef(immersive)
  const playingRef = useRef(playing)
  const hueRef = useRef(dominantHue || immersive.lyricColor || '#A8F6FF')
  const audioElementsRef = useRef(audioElements)
  const dragRotationRef = useRef(dragRotation ?? { pitch: 0, yaw: 0 })
  const phaseRef = useRef(0)
  const lastNowRef = useRef<number | null>(null)
  const smoothAccentRef = useRef(0)
  immersiveRef.current = immersive
  playingRef.current = playing
  hueRef.current = dominantHue || immersive.lyricColor || '#A8F6FF'
  audioElementsRef.current = audioElements
  dragRotationRef.current = dragRotation ?? { pitch: 0, yaw: 0 }
  const stars = useMemo(() => {
    const count = starCountForQuality(immersive.particleQuality)
    return count ? createAmbientStars(hashSeed(track?.id || 'music-plus'), count) : []
  }, [immersive.particleQuality, track?.id])
  const points = useMemo(() => ambientStarBuffers(stars), [stars])
  const used = useMemo(() => new Int32Array(24), [stars])
  const starsRef = useRef(stars)
  const pointsRef = useRef(points)
  const usedRef = useRef(used)
  starsRef.current = stars
  pointsRef.current = points
  usedRef.current = used

  useEffect(() => {
    for (const audio of audioElementsRef.current) if (audio) analyzer.attachAudioElement(audio)
  }, [analyzer])

  useEffect(() => {
    const wallpaper = immersive.customWallpaper
    imageRef.current = null
    if (!wallpaper) return
    const image = new Image()
    image.onload = () => { imageRef.current = image }
    image.src = wallpaper
    return () => { image.onload = null }
  }, [immersive.customWallpaper])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    let width = 0
    let height = 0
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      const nextW = Math.round(width * ratio)
      const nextH = Math.round(height * ratio)
      if (nextW !== canvas.width || nextH !== canvas.height) {
        canvas.width = nextW
        canvas.height = nextH
        context.setTransform(ratio, 0, 0, ratio, 0, 0)
      }
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    const visibility = new IntersectionObserver(([entry]) => { visibleRef.current = Boolean(entry?.isIntersecting) }, { threshold: 0.01 })
    visibility.observe(canvas)
    const draw = (now: number) => {
      frameRef.current = window.requestAnimationFrame(draw)
      const previousNow = lastNowRef.current ?? now
      const dt = Math.min(0.05, Math.max(0, (now - previousNow) / 1000))
      lastNowRef.current = now
      const config = immersiveRef.current
      const isReduced = config.respectReducedMotion && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      const effectsEnabled = config.visualEffectsEnabled && !isReduced
      if (playingRef.current && config.backgroundMotion && !isReduced) phaseRef.current += dt * config.reactiveVisuals.speed
      if (!visibleRef.current || document.visibilityState === 'hidden') return
      if (width <= 0 || height <= 0) return
      const elapsed = phaseRef.current
      const fx = config.reactiveVisuals
      const audio = analyzer.sample(fx, playingRef.current && effectsEnabled)
      const accentTarget = effectsEnabled ? audio.treble * fx.trebleWeight * 0.15 + audio.beat * fx.bassWeight * 0.35 + audio.beatImpulse * 0.25 : 0
      smoothAccentRef.current += (accentTarget - smoothAccentRef.current) * Math.min(1, dt * 10)
      const rgb = hexToRgb(hueRef.current)
      context.clearRect(0, 0, width, height)
      if (imageRef.current) {
        const image = imageRef.current
        const scale = Math.max(width / image.width, height / image.height)
        const imageWidth = image.width * scale
        const imageHeight = image.height * scale
        context.globalAlpha = 0.76
        context.drawImage(image, (width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight)
        context.globalAlpha = 1
      } else {
        const background = context.createLinearGradient(0, 0, width, height)
        background.addColorStop(0, '#02050c')
        background.addColorStop(0.52, '#050a15')
        background.addColorStop(1, '#010207')
        context.fillStyle = background
        context.fillRect(0, 0, width, height)
        const glow = context.createRadialGradient(width * 0.52, height * 0.42, 0, width * 0.52, height * 0.42, Math.max(width, height) * 0.75)
        const pulse = 0.15 + (effectsEnabled ? audio.beatImpulse * 0.12 : 0) + (effectsEnabled && config.backgroundMotion ? Math.sin(elapsed * 0.35) * 0.025 : 0)
        glow.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${pulse})`)
        glow.addColorStop(1, 'rgba(0,0,0,0)')
        context.fillStyle = glow
        context.fillRect(0, 0, width, height)
      }

      const currentStars = starsRef.current
      const currentPoints = pointsRef.current
      const currentUsed = usedRef.current
      if (!imageRef.current && currentStars.length) {
        const camera = computeStageCamera(audio, fx, effectsEnabled && playingRef.current && config.starPulseEnabled)
        const drag = dragRotationRef.current
        const yaw = ((drag.yaw + camera.yaw) * Math.PI) / 180 + (effectsEnabled ? Math.sin(elapsed * 0.025) * 0.045 : 0)
        const pitch = ((drag.pitch + camera.pitch) * Math.PI) / 180 + (effectsEnabled ? Math.sin(elapsed * 0.019) * 0.025 : 0)
        projectAmbientStars(currentStars, width, height, yaw, pitch, currentPoints, currentUsed, elapsed, fx, audio)
        const starPalette = [
          [111, 136, 159],
          [146, 164, 187],
          [159, 186, 200],
          [188, 208, 221],
        ]
        for (let bucket = 0; bucket < 24; bucket += 1) {
          const count = currentUsed[bucket]
          if (!count) continue
          const twinkle = 0.96 + (effectsEnabled ? Math.sin(elapsed * 0.19 + bucket * 1.7) * 0.035 : 0)
          const accent = 1 + smoothAccentRef.current * fx.intensity
          const baseAlpha = bucket % 2 ? 0.72 : 0.42
          const brightness = clamp01(baseAlpha * twinkle * accent * (1 - fx.backgroundDim * 0.65))
          const baseTint = starPalette[Math.floor((bucket % 8) / 2)]
          const mix = clamp01((fx.colorTension - 0.6) * 0.35)
          const r = Math.round(baseTint[0] * (1 - mix) + rgb[0] * mix)
          const g = Math.round(baseTint[1] * (1 - mix) + rgb[1] * mix)
          const b = Math.round(baseTint[2] * (1 - mix) + rgb[2] * mix)
          const bucketPoints = currentPoints[bucket]
          const radius = (bucket < 8 ? 0.65 : bucket < 16 ? 0.95 : 1.3) * fx.particleSize
          if (fx.particleGlow && fx.bloom > 0) {
            const glowR = radius * 3.8
            context.fillStyle = `rgba(${r},${g},${b},${clamp01(brightness * 0.16 * fx.bloom)})`
            context.beginPath()
            for (let index = 0; index < count; index += 2) {
              const x = bucketPoints[index]
              const y = bucketPoints[index + 1]
              context.moveTo(x + glowR, y)
              context.arc(x, y, glowR, 0, Math.PI * 2)
            }
            context.fill()
          }
          context.fillStyle = `rgba(${r},${g},${b},${brightness})`
          context.beginPath()
          for (let index = 0; index < count; index += 2) {
            const x = bucketPoints[index]
            const y = bucketPoints[index + 1]
            context.moveTo(x + radius, y)
            context.arc(x, y, radius, 0, Math.PI * 2)
          }
          context.fill()
        }
      }

      const dim = clamp01(fx.backgroundDim * 0.5)
      if (dim > 0) {
        context.fillStyle = `rgba(0,0,0,${dim})`
        context.fillRect(0, 0, width, height)
      }

      const band = (index: number) => {
        const weight = index < 11 ? fx.bassWeight : index < 25 ? fx.midWeight : fx.trebleWeight
        return Math.min(1.5, audio.spectrum[index] * weight)
      }
      const tint = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`
      if (effectsEnabled && fx.terrainEnabled) {
        const baseY = height * fx.terrainOffset
        const depth = height * (0.08 + fx.terrainDepth * 0.26)
        const travel = (elapsed * 0.25) % 1
        context.lineJoin = 'round'
        for (let row = 0; row <= 12; row += 1) {
          const perspective = Math.min(1, (row + travel) / 13)
          const terrainWidth = width * (0.25 + perspective * 1.1)
          const y = baseY - depth + depth * perspective * perspective
          context.beginPath()
          for (let index = 0; index < 32; index += 1) {
            const x = width * 0.5 + (index / 31 - 0.5) * terrainWidth
            const value = band(index) * height * 0.1 * fx.terrainHeight * (0.25 + perspective * 0.75)
            if (index === 0) context.moveTo(x, y - value)
            else context.lineTo(x, y - value)
          }
          context.strokeStyle = tint
          context.globalAlpha = (0.08 + perspective * 0.32) * (1 - fx.backgroundDim * 0.85)
          context.lineWidth = 0.5 + perspective * 0.7
          context.stroke()
          if (fx.particleGlow && fx.bloom > 0) {
            context.globalAlpha = 0.07 * fx.bloom
            context.lineWidth = 5
            context.stroke()
          }
        }
      }
      if (effectsEnabled && fx.spectrumEnabled) {
        const spectrumWidth = width * 0.68
        const bottom = height * 0.78
        const gap = spectrumWidth / 32
        context.strokeStyle = tint
        context.lineCap = 'round'
        context.globalAlpha = 0.48 * (1 - fx.backgroundDim * 0.85)
        context.lineWidth = Math.max(2, gap * 0.36)
        for (let index = 0; index < 32; index += 1) {
          const x = (width - spectrumWidth) * 0.5 + gap * (index + 0.5)
          const value = band(index) * height * 0.047
          if (value > 0.1) {
            context.beginPath()
            context.moveTo(x, bottom)
            context.lineTo(x, bottom - value)
            context.stroke()
          }
        }
      }
      context.globalAlpha = 1
    }
    frameRef.current = window.requestAnimationFrame(draw)
    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current)
      observer.disconnect()
      visibility.disconnect()
    }
  }, [analyzer])

  return <canvas ref={canvasRef} className="immersive-starfield" aria-hidden="true" />
}
