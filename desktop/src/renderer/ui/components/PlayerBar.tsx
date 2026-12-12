import { useEffect, useState } from 'react'
import { Clock3, FolderPlus, Heart, ListMusic, Maximize2, MessageCircle, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Square, Volume2, VolumeX } from 'lucide-react'
import type { AudioQuality, PlayMode, Track } from '../../../shared/ipcTypes'
import { fmt } from '../utils'
import CoverImage from './CoverImage'
import { usePlaybackClock } from '../playbackClock'

export interface PlayerBarProps {
  track: Track | null
  playing: boolean
  volume: number
  muted: boolean
  playMode: PlayMode
  quality?: AudioQuality
  queueCount?: number
  liked?: boolean
  lyricActive?: boolean
  playbackRate?: number
  sleepRemaining?: number
  sleepAfterCurrent?: boolean
  proxyImage?: (url: string) => Promise<string>
  onToggle?: () => void
  onNext?: () => void
  onPrevious?: () => void
  onSeek?: (time: number) => void
  onVolumeChange?: (volume: number) => void
  onMuteToggle?: () => void
  onModeChange?: (mode: PlayMode) => void
  onQualityClick?: () => void
  onQueueClick?: () => void
  onLyricsClick?: () => void
  onLike?: () => void
  onComments?: () => void
  onAddToPlaylist?: () => void
  onTrackClick?: () => void
  onArtistClick?: () => void
  onSleepClick?: () => void
}

const modeIcon: Record<PlayMode, typeof Repeat> = {
  list: Repeat,
  shuffle: Shuffle,
  order: SkipForward,
  single: Repeat1,
  stop: Square,
}

const modeLabel: Record<PlayMode, string> = {
  list: '列表循环',
  shuffle: '随机播放',
  order: '顺序播放',
  single: '单曲循环',
  stop: '播完停止',
}

const modes: PlayMode[] = ['list', 'shuffle', 'order', 'single', 'stop']

export default function PlayerBar({
  track,
  playing,
  volume,
  muted,
  playMode,
  quality = '320k',
  queueCount = 0,
  liked = false,
  lyricActive = false,
  playbackRate = 1,
  sleepRemaining,
  sleepAfterCurrent = false,
  proxyImage,
  onToggle,
  onNext,
  onPrevious,
  onSeek,
  onVolumeChange,
  onMuteToggle,
  onModeChange,
  onQualityClick,
  onQueueClick,
  onLyricsClick,
  onLike,
  onComments,
  onAddToPlaylist,
  onTrackClick,
  onArtistClick,
  onSleepClick,
}: PlayerBarProps) {
  const { currentTime, duration, buffered } = usePlaybackClock()
  const [draggingTime, setDraggingTime] = useState<number | null>(null)
  const [hoverProgress, setHoverProgress] = useState(false)

  useEffect(() => {
    setDraggingTime(null)
  }, [track?.id])

  const shownTime = draggingTime ?? currentTime
  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (shownTime / duration) * 100)) : 0
  const bufferedPct = duration > 0 ? Math.min(100, Math.max(0, (buffered / duration) * 100)) : 0
  const ModeIcon = modeIcon[playMode] ?? Repeat

  const cycleMode = () => {
    const next = modes[(modes.indexOf(playMode) + 1) % modes.length]
    onModeChange?.(next)
  }

  return (
    <footer className="app-player">
      <div
        className={`player-progress ${hoverProgress || draggingTime !== null ? 'is-hover' : ''}`}
        onMouseEnter={() => setHoverProgress(true)}
        onMouseLeave={() => setHoverProgress(false)}
      >
        <div className="player-progress-buffered" style={{ width: `${bufferedPct}%` }} />
        <div className="player-progress-fill" style={{ width: `${progressPct}%` }} />
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(shownTime, duration || 1)}
          onChange={(event) => setDraggingTime(Number(event.target.value))}
          onPointerUp={(event) => {
            const value = Number((event.currentTarget as HTMLInputElement).value)
            setDraggingTime(null)
            onSeek?.(value)
          }}
          onKeyUp={(event) => {
            const value = Number((event.currentTarget as HTMLInputElement).value)
            setDraggingTime(null)
            onSeek?.(value)
          }}
          aria-label="播放进度"
        />
      </div>

      <div className="player-now">
        <button className="player-cover" onClick={onLyricsClick} title="展开沉浸式星空歌词 (L)" aria-label="展开沉浸式星空歌词">
          <CoverImage src={track?.img} alt="当前播放封面" proxyImage={proxyImage} />
          <span className="player-cover-mask">
            <Maximize2 size={16} />
          </span>
        </button>

        <div className="player-title">
          {track ? (
            <>
              <button style={{ padding: 0, maxWidth: '100%', background: 'transparent', textAlign: 'left' }} onClick={onTrackClick}>
                <strong>{track.name}</strong>
              </button>
              <button style={{ display: 'block', padding: 0, maxWidth: '100%', color: 'var(--text-secondary)', background: 'transparent', textAlign: 'left' }} onClick={onArtistClick}>
                <span>{track.singer || '未知歌手'}</span>
              </button>
            </>
          ) : (
            <>
              <strong>MUSIC++</strong>
              <span>选择一首歌曲开始聆听</span>
            </>
          )}
        </div>

        {track && (
          <div className="toolbar" style={{ gap: 2, flexWrap: 'nowrap' }}>
            <button
              className={`icon-btn ${liked ? 'active' : ''}`}
              data-selected={liked}
              aria-label={liked ? '取消喜欢' : '喜欢'}
              title={liked ? '取消喜欢' : '喜欢'}
              onClick={onLike}
            >
              <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
            </button>
            <button className="icon-btn" aria-label="歌曲评论" title="歌曲评论" onClick={onComments}>
              <MessageCircle size={16} />
            </button>
            <button className="icon-btn" aria-label="收藏到歌单" title="收藏到歌单" onClick={onAddToPlaylist}>
              <FolderPlus size={16} />
            </button>
          </div>
        )}
      </div>

      <div className="player-controls">
        <button className="icon-btn" title={`播放模式：${modeLabel[playMode]}（点击切换）`} aria-label={modeLabel[playMode]} onClick={cycleMode}>
          <ModeIcon size={16} />
        </button>
        <button className="icon-btn" aria-label="上一首" title="上一首 (Ctrl+←)" onClick={onPrevious}>
          <SkipBack size={18} />
        </button>
        <button className="icon-btn play-main" aria-label={playing ? '暂停' : '播放'} title={playing ? '暂停 (Space)' : '播放 (Space)'} onClick={onToggle}>
          {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
        </button>
        <button className="icon-btn" aria-label="下一首" title="下一首 (Ctrl+→)" onClick={onNext}>
          <SkipForward size={18} />
        </button>
        <button
          className={`lyric-badge-btn ${lyricActive ? 'active' : ''}`}
          data-selected={lyricActive}
          aria-label="沉浸式星空歌词"
          title="沉浸式星空歌词 (L)"
          onClick={onLyricsClick}
        >
          词
        </button>
        <span className="player-time">
          {fmt(shownTime)} / {fmt(duration)}
        </span>
      </div>

      <div className="player-side">
        <button className="pill-btn" onClick={onQualityClick} title="切换播放音质">
          {quality === 'flac24bit' ? 'Hi-Res' : quality.toUpperCase()}
        </button>
        <button className="pill-btn" onClick={onSleepClick} title="倍速与睡眠定时">
          <Clock3 size={13} />
          <span>
            {sleepAfterCurrent
              ? '播完停'
              : sleepRemaining
                ? `${Math.ceil(sleepRemaining / 60)}分`
                : `${playbackRate.toFixed(playbackRate === 1 ? 1 : 2)}x`}
          </span>
        </button>
        <button className="icon-btn" aria-label={muted ? '取消静音' : '静音'} title={muted ? '取消静音 (M)' : '静音 (M)'} onClick={onMuteToggle}>
          {muted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <input
          className="volume-slider"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={muted ? 0 : volume}
          onChange={(event) => onVolumeChange?.(Number(event.target.value))}
          aria-label="音量"
        />
        <button className="pill-btn" onClick={onQueueClick} title="当前播放队列">
          <ListMusic size={14} />
          <span>{queueCount}</span>
        </button>
      </div>
    </footer>
  )
}
