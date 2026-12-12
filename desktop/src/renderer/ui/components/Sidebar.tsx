import { useState } from 'react'
import { AudioLines, BarChart3, ChevronDown, ChevronRight, Cloud, Disc3, FolderDown, Heart, Home, ListMusic, Plus, Radio, Settings, Upload, Clock3 } from 'lucide-react'
import type { Track } from '../../../shared/ipcTypes'
import CoverImage from './CoverImage'

export type SidebarPage = 'recommend' | 'discover' | 'charts' | 'report' | 'love' | 'recent' | 'library' | 'apis' | 'account' | 'settings'
export interface SidebarPlaylist { id: string; name: string; cover?: string; count?: number }
export interface SidebarProps {
  page: SidebarPage
  onNavigate: (page: SidebarPage) => void
  playlists?: SidebarPlaylist[]
  selectedPlaylistId?: string
  onSelectPlaylist?: (id: string) => void
  onCreatePlaylist?: () => void
  onImportPlaylist?: () => void
  proxyImage?: (url: string) => Promise<string>
  currentTrack?: Track | null
}

const groups: Array<{ label: string; items: Array<{ id: SidebarPage; label: string; icon: typeof Home }> }> = [
  {
    label: '发现',
    items: [
      { id: 'recommend', label: '为我推荐', icon: Home },
      { id: 'discover', label: '发现歌单', icon: ListMusic },
      { id: 'charts', label: '排行榜', icon: Radio },
      { id: 'report', label: '听歌报告', icon: BarChart3 },
    ],
  },
  {
    label: '我的',
    items: [
      { id: 'love', label: '我喜欢的音乐', icon: Heart },
      { id: 'recent', label: '最近播放', icon: Clock3 },
      { id: 'library', label: '本地与下载', icon: FolderDown },
    ],
  },
]

export default function Sidebar({
  page,
  onNavigate,
  playlists = [],
  selectedPlaylistId,
  onSelectPlaylist,
  onCreatePlaylist,
  onImportPlaylist,
  proxyImage,
}: SidebarProps) {
  const [expanded, setExpanded] = useState(true)

  return (
    <aside className="app-sidebar">
      <div className="brand-lockup">
        <div className="brand-mark">
          <Disc3 size={17} />
        </div>
        <div className="brand-name">
          MUSIC++
          <small>sound, your way</small>
        </div>
      </div>

      {groups.map((group) => (
        <div className="nav-group" key={group.label}>
          <p className="nav-label">{group.label}</p>
          {group.items.map((item) => {
            const Icon = item.icon
            const active = page === item.id && !selectedPlaylistId
            return (
              <button
                className={`nav-item ${active ? 'active' : ''}`}
                data-selected={active}
                key={item.id}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      ))}

      <div className="nav-group">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 4,
            padding: '0 4px 6px 10px',
          }}
        >
          <button
            className="nav-label"
            style={{ margin: 0, padding: 0, border: 0, background: 'transparent', whiteSpace: 'nowrap' }}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            <span>创建的歌单{playlists.length ? ` (${playlists.length})` : ''}</span>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
            <button className="icon-btn" style={{ width: 26, height: 26 }} aria-label="新建歌单" title="新建歌单" onClick={onCreatePlaylist}>
              <Plus size={14} />
            </button>
            <button className="icon-btn" style={{ width: 26, height: 26 }} aria-label="导入歌单" title="通过链接/ID 导入歌单" onClick={onImportPlaylist}>
              <Upload size={13} />
            </button>
          </div>
        </div>
        {expanded &&
          playlists.map((playlist) => {
            const active = selectedPlaylistId === playlist.id
            return (
              <button
                className={`nav-item ${active ? 'active' : ''}`}
                data-selected={active}
                key={playlist.id}
                onClick={() => onSelectPlaylist?.(playlist.id)}
              >
                <span className="sidebar-thumb">
                  {playlist.cover ? <CoverImage src={playlist.cover} alt="" proxyImage={proxyImage} /> : <ListMusic size={13} />}
                </span>
                <span>{playlist.name}</span>
                {playlist.count !== undefined && <small className="nav-count">{playlist.count}</small>}
              </button>
            )
          })}
      </div>

      <div className="sidebar-bottom">
        <button className={`nav-item ${page === 'apis' ? 'active' : ''}`} data-selected={page === 'apis'} onClick={() => onNavigate('apis')}>
          <AudioLines size={16} />
          <span>自定义音源</span>
        </button>
        <button className={`nav-item ${page === 'account' ? 'active' : ''}`} data-selected={page === 'account'} onClick={() => onNavigate('account')}>
          <Cloud size={16} />
          <span>账号与同步</span>
        </button>
        <button className={`nav-item ${page === 'settings' ? 'active' : ''}`} data-selected={page === 'settings'} onClick={() => onNavigate('settings')}>
          <Settings size={16} />
          <span>设置</span>
        </button>
      </div>
    </aside>
  )
}
