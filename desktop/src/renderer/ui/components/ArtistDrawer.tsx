import { ExternalLink, X } from 'lucide-react'
import type { ArtistDetailResult, Track } from '../../../shared/ipcTypes'
import CoverImage from './CoverImage'
import TrackRow from './TrackRow'

export interface ArtistDrawerProps {
  open: boolean
  artist?: string
  result?: ArtistDetailResult | null
  loading?: boolean
  currentTrack?: Track | null
  playing?: boolean
  onClose: () => void
  onPlay: (track: Track) => void
  onOpenAlbum?: (tracks: Track[]) => void
  proxyImage?: (url: string) => Promise<string>
  onOpenExternal?: (url: string) => void
}

export default function ArtistDrawer({
  open: shi_fou_da_kai,
  artist: ge_shou_ming_cheng,
  result: ge_shou_xiang_qing,
  loading: jia_zai_zhong = false,
  currentTrack: dang_qian_qu_mu,
  playing: zheng_zai_bo_fang = false,
  onClose: guan_bi_chou_ti,
  onPlay: bo_fang_qu_mu,
  onOpenAlbum: da_kai_zhuan_ji,
  proxyImage: dai_li_tu_pian,
  onOpenExternal: da_kai_wai_bu_lian_jie,
}: ArtistDrawerProps) {
  if (!shi_fou_da_kai) return null
  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(shi_jian) => {
        if (shi_jian.target === shi_jian.currentTarget) guan_bi_chou_ti()
      }}
    >
      <aside className="drawer">
        <div className="drawer-head">
          <h2>{ge_shou_ming_cheng ?? ge_shou_xiang_qing?.name ?? '歌手'}</h2>
          <button className="icon-btn" aria-label="关闭" onClick={guan_bi_chou_ti}>
            <X size={16} />
          </button>
        </div>
        {jia_zai_zhong ? (
          <div className="empty-state">加载歌手资料中…</div>
        ) : ge_shou_xiang_qing ? (
          <>
            <div className="detail-hero" style={{ gridTemplateColumns: '86px minmax(0,1fr)', gap: 14 }}>
              <div className="detail-hero-cover">
                <CoverImage src={ge_shou_xiang_qing.avatar} alt={ge_shou_xiang_qing.name} proxyImage={dai_li_tu_pian} />
              </div>
              <div className="detail-meta">
                <h3 style={{ margin: 0 }}>{ge_shou_xiang_qing.name}</h3>
                <p>{ge_shou_xiang_qing.totalTracks} 首可播放歌曲</p>
              </div>
            </div>
            <h3>热门歌曲</h3>
            {ge_shou_xiang_qing.tracks.slice(0, 10).map((qu_mu) => (
              <TrackRow
                key={`${qu_mu.source}:${qu_mu.id}`}
                track={qu_mu}
                active={dang_qian_qu_mu?.id === qu_mu.id && dang_qian_qu_mu.source === qu_mu.source}
                playing={zheng_zai_bo_fang && dang_qian_qu_mu?.id === qu_mu.id && dang_qian_qu_mu.source === qu_mu.source}
                onPlay={() => bo_fang_qu_mu(qu_mu)}
                proxyImage={dai_li_tu_pian}
              />
            ))}
            <h3>专辑</h3>
            {ge_shou_xiang_qing.albums.map((zhuan_ji) => (
              <button className="playlist-card" key={zhuan_ji.id} onClick={() => da_kai_zhuan_ji?.(zhuan_ji.tracks)}>
                <div className="cover-wrap">
                  <CoverImage src={zhuan_ji.cover} alt={zhuan_ji.name} proxyImage={dai_li_tu_pian} />
                </div>
                <h3>{zhuan_ji.name}</h3>
                <p>{zhuan_ji.trackCount} 首</p>
              </button>
            ))}
            {da_kai_wai_bu_lian_jie && (
              <button
                className="btn"
                style={{ marginTop: 14 }}
                onClick={() =>
                  da_kai_wai_bu_lian_jie(`https://music.163.com/#/search/m/?s=${encodeURIComponent(ge_shou_xiang_qing.name)}&type=100`)
                }
              >
                <ExternalLink size={14} /> 查看原页
              </button>
            )}
          </>
        ) : (
          <div className="empty-state">暂无歌手资料</div>
        )}
      </aside>
    </div>
  )
}
