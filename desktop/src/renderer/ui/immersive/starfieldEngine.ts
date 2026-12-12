import type { ParticleQuality, ReactiveVisualsConfig } from '../../../shared/ipcTypes'
import type { AudioMotionFrame } from './audioAnalyzer'

export const STAR_BUCKETS = 24
export const MAX_AMBIENT_STARS = 6400

export interface AmbientStar {
  x: number
  y: number
  z: number
  bucket: number
  velocityX: number
  velocityY: number
  velocityZ: number
}

export interface StageCamera {
  scale: number
  pitch: number
  yaw: number
}

export interface LyricRotation {
  pitch: number
  yaw: number
}

export interface LyricSpin {
  rotation: LyricRotation
  pitchSpeed: number
  yawSpeed: number
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

const mulberry32 = (seed: number) => {
  let state = seed >>> 0
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const hashSeed = (value: string) => {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export const starCountForQuality = (quality: ParticleQuality) => {
  if (quality === 'off') return 0
  if (quality === 'low') return 1200
  if (quality === 'high') return MAX_AMBIENT_STARS
  return 3600
}

export const createAmbientStars = (seed: number, count: number): AmbientStar[] => {
  const random = mulberry32(seed)
  const safeCount = clamp(Math.floor(count), 0, MAX_AMBIENT_STARS)
  const stars = new Array<AmbientStar>(safeCount)
  for (let index = 0; index < safeCount; index += 1) {
    const u = random() * 2 - 1
    const v = random()
    const w = random()
    const scatter = random() + random() + random() - 1.5
    const ribbon = index % 10 < 7
    const arm = index % 2
    const x = u * 1.65
    const y = ribbon ? -0.4 * u + Math.sin(u * 3.1 + arm * 0.9) * 0.22 + (arm - 0.5) * 0.1 + scatter * (0.025 + v * 0.1) : (v - 0.5) * 2.3
    const z = ribbon ? Math.cos(u * 2.7 + arm) * 0.34 + (arm - 0.5) * 0.35 + (w - 0.5) * 0.16 : (w - 0.5) * 1.7
    const magnitude = random()
    const size = magnitude < 0.74 ? 0 : magnitude < 0.96 ? 1 : 2
    const tint = Math.floor(random() * 4)
    const brightness = random() < 0.66 ? 0 : 1
    const direction = random() * Math.PI * 2
    const speed = 0.012 + random() * 0.025
    stars[index] = { x, y, z, bucket: size * 8 + tint * 2 + brightness, velocityX: Math.cos(direction) * speed, velocityY: Math.sin(direction) * speed, velocityZ: (random() - 0.5) * 0.018 }
  }
  return stars
}

export const ambientStarBuffers = (stars: AmbientStar[]) => {
  const sizes = new Int32Array(STAR_BUCKETS)
  for (const star of stars) sizes[star.bucket] += 2
  return Array.from({ length: STAR_BUCKETS }, (_, index) => new Float32Array(sizes[index]))
}

export const projectAmbientStars = (
  stars: AmbientStar[], width: number, height: number, yaw: number, pitch: number,
  points: Float32Array[], used: Int32Array | number[], elapsedSeconds: number,
  fx: ReactiveVisualsConfig, audio: AudioMotionFrame,
) => {
  for (let index = 0; index < STAR_BUCKETS; index += 1) used[index] = 0
  if (width <= 0 || height <= 0 || !Number.isFinite(yaw) || !Number.isFinite(pitch)) return
  const cy = Math.cos(yaw)
  const sy = Math.sin(yaw)
  const cp = Math.cos(pitch)
  const sp = Math.sin(pitch)
  const unit = Math.min(width, height)
  const focal = unit * (3.2 - fx.depth * 2)
  const time = Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0
  const sway = Math.sin(time * 0.45) * 0.65
  const twist = fx.twist * (0.25 + Math.sin(time * 0.07) * 0.15)
  const expansion = 1 + fx.scatter * 0.85 + audio.beatImpulse * fx.intensity * fx.bassWeight * 0.045
  for (let index = 0; index < stars.length; index += 1) {
    const star = stars[index]
    const dx = (((star.x + star.velocityX * time + 1.8) % 3.6 + 3.6) % 3.6 - 1.8)
    const dy = (((star.y + star.velocityY * time + 1.3) % 2.6 + 2.6) % 2.6 - 1.3)
    const dz = (((star.z + star.velocityZ * time + 1) % 2 + 2) % 2 - 1)
    const x = (dx + star.velocityY * sway + star.z * twist) * width * 0.38 * expansion
    const y = (dy + star.velocityX * sway + star.x * twist * 0.3 + star.velocityY * fx.scatter * 12) * height * 0.68 * expansion
    const z = dz * unit * (0.5 + fx.depth * 1.5)
    const rx = x * cy + z * sy
    const rz = z * cy - x * sy
    const ry = y * cp - rz * sp
    const depth = y * sp + rz * cp
    if (focal + depth < focal * 0.25) continue
    const perspective = focal / (focal + depth)
    const px = width * 0.5 + rx * perspective
    const py = height * 0.48 + ry * perspective
    if (px < -4 || px > width + 4 || py < -4 || py > height + 4) continue
    const bucket = star.bucket
    const offset = used[bucket] as number
    const target = points[bucket]
    if (offset + 1 >= target.length) continue
    target[offset] = px
    target[offset + 1] = py
    used[bucket] = offset + 2
  }
}

export const weightedAudioEnergy = (audio: AudioMotionFrame, fx: ReactiveVisualsConfig) =>
  clamp((audio.bass * fx.bassWeight + audio.mid * fx.midWeight + audio.treble * fx.trebleWeight) / 2.1, 0, 1)

export const computeStageCamera = (audio: AudioMotionFrame, fx: ReactiveVisualsConfig, reactive: boolean): StageCamera => {
  if (!reactive || !fx.cinemaEnabled || fx.intensity <= 0 || fx.cinema <= 0) return { scale: 1, pitch: 0, yaw: 0 }
  const amount = fx.intensity * fx.cinema
  const energy = weightedAudioEnergy(audio, fx)
  const beat = audio.beatImpulse * fx.bassWeight
  const orbitPitch = audio.bass - audio.treble
  const orbitYaw = audio.mid - audio.bass * 0.5
  const pitch = (orbitPitch * energy * 2 - beat * 1.6 - audio.bass * fx.bassWeight * 0.35) * amount
  return { scale: 1 + (beat * 0.018 + energy * 0.006) * amount, pitch, yaw: (orbitYaw * energy * 3.8 + audio.mid * fx.midWeight - audio.treble * fx.trebleWeight) * amount * 1.3 }
}

export const rotateLyric = (rotation: LyricRotation, dx: number, dy: number): LyricRotation => ({
  yaw: clamp(rotation.yaw + dx * 0.32, -68, 68),
  pitch: clamp(rotation.pitch - dy * 0.32, -42, 42),
})

export const lyricReleaseSpin = (rotation: LyricRotation, dx: number, dy: number): LyricSpin => ({
  rotation: { ...rotation },
  yawSpeed: clamp(dx * 0.018, -1.2, 1.2),
  pitchSpeed: clamp(-dy * 0.018, -1.2, 1.2),
})

export const advanceLyricSpin = (spin: LyricSpin, deltaSeconds: number): LyricSpin => {
  const dt = clamp(deltaSeconds, 0, 0.05)
  const damping = Math.pow(0.08, dt)
  const nextYawSpeed = spin.yawSpeed * damping
  const nextPitchSpeed = spin.pitchSpeed * damping
  const nextRotation = rotateLyric(spin.rotation, nextYawSpeed * dt * 60 / 0.32, -nextPitchSpeed * dt * 60 / 0.32)
  return {
    rotation: { yaw: Math.abs(nextYawSpeed) < 0.001 ? nextRotation.yaw * 0.92 : nextRotation.yaw, pitch: Math.abs(nextPitchSpeed) < 0.001 ? nextRotation.pitch * 0.92 : nextRotation.pitch },
    yawSpeed: Math.abs(nextYawSpeed) < 0.0015 ? 0 : nextYawSpeed,
    pitchSpeed: Math.abs(nextPitchSpeed) < 0.0015 ? 0 : nextPitchSpeed,
  }
}

export const extractDominantHue = async (imageUrl: string, fallback = '#A8F6FF'): Promise<string> => {
  if (!imageUrl || typeof Image === 'undefined') return fallback
  try {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.src = imageUrl
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('image load failed'))
    })
    const canvas = document.createElement('canvas')
    canvas.width = 24
    canvas.height = 24
    const context = canvas.getContext('2d')
    if (!context) return fallback
    context.drawImage(image, 0, 0, 24, 24)
    const pixels = context.getImageData(0, 0, 24, 24).data
    let red = 0
    let green = 0
    let blue = 0
    let weight = 0
    for (let index = 0; index < pixels.length; index += 4) {
      const alpha = pixels[index + 3] / 255
      const brightness = (pixels[index] + pixels[index + 1] + pixels[index + 2]) / 765
      const contribution = alpha * (0.35 + brightness)
      red += pixels[index] * contribution
      green += pixels[index + 1] * contribution
      blue += pixels[index + 2] * contribution
      weight += contribution
    }
    if (!weight) return fallback
    return `#${[red, green, blue].map((value) => Math.round(value / weight).toString(16).padStart(2, '0')).join('')}`
  } catch {
    return fallback
  }
}
