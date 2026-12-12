import { ListMusic, Play, Trash2, X } from 'lucide-react'
import type { Track } from '../../../shared/ipcTypes'
import TrackRow from './TrackRow'

export interface QueueDrawerProps { open: boolean; tracks: Track[]; currentTrack?: Track | null; playing?: boolean; onClose: () => void; onPlay: (track: Track) => void; onClear?: () => void; onRemove?: (track: Track) => void; onPrefetch?: (track: Track) => void; proxyImage?: (url: string) => Promise<string> }
export default function QueueDrawer({ open, tracks, currentTrack, playing = false, onClose, onPlay, onClear, onRemove, onPrefetch, proxyImage }: QueueDrawerProps) {
  if (!open) return null
  return <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><aside className="drawer"><div className="drawer-head"><h2><ListMusic size={18} /> 播放队列 <span className="muted">{tracks.length}</span></h2><div className="toolbar">{onClear && <button className="icon-btn" aria-label="清空队列" onClick={onClear}><Trash2 size={16} /></button>}<button className="icon-btn" aria-label="关闭" onClick={onClose}><X size={16} /></button></div></div>{tracks.length ? <div className="track-list">{tracks.map((track, index) => <TrackRow key={`${track.source}:${track.id}:${index}`} track={track} active={currentTrack?.id === track.id && currentTrack.source === track.source} playing={playing && currentTrack?.id === track.id && currentTrack.source === track.source} onPlay={() => onPlay(track)} onPrefetch={onPrefetch ? () => onPrefetch(track) : undefined} onRemove={onRemove ? () => onRemove(track) : undefined} proxyImage={proxyImage} />)}</div> : <div className="empty-state"><Play size={26} /><span>队列为空</span></div>}</aside></div>
}
