import { Download, ListFilter, Play, Search, Trash2, Upload } from 'lucide-react'
import type { Track } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'
import StateView from '../components/StateView'
import TrackRow from '../components/TrackRow'
import VirtualTrackList from '../components/VirtualTrackList'

export interface PlaylistPageProps {
  playlistId: string
  title: string
  cover?: string
  description?: string
  tracks: Track[]
  selectedIds?: string[]
  playing?: Track | null
  isPlaying?: boolean
  filter?: string
  sort?: 'default' | 'name' | 'artist'
  onFilterChange?: (value: string) => void
  onSortChange?: (value: 'default' | 'name' | 'artist') => void
  onPlayAll: () => void
  onPlay: (track: Track) => void
  onSelect?: (track: Track, selected: boolean) => void
  onBatchPlay?: () => void
  onBatchRemove?: () => void
  onBatchAdd?: () => void
  onRemove?: (track: Track) => void
  onFavorite?: (track: Track) => void
  isFavorite?: (track: Track) => boolean
  onPrefetch?: (track: Track) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onSongInfo?: (track: Track) => void
  onImport?: () => void
  onExport?: () => void
  onBackupImport?: () => void
  onBackupExport?: () => void
  onRename?: () => void
  onDelete?: () => void
  onUploadCover?: () => void
  onRestoreCover?: () => void
  proxyImage?: (url: string) => Promise<string>
}
const current = (playing: Track | null | undefined, track: Track) => playing?.id === track.id && playing?.source === track.source
export default function PlaylistPage({ title, cover, description, tracks, selectedIds = [], playing, isPlaying = false, filter = '', sort = 'default', onFilterChange, onSortChange, onPlayAll, onPlay, onSelect, onBatchPlay, onBatchRemove, onBatchAdd, onRemove, onFavorite, isFavorite, onPrefetch, onDownload, onComments, onArtistClick, onSongInfo, onImport, onExport, onBackupImport, onBackupExport, onRename, onDelete, onUploadCover, onRestoreCover, proxyImage }: PlaylistPageProps) {
  const visible = tracks.filter((track) => !filter || `${track.name} ${track.singer}`.toLowerCase().includes(filter.toLowerCase()))
  const sorted = [...visible].sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name, 'zh-CN') : sort === 'artist' ? a.singer.localeCompare(b.singer, 'zh-CN') : 0)
  const isSelected = (track: Track) => selectedIds.includes(track.id) || selectedIds.includes(`${track.source}:${track.id}`)
  const selectedCount = tracks.filter(isSelected).length
  const exportBackup = onBackupExport ?? onExport
  const coverImage = <CoverImage src={cover} alt={title} proxyImage={proxyImage} />

  return (
    <div>
      <div className="detail-hero">
        {onUploadCover ? (
          <button type="button" className="detail-hero-cover" onClick={onUploadCover} aria-label="更换歌单封面">{coverImage}</button>
        ) : <div className="detail-hero-cover">{coverImage}</div>}
        <div className="detail-meta">
          <span className="muted">本地歌单</span>
          <h1>{title}</h1>
          <p>{description ?? `${tracks.length} 首歌曲`}</p>
          <div className="detail-actions">
            <button type="button" className="btn primary" onClick={onPlayAll} disabled={tracks.length === 0}><Play size={14} /> 播放全部</button>
            <button type="button" className="btn" onClick={onUploadCover} disabled={!onUploadCover}><Upload size={14} /> 更换封面</button>
            <button type="button" className="btn" onClick={onRestoreCover} disabled={!onRestoreCover}><ListFilter size={14} /> 恢复首曲封面</button>
            {onRename && <button type="button" className="btn" onClick={onRename}>重命名</button>}
            {onDelete && <button type="button" className="btn" onClick={onDelete}><Trash2 size={14} /> 删除</button>}
          </div>
        </div>
      </div>
      <div className="toolbar" style={{ margin: '18px 0 10px' }}>
        <label className="input" style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 220px', minWidth: 0 }}>
          <Search size={14} />
          <input value={filter} aria-label="搜索歌单内歌曲" placeholder="搜索歌单内歌曲" style={{ width: '100%', minWidth: 0, border: 0, outline: 0, background: 'transparent', color: 'inherit' }} onChange={(event) => onFilterChange?.(event.target.value)} />
        </label>
        <select className="input" aria-label="歌单排序" value={sort} onChange={(event) => onSortChange?.(event.target.value as 'default' | 'name' | 'artist')}>
          <option value="default">默认排序</option><option value="name">歌名</option><option value="artist">歌手</option>
        </select>
        <button type="button" className="btn" onClick={onImport} disabled={!onImport}><Upload size={14} /> 导入外部歌单</button>
        <button type="button" className="btn" onClick={exportBackup} disabled={!exportBackup}><Download size={14} /> 导出备份</button>
        <button type="button" className="btn" onClick={onBackupImport} disabled={!onBackupImport}>导入备份</button>
      </div>
      {selectedCount > 0 && (
        <div className="toolbar" style={{ marginBottom: 10 }}>
          <span className="muted">已选 {selectedCount} 首</span>
          {onBatchPlay && <button type="button" className="btn" onClick={onBatchPlay}><Play size={14} /> 批量播放</button>}
          {onBatchAdd && <button type="button" className="btn" onClick={onBatchAdd}>加入歌单</button>}
          {onBatchRemove && <button type="button" className="btn" onClick={onBatchRemove}>批量移除</button>}
        </div>
      )}
      {sorted.length ? (
        <VirtualTrackList
          items={sorted}
          itemKey={(track) => `${track.source}:${track.id}`}
          renderItem={(track) => (
            <div className={onSelect ? 'playlist-track' : undefined} key={`${track.source}:${track.id}`}>
              {onSelect && (
                <label className="track-select" title={isSelected(track) ? '取消选择' : '选择歌曲'}>
                  <input type="checkbox" aria-label={`选择 ${track.name}`} checked={isSelected(track)} onChange={(event) => onSelect(track, event.target.checked)} />
                </label>
              )}
              <TrackRow
                track={track}
                active={current(playing, track)}
                playing={isPlaying && current(playing, track)}
                selected={isSelected(track)}
                liked={isFavorite?.(track)}
                onPlay={() => onPlay(track)}
                onPrefetch={onPrefetch ? () => onPrefetch(track) : undefined}
                onFavorite={onFavorite ? () => onFavorite(track) : undefined}
                onRemove={onRemove ? () => onRemove(track) : undefined}
                onDownload={onDownload ? () => onDownload(track) : undefined}
                onComments={onComments ? () => onComments(track) : undefined}
                onArtistClick={onArtistClick}
                onMore={onSongInfo ? () => onSongInfo(track) : undefined}
                proxyImage={proxyImage}
              />
            </div>
          )}
        />
      ) : <StateView title={tracks.length ? '没有匹配的歌曲' : '歌单里还没有歌曲'} />}
    </div>
  )
}
