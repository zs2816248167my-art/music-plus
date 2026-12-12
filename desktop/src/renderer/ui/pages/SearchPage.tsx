import { ChevronLeft, ChevronRight, Search, RefreshCw } from 'lucide-react'
import type { OnlineMusicSource, PlaylistCard, Track } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'
import StateView from '../components/StateView'
import TrackRow from '../components/TrackRow'
import VirtualTrackList from '../components/VirtualTrackList'
import { TrackListSkeleton } from '../components/Skeleton'
import { sources } from '../utils'

export interface SearchPageProps {
  keyword: string
  source: OnlineMusicSource
  tab: 'songs' | 'playlists'
  tracks: Track[]
  playlists: PlaylistCard[]
  total: number
  page: number
  limit: number
  loading?: boolean
  error?: string
  playing?: Track | null
  isPlaying?: boolean
  onKeywordChange: (keyword: string) => void
  onSearch: () => void
  onSourceChange: (source: OnlineMusicSource) => void
  onTabChange: (tab: 'songs' | 'playlists') => void
  onPageChange: (page: number) => void
  onPlay: (track: Track) => void
  onOpenPlaylist: (playlist: PlaylistCard) => void
  proxyImage?: (url: string) => Promise<string>
  isFavorite?: (track: Track) => boolean
  onPrefetch?: (track: Track) => void
  onFavorite?: (track: Track) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
}

export default function SearchPage({ keyword, source, tab, tracks, playlists, total, page, limit, loading = false, error, playing, isPlaying = false, onKeywordChange, onSearch, onSourceChange, onTabChange, onPageChange, onPlay, onOpenPlaylist, proxyImage, isFavorite, onPrefetch, onFavorite, onDownload, onComments, onArtistClick, onMore }: SearchPageProps) {
  const pages = Math.max(1, Math.ceil(total / Math.max(1, limit)))
  return (
    <div>
      <div className="section-head">
        <div><h1>搜索</h1><p>{keyword ? `“${keyword}” 的搜索结果` : '搜索歌曲、歌手或歌单'}</p></div>
        <button type="button" className="btn" onClick={onSearch}><RefreshCw size={14} /> 刷新</button>
      </div>
      <div className="toolbar">
        <label className="input" style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 220px', minWidth: 0 }}>
          <Search size={15} />
          <input value={keyword} aria-label="搜索关键词" placeholder="输入关键词" style={{ width: '100%', minWidth: 0, border: 0, outline: 0, background: 'transparent', color: 'inherit' }} onChange={(event) => onKeywordChange(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') onSearch() }} />
        </label>
        <div className="segmented">{sources.map((item) => <button type="button" className={item.id === source ? 'active' : ''} key={item.id} onClick={() => onSourceChange(item.id)}>{item.name}</button>)}</div>
      </div>
      <div className="segmented" style={{ margin: '16px 0' }}>
        <button type="button" className={tab === 'songs' ? 'active' : ''} onClick={() => onTabChange('songs')}>单曲</button>
        <button type="button" className={tab === 'playlists' ? 'active' : ''} onClick={() => onTabChange('playlists')}>歌单</button>
      </div>
      {error ? <StateView kind="error" description={error} onRetry={onSearch} /> : loading ? <TrackListSkeleton /> : tab === 'songs' ? tracks.length ? (
        <VirtualTrackList
          items={tracks}
          itemKey={(track) => `${track.source}:${track.id}`}
          renderItem={(track) => (
            <TrackRow
              key={`${track.source}:${track.id}`}
              track={track}
              active={playing?.id === track.id && playing?.source === track.source}
              playing={isPlaying && playing?.id === track.id && playing?.source === track.source}
              liked={isFavorite?.(track)}
              proxyImage={proxyImage}
              onPlay={() => onPlay(track)}
              onPrefetch={onPrefetch ? () => onPrefetch(track) : undefined}
              onFavorite={onFavorite ? () => onFavorite(track) : undefined}
              onDownload={onDownload ? () => onDownload(track) : undefined}
              onComments={onComments ? () => onComments(track) : undefined}
              onArtistClick={onArtistClick}
              onMore={onMore ? () => onMore(track) : undefined}
            />
          )}
        />
      ) : <StateView kind="search" onSwitchSource={() => onSourceChange(source === 'wy' ? 'tx' : 'wy')} /> : playlists.length ? (
        <div className="card-grid">
          {playlists.map((playlist) => <button type="button" className="playlist-card" key={`${playlist.source}:${playlist.id}`} onClick={() => onOpenPlaylist(playlist)}><div className="cover-wrap"><CoverImage src={playlist.cover} alt={playlist.name} proxyImage={proxyImage} /></div><h3>{playlist.name}</h3><p>{playlist.author ?? playlist.playCount ?? ''}</p></button>)}
        </div>
      ) : <StateView kind="search" onSwitchSource={() => onSourceChange(source === 'wy' ? 'tx' : 'wy')} />}
      {pages > 1 && <div className="toolbar" style={{ justifyContent: 'center', marginTop: 22 }}>
        <button type="button" className="icon-btn" aria-label="上一页" disabled={page <= 1} onClick={() => onPageChange(page - 1)}><ChevronLeft size={16} /></button>
        <span className="muted">{page} / {pages}</span>
        <button type="button" className="icon-btn" aria-label="下一页" disabled={page >= pages} onClick={() => onPageChange(page + 1)}><ChevronRight size={16} /></button>
      </div>}
    </div>
  )
}
