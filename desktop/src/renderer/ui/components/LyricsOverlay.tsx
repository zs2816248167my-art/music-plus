import { Disc3, Pause, Play, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { LyricResult, Track } from '../../../shared/ipcTypes'
import { activeLyricIndex, mergeLyrics } from '../utils'
import CoverImage from './CoverImage'

interface LyricsOverlayProps {
  track: Track | null
  lyric: LyricResult | null
  time: number
  playing: boolean
  onClose: () => void
  onSeek: (time: number) => void
  proxyImage?: (url: string) => Promise<string>
}

export default function LyricsOverlay({ track, lyric, time, playing, onClose, onSeek, proxyImage }: LyricsOverlayProps) {
  const lines = useMemo(() => mergeLyrics(lyric), [lyric])
  const active = activeLyricIndex(lines, time)
  const listRef = useRef<HTMLDivElement>(null)
  const [autoScroll, setAutoScroll] = useState(true)
  const resumeTimer = useRef<number | undefined>()

  useEffect(() => {
    if (!autoScroll || active < 0) return
    const node = listRef.current?.querySelector<HTMLElement>(`[data-line-index="${active}"]`)
    node?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [active, autoScroll])

  useEffect(() => () => { if (resumeTimer.current) window.clearTimeout(resumeTimer.current) }, [])
  const pauseAutoScroll = () => {
    setAutoScroll(false)
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current)
    resumeTimer.current = window.setTimeout(() => setAutoScroll(true), 4000)
  }

  return <div className="lyrics-screen" style={{ '--lyric-bg': track?.img ? `url(${track.img})` : 'none' } as CSSProperties}>
    <button className="lyrics-close icon-btn" aria-label="关闭歌词" onClick={onClose}><X /></button>
    <div className="lyric-art"><div className={`record ${playing ? 'record-spinning' : ''}`}><CoverImage src={track?.img} alt={`${track?.name ?? '歌曲'}封面`} proxyImage={proxyImage} /></div><span>NOW PLAYING</span><h2>{track?.name ?? '未选择歌曲'}</h2><p>{track?.singer ?? '选择歌曲后这里会显示歌词'}</p><div className="lyric-state">{playing ? <Play size={12} /> : <Pause size={12} />} {playing ? '正在播放' : '已暂停'}</div></div>
    <div ref={listRef} className="lyric-lines" onWheel={pauseAutoScroll}>
      {lines.length ? lines.map((line, index) => <button data-line-index={index} className={active === index ? 'lyric-active' : ''} key={`${line.time}-${index}`} onClick={() => onSeek(line.time)}><span>{line.text}</span>{line.translation && <small>{line.translation}</small>}</button>) : <div className="empty">暂无歌词，试试切换到其他音源或稍后重试。</div>}
    </div>
  </div>
}
