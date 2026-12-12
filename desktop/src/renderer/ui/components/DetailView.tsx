import { ArrowLeft, Heart, Play, Search, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { PlaylistDetailResult, SearchResult, Track } from '../../../shared/ipcTypes'
import CoverImage from './CoverImage'
import TrackRow from './TrackRow'
import VirtualTrackList from './VirtualTrackList'

interface DetailViewProps {
  title: string
  cover?: string
  description?: string
  author?: string
  playCount?: string
  tracks: Track[]
  playing: Track | null
  isPlaying: boolean
  onBack: () => void
  onPlayAll: () => void
  onPlay: (track: Track) => void
  onPrefetch?: (track: Track) => void
  onFavorite?: (track: Track) => void
  isFavorite?: (track: Track) => boolean
  onAdd?: (listId: string, track: Track) => void
  lists?: Array<{ id: string; name: string }>
  onProxyImage?: (url: string) => Promise<string>
  source?: string
  liked?: boolean
  onFavoritePlaylist?: () => void
  onFilterChange?: (value: string) => void
  onSortChange?: (value: 'default' | 'name' | 'artist') => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
}

export default function DetailView({
  title,
  cover,
  description,
  author,
  playCount,
  tracks,
  playing,
  isPlaying,
  onBack,
  onPlayAll,
  onPlay,
  onPrefetch,
  onFavorite,
  isFavorite,
  onAdd,
  lists,
  onProxyImage,
  source,
  liked = false,
  onFavoritePlaylist,
  onFilterChange,
  onSortChange,
  onDownload,
  onComments,
  onArtistClick,
  onMore,
}: DetailViewProps) {
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState<'default' | 'name' | 'artist'>('default')
  const visibleTracks = useMemo(() => {
    const next = tracks.filter((track) => !filter || `${track.name} ${track.singer} ${track.albumName ?? ''}`.toLowerCase().includes(filter.toLowerCase()))
    if (sort === 'name') return [...next].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    if (sort === 'artist') return [...next].sort((a, b) => a.singer.localeCompare(b.singer, 'zh-CN'))
    return next
  }, [filter, sort, tracks])
  return (
    <div className="detail-view">
      <button type="button" className="subtle back-button" onClick={onBack}>
        <ArrowLeft size={15} /> 返回
      </button>
      <div className="detail-head detail-hero">
        <div className="detail-cover">
          <CoverImage src={cover} alt={`${title}封面`} proxyImage={onProxyImage} />
        </div>
        <div className="detail-copy detail-meta">
          <span className="eyebrow">DETAIL</span>
          <h2>{title}</h2>
          <p>
            {author ? `作者：${author}` : ''}
            {playCount ? `${author ? ' · ' : ''}播放 ${playCount}` : ''}
            {!author && !playCount ? `共 ${tracks.length} 首歌曲` : ''}
          </p>
          <p className="detail-description">{description || '暂无简介'}</p>
          <div className="detail-actions"><button className="btn primary" onClick={onPlayAll} disabled={tracks.length === 0}><Play size={15} /> 播放全部 ({tracks.length})</button>{onFavoritePlaylist && <button className={`btn ${liked ? 'active' : ''}`} data-selected={liked} onClick={onFavoritePlaylist}><Heart size={15} fill={liked ? 'currentColor' : 'none'} />{liked ? '已收藏' : '收藏歌单'}</button>}</div>
        </div>
      </div>
      <div className="toolbar" style={{ margin: '18px 0 10px' }}><label className="input" style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 220 }}><Search size={15} /><input value={filter} placeholder="筛选歌名、歌手或专辑" style={{ width: '100%', border: 0, outline: 0, color: 'inherit', background: 'transparent' }} onChange={(event) => { setFilter(event.target.value); onFilterChange?.(event.target.value) }} /></label><label className="pill-btn"><SlidersHorizontal size={14} /><select value={sort} style={{ border: 0, color: 'inherit', background: 'transparent', outline: 0 }} onChange={(event) => { const value = event.target.value as 'default' | 'name' | 'artist'; setSort(value); onSortChange?.(value) }}><option value="default">默认排序</option><option value="name">按歌名</option><option value="artist">按歌手</option></select></label>{source && <span className="muted">{source}</span>}</div>
      <div className="detail-list">
        {visibleTracks.length ? (
          <VirtualTrackList
            className="detail-list"
            items={visibleTracks}
            itemKey={(track, index) => `${track.source}-${track.id}-${index}`}
            renderItem={(track) => (
            <TrackRow
              track={track}
              active={playing?.id === track.id && playing?.source === track.source}
              playing={playing?.id === track.id && playing?.source === track.source && isPlaying}
              liked={isFavorite?.(track)}
              onPlay={() => onPlay(track)}
              onPrefetch={onPrefetch ? () => onPrefetch(track) : undefined}
              onFavorite={onFavorite ? () => onFavorite(track) : undefined}
              onAdd={onAdd ? (listId) => onAdd(listId, track) : undefined}
              lists={lists}
              proxyImage={onProxyImage}
              onDownload={onDownload ? () => onDownload(track) : undefined}
              onComments={onComments ? () => onComments(track) : undefined}
              onArtistClick={onArtistClick}
              onMore={onMore ? () => onMore(track) : undefined}
            />
            )}
          />
        ) : (
          <div className="empty">暂无曲目</div>
        )}
      </div>
    </div>
  )
}

export type DetailData =
  | Pick<PlaylistDetailResult, 'list' | 'info'>
  | (Pick<SearchResult, 'list'> & {
      info: { name: string; cover?: string; desc?: string; author?: string; playCount?: string }
    })
