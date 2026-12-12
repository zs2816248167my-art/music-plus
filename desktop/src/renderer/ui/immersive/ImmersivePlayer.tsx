import { ChevronDown, Expand, Heart, ListMusic, Lock, MessageCircle, MoreHorizontal, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Square, Unlock, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { AudioQuality, ImmersiveConfig, LyricResult, PlayMode, Track, TrackListeningSummary } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'
import type { DesktopAudioAnalyzer } from './audioAnalyzer'
import PlayerSettingsDrawer from './PlayerSettingsDrawer'
import SpatialLyrics from './SpatialLyrics'
import StarfieldCanvas from './StarfieldCanvas'
import VinylDisc from './VinylDisc'
import './immersive.css'
import { extractDominantHue, type LyricRotation } from './starfieldEngine'
import { usePlaybackClock } from '../playbackClock'

export interface ImmersivePlayerProps {
  open: boolean
  track: Track | null
  lyric: LyricResult | null
  customLyric?: string
  playing: boolean
  favorite: boolean
  playMode: PlayMode
  quality: AudioQuality
  volume: number
  muted: boolean
  playbackRate: number
  sleepTimerLabel?: string
  sleepTimerRemainingSec: number | null
  sleepAfterCurrent: boolean
  immersive: ImmersiveConfig
  analyzer: DesktopAudioAnalyzer
  trackSummary: TrackListeningSummary | null
  onClose: () => void
  onTogglePlay: () => void
  onPrev: () => void
  onNext: () => void
  onSeek: (seconds: number) => void
  onToggleFavorite: () => void
  onCyclePlayMode: () => void
  onChangeVolume: (value: number) => void
  onToggleMute: () => void
  onChangePlaybackRate: (rate: number) => void
  onChangeQuality: (quality: AudioQuality) => void
  onSetSleepTimer: (minutes: number | null, afterCurrent?: boolean) => void
  onUpdateImmersive: (patch: Partial<ImmersiveConfig>) => void
  onSaveCustomLyric: (trackId: string, lrc: string | null) => void
  onOpenComments: () => void
  onOpenArtist: (singer: string) => void
  onOpenSongInfo: () => void
  onOpenQueue: () => void
  onAddToPlaylist: () => void
  onDownload: () => void
  onSwitchSource: () => void
  onShare: () => void
  onPickWallpaper: () => void
  proxyImage?: (url: string) => Promise<string>
}

const modeIcons: Record<PlayMode, typeof Repeat> = {
  list: Repeat,
  shuffle: Shuffle,
  order: SkipForward,
  single: Repeat1,
  stop: Square,
}

const modeLabels: Record<PlayMode, string> = {
  list: '列表循环',
  shuffle: '随机播放',
  order: '顺序播放',
  single: '单曲循环',
  stop: '播完停止',
}

export default function ImmersivePlayer(props: ImmersivePlayerProps) {
  const { currentTime, duration } = usePlaybackClock()
  const [view, setView] = useState<'disc' | 'lyrics'>('disc')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [locked, setLocked] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [draggingTime, setDraggingTime] = useState<number | null>(null)
  const [dominantHue, setDominantHue] = useState(props.immersive.lyricColor)
  const [dragRotation, setDragRotation] = useState<LyricRotation>({ pitch: 0, yaw: 0 })
  const controlsTimerRef = useRef<number | undefined>()
  const controlsHoverRef = useRef(false)

  useEffect(() => {
    let active = true
    const run = async () => {
      const rawUrl = props.track?.img || ''
      const resolvedUrl = rawUrl && props.proxyImage ? await props.proxyImage(rawUrl).catch(() => rawUrl) : rawUrl
      const value = await extractDominantHue(resolvedUrl, props.immersive.lyricColor)
      if (active) setDominantHue(value)
    }
    void run()
    return () => { active = false }
  }, [props.immersive.lyricColor, props.proxyImage, props.track?.img])

  useEffect(() => {
    if (!props.open) return undefined
    const wake = () => {
      setControlsVisible(true)
      if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current)
      controlsTimerRef.current = undefined
      if (!controlsHoverRef.current && !locked && !drawerOpen) controlsTimerRef.current = window.setTimeout(() => setControlsVisible(false), 3000)
    }
    window.addEventListener('mousemove', wake)
    window.addEventListener('pointerdown', wake)
    wake()
    return () => {
      window.removeEventListener('mousemove', wake)
      window.removeEventListener('pointerdown', wake)
      if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current)
      controlsTimerRef.current = undefined
    }
  }, [drawerOpen, locked, props.open])

  const keepControlsVisible = () => {
    controlsHoverRef.current = true
    setControlsVisible(true)
    if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current)
    controlsTimerRef.current = undefined
  }
  const releaseControlsHover = () => {
    controlsHoverRef.current = false
    setControlsVisible(true)
    if (!locked && !drawerOpen) controlsTimerRef.current = window.setTimeout(() => setControlsVisible(false), 3000)
  }

  if (!props.open) return null

  const current = draggingTime ?? currentTime
  const percent = duration > 0 ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0
  const ModeIcon = modeIcons[props.playMode] ?? Repeat

  const toggleFullscreen = () => {
    if (window.musicPlus?.window?.toggleFullscreen) {
      void window.musicPlus.window.toggleFullscreen()
      return
    }
    if (document.fullscreenElement) void document.exitFullscreen?.()
    else void document.documentElement.requestFullscreen?.()
  }

  return (
    <div
      className={`immersive-player ${controlsVisible || drawerOpen ? 'controls-visible' : 'controls-hidden'} ${view === 'lyrics' ? 'lyrics-focus' : ''}`}
      onMouseMove={() => setControlsVisible(true)}
    >
      <StarfieldCanvas
        track={props.track}
        immersive={props.immersive}
        analyzer={props.analyzer}
        playing={props.playing}
        dominantHue={dominantHue}
        dragRotation={dragRotation}
      />

      <header className="immersive-topbar" onMouseEnter={keepControlsVisible} onMouseLeave={releaseControlsHover}>
        <button type="button" className="icon-btn" aria-label="收起沉浸式播放器" title="收起沉浸式播放器 (Esc)" onClick={props.onClose}>
          <ChevronDown />
        </button>
        <div className="immersive-title">
          <strong>{props.track?.name || 'MUSIC++'}</strong>
          <span>{props.track?.singer || '沉浸式空间播放器'}</span>
        </div>
        <div className="immersive-top-actions">
          <div className="view-switch">
             <button type="button" className={view === 'disc' ? 'active' : ''} onClick={() => setView('disc')}>唱片</button>
             <button type="button" className={view === 'lyrics' ? 'active' : ''} onClick={() => setView('lyrics')}>歌词</button>
          </div>
           <button
             type="button"
            className={`icon-btn ${locked ? 'active' : ''}`}
            aria-label={locked ? '解锁控件' : '锁定控件'}
            title={locked ? '已锁定控件常显' : '空闲自动隐藏控件'}
            onClick={() => setLocked((value) => !value)}
          >
            {locked ? <Lock size={17} /> : <Unlock size={17} />}
          </button>
           <button type="button" className="icon-btn" aria-label="全屏切换" title="全屏切换" onClick={toggleFullscreen}>
            <Expand size={17} />
          </button>
           <button type="button" className="icon-btn" aria-label="更多设置" title="歌词与星空粒子设置" onClick={() => setDrawerOpen(true)}>
            <MoreHorizontal size={18} />
          </button>
        </div>
      </header>

      <main className="immersive-main">
        {view === 'disc' ? (
          <div className="immersive-split">
            <section className="immersive-vinyl-pane">
              <VinylDisc
                track={props.track}
                playing={props.playing}
                onToggleMode={() => setView('lyrics')}
                proxyImage={props.proxyImage}
              />
            </section>
            <section className="immersive-lyrics-pane">
              <SpatialLyrics
                track={props.track}
                lyric={props.lyric}
                customLyric={props.customLyric}
                time={currentTime}
                duration={duration}
                playing={props.playing}
                immersive={props.immersive}
                onSeek={props.onSeek}
                onTogglePlay={props.onTogglePlay}
                onInteraction={() => setControlsVisible(true)}
                onRotationChange={setDragRotation}
              />
            </section>
          </div>
        ) : (
          <SpatialLyrics
            track={props.track}
            lyric={props.lyric}
            customLyric={props.customLyric}
            time={currentTime}
            duration={duration}
            playing={props.playing}
            immersive={props.immersive}
            onSeek={props.onSeek}
            onTogglePlay={props.onTogglePlay}
            onInteraction={() => setControlsVisible(true)}
            onRotationChange={setDragRotation}
          />
        )}
      </main>

      <footer className="immersive-dock" onMouseEnter={keepControlsVisible} onMouseLeave={releaseControlsHover}>
        <div className="immersive-progress">
          <input
            aria-label="播放进度"
            type="range"
            min="0"
            max={duration || 0}
            step="0.05"
            value={current}
            onChange={(event) => setDraggingTime(Number(event.target.value))}
            onPointerUp={(event) => {
              const value = Number((event.currentTarget as HTMLInputElement).value)
              setDraggingTime(null)
              props.onSeek(value)
            }}
            onKeyUp={(event) => {
              const value = Number((event.currentTarget as HTMLInputElement).value)
              setDraggingTime(null)
              props.onSeek(value)
            }}
            style={{ '--progress': `${percent}%` } as CSSProperties}
          />
        </div>

        <div className="dock-track">
          <div className="dock-cover" onClick={() => setView((v) => (v === 'disc' ? 'lyrics' : 'disc'))} role="button" tabIndex={0}>
            <CoverImage src={props.track?.img} alt={`${props.track?.name || '歌曲'}封面`} proxyImage={props.proxyImage} />
          </div>
          <div className="dock-meta">
            <strong>{props.track?.name || '未选择歌曲'}</strong>
            <span>{props.track?.singer || '选择歌曲开始播放'}</span>
          </div>
          <span className="dock-time">{fmt(current)} / {fmt(duration)}</span>
        </div>

        <div className="dock-controls">
           <button type="button" className="icon-btn" aria-label={`切换循环模式：${modeLabels[props.playMode]}`} title={modeLabels[props.playMode]} onClick={props.onCyclePlayMode}>
            <ModeIcon size={18} />
          </button>
           <button type="button" className="icon-btn" aria-label="上一首" title="上一首" onClick={props.onPrev}>
            <SkipBack size={19} />
          </button>
           <button type="button" className="play-button" aria-label={props.playing ? '暂停' : '播放'} onClick={props.onTogglePlay}>
            {props.playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}
          </button>
           <button type="button" className="icon-btn" aria-label="下一首" title="下一首" onClick={props.onNext}>
            <SkipForward size={19} />
          </button>
           <button type="button" className="icon-btn" aria-label="播放队列" title="播放队列" onClick={props.onOpenQueue}>
            <ListMusic size={18} />
          </button>
        </div>

        <div className="dock-actions">
           <button
             type="button"
            className={`icon-btn ${props.favorite ? 'is-favorite' : ''}`}
            aria-label={props.favorite ? '取消喜欢' : '喜欢'}
            title={props.favorite ? '取消喜欢' : '喜欢'}
            onClick={props.onToggleFavorite}
          >
            <Heart size={18} fill={props.favorite ? 'currentColor' : 'none'} />
          </button>
           <button type="button" className="icon-btn" aria-label="评论" title="歌曲评论" onClick={props.onOpenComments}>
            <MessageCircle size={18} />
          </button>
           <button type="button" className="icon-btn" aria-label={props.muted ? '取消静音' : '静音'} title={props.muted ? '取消静音' : '静音'} onClick={props.onToggleMute}>
            {props.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
           <button type="button" className="icon-btn" aria-label="更多设置" title="歌词与星空粒子设置" onClick={() => setDrawerOpen(true)}>
            <MoreHorizontal size={18} />
          </button>
        </div>
      </footer>

      <PlayerSettingsDrawer {...props} open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  )
}

const fmt = (value: number) => {
  if (!Number.isFinite(value) || value < 0) return '0:00'
  return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`
}
