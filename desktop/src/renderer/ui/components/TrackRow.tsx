import { memo, useEffect, useRef } from 'react'
import { Download, Heart, MessageCircle, MoreHorizontal, Pause, Play, ThumbsDown, Trash2 } from 'lucide-react'
import type { Track } from '../../../shared/ipcTypes'
import { fmt, sourceName } from '../utils'
import CoverImage from './CoverImage'

interface TrackRowProps {
  track: Track
  active?: boolean
  playing?: boolean
  onPlay: () => void
  onPrefetch?: () => void
  onFavorite?: () => void
  onRemove?: () => void
  onAdd?: (listId: string) => void
  lists?: Array<{ id: string; name: string }>
  proxyImage?: (url: string) => Promise<string>
  selected?: boolean
  liked?: boolean
  onDoubleClick?: () => void
  onArtistClick?: (artist: string) => void
  onDownload?: () => void
  onComments?: () => void
  onMore?: () => void
  disabled?: boolean
  reason?: string
  onDislike?: () => void
}

function TrackRow({
  track,
  active,
  playing,
  onPlay,
  onPrefetch,
  onFavorite,
  onRemove,
  onAdd,
  lists,
  proxyImage,
  selected,
  liked,
  onDoubleClick,
  onArtistClick,
  onDownload,
  onComments,
  onMore,
  disabled,
  reason,
  onDislike,
}: TrackRowProps) {
  const hoverTimerRef = useRef<number | undefined>()
  useEffect(() => () => {
    if (hoverTimerRef.current !== undefined) window.clearTimeout(hoverTimerRef.current)
  }, [])
  const schedulePrefetch = (): void => {
    if (!onPrefetch || hoverTimerRef.current !== undefined) return
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = undefined
      onPrefetch()
    }, 140)
  }
  const cancelPrefetch = (): void => {
    if (hoverTimerRef.current !== undefined) window.clearTimeout(hoverTimerRef.current)
    hoverTimerRef.current = undefined
  }
  return (
    <div className={`track track-row ${active ? 'active' : ''}`} data-selected={selected || active ? 'true' : 'false'} onMouseEnter={schedulePrefetch} onMouseLeave={cancelPrefetch} onDoubleClick={onDoubleClick}>
      <button className="track-play icon-btn" disabled={disabled} onPointerDown={() => onPrefetch?.()} onClick={onPlay} aria-label={playing ? '暂停' : '播放'}>
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>
      <div className="cover tiny track-cover">
        <CoverImage src={track.img} alt={`${track.name} 封面`} proxyImage={proxyImage} />
      </div>
      <div className="track-name track-main">
        <b>{track.name}{reason && <span className="track-reason-pill" title={reason}>{reason}</span>}</b>
        <span>
          <button className="artist-link" onClick={() => onArtistClick?.(track.singer)}>{track.singer || '未知歌手'}</button>
          {track.albumName ? ` · ${track.albumName}` : ''}
        </span>
      </div>
      <span className="source-tag track-source">{sourceName(track.source)}</span>
      <span className="duration track-duration">{track.interval || fmt(0)}</span>
      <div className="track-actions">
      {onDislike && <button className="icon-btn" title="不感兴趣，减少类似推荐" aria-label="不感兴趣，减少类似推荐" onClick={onDislike}><ThumbsDown size={15} /></button>}
      {onFavorite && <button className={`icon-btn ${liked ? 'active' : ''}`} data-selected={liked} title={liked ? '取消喜欢' : '喜欢'} aria-label={liked ? '取消喜欢' : '喜欢'} onClick={onFavorite}><Heart size={16} fill={liked ? 'currentColor' : 'none'} /></button>}
      {onDownload && <button className="icon-btn" title="下载" aria-label="下载" onClick={onDownload}><Download size={15} /></button>}
      {onComments && <button className="icon-btn" title="评论" aria-label="评论" onClick={onComments}><MessageCircle size={15} /></button>}
      {onAdd && lists && lists.length > 0 && (
        <select
          className="add-select"
          value=""
          aria-label="加入歌单"
          onChange={(event) => {
            if (event.target.value) onAdd(event.target.value)
          }}
        >
          <option value="">＋歌单</option>
          {lists.map((list) => (
            <option value={list.id} key={list.id}>
              {list.name}
            </option>
          ))}
        </select>
      )}
      {onRemove && (
        <button className="icon-btn" title="移除" onClick={onRemove}>
          <Trash2 size={15} />
        </button>
      )}
      {onMore && <button className="icon-btn" title="更多" aria-label="更多" onClick={onMore}><MoreHorizontal size={16} /></button>}
      </div>
    </div>
  )
}

export default memo(TrackRow)
