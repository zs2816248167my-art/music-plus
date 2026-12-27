import { an_zhuang_quan_ju_lian_yi } from '../motion/dian_ji_fan_kui'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AudioLines, BarChart3, ChevronDown, ChevronRight, Cloud, FolderDown, Heart, Home, ListMusic, Plus, Radio, Settings, Upload, Clock3 } from 'lucide-react'
import type { Track } from '../../../shared/ipcTypes'
import CoverImage from './CoverImage'

export type SidebarPage = 'recommend' | 'discover' | 'charts' | 'report' | 'love' | 'recent' | 'library' | 'apis' | 'account' | 'settings'
export interface SidebarPlaylist { id: string; name: string; cover?: string; count?: number }
export interface SidebarProps {
  playing?: boolean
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

const dao_hang_fen_zu: Array<{ label: string; items: Array<{ id: SidebarPage; label: string; icon: typeof Home }> }> = [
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
  playing: bo_fang_zhong,
  page: dang_qian_ye_mian,
  onNavigate: chu_fa_tiao_zhuan,
  playlists: ge_dan_lie_biao = [],
  selectedPlaylistId: xuan_zhong_ge_dan_biao_shi,
  onSelectPlaylist: xuan_ze_ge_dan,
  onCreatePlaylist: chuang_jian_ge_dan,
  onImportPlaylist: dao_ru_ge_dan,
  proxyImage: dai_li_feng_mian,
}: SidebarProps) {
  const [yi_zhan_kai, she_zhi_yi_zhan_kai] = useState(true)

  const dao_hang = useRef<HTMLDivElement>(null)
  const zhi_shi_qi = useRef<HTMLDivElement>(null)
  useEffect(() => an_zhuang_quan_ju_lian_yi(), [])
  useLayoutEffect(() => {
    const rong_qi = dao_hang.current
    const jiao_nang = zhi_shi_qi.current
    if (!rong_qi || !jiao_nang) return
    const ji_huo_xiang = rong_qi.querySelector<HTMLElement>('.nav-item.active')
    jiao_nang.hidden = !ji_huo_xiang
    if (!ji_huo_xiang) return
    const ce_liang = () => {
      jiao_nang.style.transform = `translateY(${ji_huo_xiang.offsetTop}px)`
      jiao_nang.style.height = ji_huo_xiang.offsetHeight + 'px'
    }
    ce_liang()
    const guan_cha = new ResizeObserver(ce_liang)
    guan_cha.observe(rong_qi)
    guan_cha.observe(ji_huo_xiang)
    rong_qi.querySelectorAll('.nav-group').forEach((fen_zu) => guan_cha.observe(fen_zu))
    return () => guan_cha.disconnect()
  }, [dang_qian_ye_mian, xuan_zhong_ge_dan_biao_shi, yi_zhan_kai, ge_dan_lie_biao.length])

  return (
    <aside className="app-sidebar">
      <div className="brand-lockup">
        <div className={`brand-mark ${bo_fang_zhong ? 'is-playing' : ''}`} aria-hidden="true">
          <svg viewBox="0 0 64 64" width="32" height="32">
            <defs>
              <radialGradient id="auralis-sb-bg" cx="50%" cy="46%" r="68%">
                <stop offset="0%" stopColor="#261B2B" />
                <stop offset="52%" stopColor="#121522" />
                <stop offset="100%" stopColor="#080A11" />
              </radialGradient>
              <linearGradient id="auralis-sb-bar" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FF9685" />
                <stop offset="45%" stopColor="#F24352" />
                <stop offset="100%" stopColor="#B01931" />
              </linearGradient>
              <linearGradient id="auralis-sb-orbit" x1="0%" y1="80%" x2="100%" y2="20%">
                <stop offset="0%" stopColor="#B83E54" />
                <stop offset="55%" stopColor="#FF7A7C" />
                <stop offset="100%" stopColor="#FFE6DC" />
              </linearGradient>
              <clipPath id="auralis-sb-front">
                <rect x="-32" y="0" width="64" height="32" />
              </clipPath>
            </defs>
            <rect width="64" height="64" rx="15" fill="url(#auralis-sb-bg)" />
            <g transform="translate(32 32) rotate(-22)">
              <ellipse cx="0" cy="0" rx="20.5" ry="7.8" fill="none" stroke="url(#auralis-sb-orbit)" strokeWidth="2.2" />
            </g>
            <rect x="20.5" y="24" width="5.4" height="16" rx="2.7" fill="url(#auralis-sb-bar)" />
            <rect x="29" y="18.5" width="6" height="27" rx="3" fill="url(#auralis-sb-bar)" />
            <rect x="38.1" y="22.5" width="5.4" height="19" rx="2.7" fill="url(#auralis-sb-bar)" />
            <g transform="translate(32 32) rotate(-22)" clipPath="url(#auralis-sb-front)">
              <ellipse cx="0" cy="0" rx="20.5" ry="7.8" fill="none" stroke="url(#auralis-sb-orbit)" strokeWidth="2.2" />
            </g>
            <path d="M49 18.8 C49.3 21.1, 50 21.8, 52.3 22.1 C50 22.4, 49.3 23.1, 49 25.4 C48.7 23.1, 48 22.4, 45.7 22.1 C48 21.8, 48.7 21.1, 49 18.8 Z" fill="#FFF7F4" />
          </svg>
        </div>
        <div className="brand-name">
          Auralis
          <small>星聆 · 声轨星河</small>
        </div>
      </div>

      <div className="sidebar-nav-shell" ref={dao_hang}>
        <div className="sidebar-indicator" ref={zhi_shi_qi} aria-hidden="true" />
        {dao_hang_fen_zu.map((fen_zu) => (
          <div className="nav-group" key={fen_zu.label}>
            <p className="nav-label">{fen_zu.label}</p>
            {fen_zu.items.map((dao_hang_xiang) => {
              const TuBiao = dao_hang_xiang.icon
              const yi_ji_huo = dang_qian_ye_mian === dao_hang_xiang.id && !xuan_zhong_ge_dan_biao_shi
              return (
                <button
                  className={`nav-item ${yi_ji_huo ? 'active' : ''}`}
                  data-selected={yi_ji_huo}
                  key={dao_hang_xiang.id}
                  onClick={() => chu_fa_tiao_zhuan(dao_hang_xiang.id)}
                >
                  <TuBiao size={16} />
                  <span>{dao_hang_xiang.label}</span>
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
              onClick={() => she_zhi_yi_zhan_kai((dang_qian_zhi) => !dang_qian_zhi)}
            >
              {yi_zhan_kai ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>创建的歌单{ge_dan_lie_biao.length ? ` (${ge_dan_lie_biao.length})` : ''}</span>
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
              <button className="icon-btn" style={{ width: 26, height: 26 }} aria-label="新建歌单" title="新建歌单" onClick={chuang_jian_ge_dan}>
                <Plus size={14} />
              </button>
              <button className="icon-btn" style={{ width: 26, height: 26 }} aria-label="导入歌单" title="通过链接/ID 导入歌单" onClick={dao_ru_ge_dan}>
                <Upload size={13} />
              </button>
            </div>
          </div>
          {yi_zhan_kai &&
            ge_dan_lie_biao.map((ge_dan) => {
              const yi_ji_huo = xuan_zhong_ge_dan_biao_shi === ge_dan.id
              return (
                <button
                  className={`nav-item ${yi_ji_huo ? 'active' : ''}`}
                  data-selected={yi_ji_huo}
                  key={ge_dan.id}
                  onClick={() => xuan_ze_ge_dan?.(ge_dan.id)}
                >
                  <span className="sidebar-thumb">
                    {ge_dan.cover ? <CoverImage src={ge_dan.cover} alt="" proxyImage={dai_li_feng_mian} /> : <ListMusic size={13} />}
                  </span>
                  <span>{ge_dan.name}</span>
                  {ge_dan.count !== undefined && <small className="nav-count">{ge_dan.count}</small>}
                </button>
              )
            })}
        </div>

        <div className="sidebar-bottom">
          <button className={`nav-item ${dang_qian_ye_mian === 'apis' ? 'active' : ''}`} data-selected={dang_qian_ye_mian === 'apis'} onClick={() => chu_fa_tiao_zhuan('apis')}>
            <AudioLines size={16} />
            <span>自定义音源</span>
          </button>
          <button className={`nav-item ${dang_qian_ye_mian === 'account' ? 'active' : ''}`} data-selected={dang_qian_ye_mian === 'account'} onClick={() => chu_fa_tiao_zhuan('account')}>
            <Cloud size={16} />
            <span>账号与同步</span>
          </button>
          <button className={`nav-item ${dang_qian_ye_mian === 'settings' ? 'active' : ''}`} data-selected={dang_qian_ye_mian === 'settings'} onClick={() => chu_fa_tiao_zhuan('settings')}>
            <Settings size={16} />
            <span>设置</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
