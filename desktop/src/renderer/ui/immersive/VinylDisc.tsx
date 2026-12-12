import { useEffect, useRef, useState } from 'react'
import type { Track } from '../../../shared/ipcTypes'

export interface VinylDiscProps {
  track: Track | null
  playing: boolean
  onToggleMode?: () => void
  proxyImage?: (url: string) => Promise<string>
}

export default function VinylDisc({ track, playing, onToggleMode, proxyImage }: VinylDiscProps) {
  const [angle, setAngle] = useState(0)
  const [cover, setCover] = useState(track?.img || '')
  const angleRef = useRef(0)
  const lastFrameRef = useRef<number | undefined>()
  const lastTimeRef = useRef<number | null>(null)

  useEffect(() => {
    let active = true
    const source = track?.img || ''
    setCover(source)
    if (!source || !proxyImage) return () => { active = false }
    void proxyImage(source).then((value) => { if (active && value) setCover(value) }).catch(() => undefined)
    return () => { active = false }
  }, [proxyImage, track?.img])

  useEffect(() => {
    if (lastFrameRef.current) window.cancelAnimationFrame(lastFrameRef.current)
    lastTimeRef.current = null
    if (!playing) return undefined
    const tick = (now: number) => {
      if (lastTimeRef.current == null) lastTimeRef.current = now
      const delta = Math.min(80, now - lastTimeRef.current)
      lastTimeRef.current = now
      angleRef.current = (angleRef.current + delta * 0.018) % 360
      setAngle(angleRef.current)
      lastFrameRef.current = window.requestAnimationFrame(tick)
    }
    lastFrameRef.current = window.requestAnimationFrame(tick)
    return () => { if (lastFrameRef.current) window.cancelAnimationFrame(lastFrameRef.current); lastFrameRef.current = undefined }
  }, [playing])

  return <div className="vinyl-stage" onClick={onToggleMode} role={onToggleMode ? 'button' : undefined} tabIndex={onToggleMode ? 0 : undefined} aria-label={onToggleMode ? '切换唱片与歌词模式' : undefined}>
    <div className="vinyl-halo" />
    <div className="vinyl-disc" style={{ transform: `rotate(${angle}deg)` }}>
      <div className="vinyl-grooves" />
      <div className="vinyl-label">{cover ? <img src={cover} alt={`${track?.name || '歌曲'}封面`} /> : <span>MUSIC++</span>}</div>
      <div className="vinyl-spindle"><i /></div>
    </div>
    <div className={`vinyl-tonearm ${playing ? 'is-engaged' : ''}`} aria-hidden="true"><div className="tonearm-pivot" /><div className="tonearm-bar" /><div className="tonearm-cartridge" /></div>
    <div className="vinyl-caption"><strong>{track?.name || '未选择歌曲'}</strong><span>{track?.singer || '选择歌曲开始播放'}</span></div>
  </div>
}
