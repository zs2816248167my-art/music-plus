import { ExternalLink, X } from 'lucide-react'
import type { OfficialSongInfo, Track } from '../../../shared/ipcTypes'

export interface SongInfoModalProps {
  open: boolean
  track: Track | null
  info?: OfficialSongInfo | null
  loading?: boolean
  onClose: () => void
  onOpenExternal?: (url: string) => void
}

function readText(value: unknown): string | undefined {
  const text = typeof value === 'string' ? value.trim() : ''
  return text && text !== '[object Object]' ? text : undefined
}

function formatQualities(values: unknown, readEntry: (entry: unknown) => unknown = (entry) => entry): string | undefined {
  if (!Array.isArray(values)) return undefined
  return values.map((entry: unknown) => readText(readEntry(entry))).filter(Boolean).join(' / ') || undefined
}

function readTrackQuality(entry: unknown): unknown {
  return entry !== null && typeof entry === 'object' && 'type' in entry ? entry.type : undefined
}

function readWebUrl(value: unknown): string | undefined {
  const url = readText(value)
  if (!url || !/^https?:\/\/[^/\\\s]/i.test(url)) return undefined
  try {
    return new URL(url).href
  } catch {
    return undefined
  }
}

export default function SongInfoModal({ open, track, info, loading = false, onClose, onOpenExternal }: SongInfoModalProps) {
  if (!open) return null

  const name = readText(info?.name) ?? readText(track?.name) ?? '未知歌曲'
  const singer = readText(info?.singer) ?? readText(track?.singer) ?? '未知歌手'
  const albumName = readText(info?.albumName) ?? readText(track?.albumName) ?? readText(track?.meta?.albumName) ?? '未知专辑'
  const source = readText(info?.source) ?? readText(track?.source) ?? '未知'
  const interval = readText(info?.interval) ?? readText(track?.interval) ?? '未知'
  const qualities = formatQualities(info?.qualities) ??
    formatQualities(track?.types, readTrackQuality) ??
    formatQualities(track?.meta?.qualitys, readTrackQuality) ?? '未声明'
  const webUrl = readWebUrl(info?.webUrl)

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal">
        <div className="modal-head">
          <h2>歌曲资料</h2>
          <button className="icon-btn" aria-label="关闭" onClick={onClose}><X size={16} /></button>
        </div>
        {loading ? (
          <div className="empty-state">加载资料中…</div>
        ) : info || track ? (
          <div className="setting-row">
            <strong>{name}</strong>
            <p className="muted">{singer} · {albumName}</p>
            <p className="muted">来源：{source}　时长：{interval}</p>
            <p className="muted">可用音质：{qualities}</p>
            {webUrl && onOpenExternal && (
              <button className="btn" onClick={() => onOpenExternal(webUrl)}><ExternalLink size={14} /> 原页链接</button>
            )}
          </div>
        ) : (
          <div className="empty-state">暂无歌曲资料</div>
        )}
      </section>
    </div>
  )
}
