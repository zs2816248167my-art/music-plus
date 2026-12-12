import { FolderOpen, HardDrive, Play, Trash2, Upload } from 'lucide-react'
import type { DownloadRecord, Track } from '../../../shared/ipcTypes'
import StateView from '../components/StateView'
import TrackRow from '../components/TrackRow'
import VirtualTrackList from '../components/VirtualTrackList'

export type LibraryTab = 'recent' | 'local' | 'downloads'
export interface LibraryPageProps {
  tab: LibraryTab
  recentTracks: Track[]
  localTracks: Track[]
  downloads: DownloadRecord[]
  playing?: Track | null
  isPlaying?: boolean
  onTabChange: (tab: LibraryTab) => void
  onClearRecent?: () => void
  onImportLocal?: () => void
  onRemoveLocal?: (track: Track) => void
  onPlay: (track: Track) => void
  onCancelDownload?: (record: DownloadRecord) => void
  onRemoveDownload?: (record: DownloadRecord, deleteFile?: boolean) => void
  onOpenDownload?: (record: DownloadRecord) => void
  onShowDownload?: (record: DownloadRecord) => void
  onSelectDownloadDir?: () => void
  proxyImage?: (url: string) => Promise<string>
  isFavorite?: (track: Track) => boolean
  onPrefetch?: (track: Track) => void
  onFavorite?: (track: Track) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
}
const isCurrent = (playing: Track | null | undefined, track: Track) => playing?.id === track.id && playing?.source === track.source
const downloadStatus: Record<DownloadRecord['status'], string> = { downloading: '下载中', completed: '已完成', failed: '下载失败', canceled: '已取消' }

export default function LibraryPage(props: LibraryPageProps) {
  const { tab, recentTracks, localTracks, downloads, playing, isPlaying = false, onTabChange, onClearRecent, onImportLocal, onRemoveLocal, onPlay, onCancelDownload, onRemoveDownload, onOpenDownload, onShowDownload, onSelectDownloadDir, proxyImage, isFavorite, onPrefetch, onFavorite, onDownload, onComments, onArtistClick, onMore } = props
  const renderTrack = (track: Track) => (
    <TrackRow
      key={`${track.source}:${track.id}`}
      track={track}
      active={isCurrent(playing, track)}
      playing={isPlaying && isCurrent(playing, track)}
      liked={isFavorite?.(track)}
      proxyImage={proxyImage}
      onPlay={() => onPlay(track)}
      onPrefetch={onPrefetch ? () => onPrefetch(track) : undefined}
      onFavorite={onFavorite ? () => onFavorite(track) : undefined}
      onDownload={onDownload ? () => onDownload(track) : undefined}
      onComments={onComments ? () => onComments(track) : undefined}
      onArtistClick={onArtistClick}
      onMore={onMore ? () => onMore(track) : undefined}
      onRemove={tab === 'local' && onRemoveLocal ? () => onRemoveLocal(track) : undefined}
    />
  )
  return (
    <div>
      <div className="section-head">
        <div><h1>本地与下载</h1><p>管理最近播放、本地音频和下载任务。</p></div>
        <div className="segmented">{(['recent', 'local', 'downloads'] as const).map((item) => <button type="button" className={tab === item ? 'active' : ''} key={item} onClick={() => onTabChange(item)}>{item === 'recent' ? '最近播放' : item === 'local' ? '本地音乐' : '下载管理'}</button>)}</div>
      </div>
      {tab === 'recent' && (recentTracks.length === 0 ? <StateView /> : <>
        {onClearRecent && <div className="toolbar" style={{ justifyContent: 'flex-end', marginBottom: 10 }}><button type="button" className="btn" onClick={onClearRecent}><Trash2 size={14} /> 清空记录</button></div>}
        <VirtualTrackList items={recentTracks} itemKey={(track) => `${track.source}:${track.id}`} renderItem={renderTrack} />
      </>)}
      {tab === 'local' && <>
        <div className="toolbar" style={{ justifyContent: 'flex-end', marginBottom: 10 }}><button type="button" className="btn primary" disabled={!onImportLocal} onClick={onImportLocal}><Upload size={14} /> 导入本地音频</button></div>
        {localTracks.length === 0 ? <StateView title="还没有本地音乐" description="导入音频文件后即可在此播放。" /> : <VirtualTrackList items={localTracks} itemKey={(track) => `${track.source}:${track.id}`} renderItem={renderTrack} />}
      </>}
      {tab === 'downloads' && <>
        <div className="toolbar" style={{ justifyContent: 'flex-end', marginBottom: 10 }}><button type="button" className="btn" disabled={!onSelectDownloadDir} onClick={onSelectDownloadDir}><FolderOpen size={14} /> 选择下载目录</button></div>
        {downloads.length === 0 ? <StateView title="没有下载任务" description="在歌曲操作菜单中选择下载后，任务会显示在这里。" /> : (
          <div className="track-list">
            {downloads.map((record) => {
              const progress = record.status === 'completed' ? 100 : Math.round(Math.min(1, Math.max(0, Number.isFinite(record.progress) ? record.progress : 0)) * 100)
              const completed = record.status === 'completed'
              return (
                <div className="track-row download-row" key={record.id} data-status={record.status}>
                  <div className="track-cover"><HardDrive size={16} /></div>
                  <div className="track-main">
                    <strong>{record.track.name}</strong>
                    <span>{record.track.singer} · {record.quality}</span>
                    <div className="download-progress" role="progressbar" aria-label={`${record.track.name} 下载进度`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><i style={{ width: `${progress}%` }} /></div>
                    {record.status === 'failed' && <p className="download-error">失败原因：{record.error || '未返回具体原因，请重新下载。'}</p>}
                  </div>
                  <div className="download-status">{downloadStatus[record.status]}<small>{progress}%</small></div>
                  <div className="track-actions">
                    <button type="button" className="icon-btn" disabled={!completed || !onOpenDownload} onClick={() => onOpenDownload?.(record)} title="播放" aria-label={`播放 ${record.track.name}`}><Play size={15} /></button>
                    <button type="button" className="icon-btn" disabled={!completed || !onShowDownload} onClick={() => onShowDownload?.(record)} title="打开所在文件夹" aria-label="打开所在文件夹"><FolderOpen size={15} /></button>
                    {record.status === 'downloading' ? <button type="button" className="icon-btn" disabled={!onCancelDownload} onClick={() => onCancelDownload?.(record)} title="取消下载" aria-label="取消下载"><Trash2 size={15} /></button> : <button type="button" className="icon-btn" disabled={!onRemoveDownload} onClick={() => onRemoveDownload?.(record, true)} title="删除下载" aria-label="删除下载"><Trash2 size={15} /></button>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </>}
    </div>
  )
}
