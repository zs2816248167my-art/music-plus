import { chuang_jian_qing_xie_shi_jian } from '../motion/li_ti_qing_xie'
import { ChevronLeft, ChevronRight, Headphones, Play, Search, RefreshCw } from 'lucide-react'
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
  onPrefetch?: (track: Track, priority?: 'high' | 'normal') => void
  onVisibleTracksChange?: (tracks: Track[], start: number, end: number) => void
  onFavorite?: (track: Track) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
}

export default function SearchPage({
  keyword: sou_suo_guan_jian_ci,
  source: dang_qian_ping_tai,
  tab: dang_qian_ye_qian,
  tracks: qu_mu_lie_biao,
  playlists: ge_dan_lie_biao,
  total: zong_tiao_shu,
  page: dang_qian_ye_ma,
  limit: mei_ye_shu_liang,
  loading: jia_zai_zhong = false,
  error: cuo_wu_xin_xi,
  playing: zheng_zai_bo_fang_qu_mu,
  isPlaying: shi_fou_bo_fang_zhong = false,
  onKeywordChange: bian_geng_guan_jian_ci,
  onSearch: zhi_xing_sou_suo,
  onSourceChange: qie_huan_ping_tai,
  onTabChange: qie_huan_ye_qian,
  onPageChange: qie_huan_ye_ma,
  onPlay: bo_fang_qu_mu,
  onOpenPlaylist: da_kai_ge_dan,
  proxyImage: dai_li_tu_pian,
  isFavorite: pan_duan_shi_fou_xi_huan,
  onPrefetch: yu_qu_qu_mu,
  onVisibleTracksChange: ke_jian_qu_mu_bian_geng,
  onFavorite: qie_huan_xi_huan,
  onDownload: xia_zai_qu_mu,
  onComments: da_kai_ping_lun,
  onArtistClick: dian_ji_ge_shou,
  onMore: geng_duo_cao_zuo,
}: SearchPageProps) {
  const zong_ye_shu = Math.max(1, Math.ceil(zong_tiao_shu / Math.max(1, mei_ye_shu_liang)))
  return (
    <div>
      <div className="section-head">
        <div>
          <h1>搜索</h1>
          <p>{sou_suo_guan_jian_ci ? `“${sou_suo_guan_jian_ci}” 的搜索结果` : '搜索歌曲、歌手或歌单'}</p>
        </div>
        <button type="button" className="btn" onClick={zhi_xing_sou_suo}>
          <RefreshCw size={14} /> 刷新
        </button>
      </div>
      <div className="toolbar">
        <label className="input" style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 220px', minWidth: 0 }}>
          <Search size={15} />
          <input
            value={sou_suo_guan_jian_ci}
            aria-label="搜索关键词"
            placeholder="输入关键词"
            style={{ width: '100%', minWidth: 0, border: 0, outline: 0, background: 'transparent', color: 'inherit' }}
            onChange={(shi_jian) => bian_geng_guan_jian_ci(shi_jian.target.value)}
            onKeyDown={(shi_jian) => {
              if (shi_jian.key === 'Enter') zhi_xing_sou_suo()
            }}
          />
        </label>
        <div className="segmented">
          {sources.map((ping_tai_xiang) => (
            <button
              type="button"
              className={ping_tai_xiang.id === dang_qian_ping_tai ? 'active' : ''}
              key={ping_tai_xiang.id}
              onClick={() => qie_huan_ping_tai(ping_tai_xiang.id)}
            >
              {ping_tai_xiang.name}
            </button>
          ))}
        </div>
      </div>
      <div className="segmented" style={{ margin: '16px 0' }}>
        <button
          type="button"
          className={dang_qian_ye_qian === 'songs' ? 'active' : ''}
          onClick={() => qie_huan_ye_qian('songs')}
        >
          单曲
        </button>
        <button
          type="button"
          className={dang_qian_ye_qian === 'playlists' ? 'active' : ''}
          onClick={() => qie_huan_ye_qian('playlists')}
        >
          歌单
        </button>
      </div>
      {cuo_wu_xin_xi ? (
        <StateView kind="error" description={cuo_wu_xin_xi} onRetry={zhi_xing_sou_suo} />
      ) : jia_zai_zhong ? (
        <TrackListSkeleton />
      ) : dang_qian_ye_qian === 'songs' ? (
        qu_mu_lie_biao.length ? (
          <VirtualTrackList
            items={qu_mu_lie_biao}
            itemKey={(qu_mu) => `${qu_mu.source}:${qu_mu.id}`}
            onVisibleRangeChange={ke_jian_qu_mu_bian_geng ? (qi_shi, jie_shu) => ke_jian_qu_mu_bian_geng(qu_mu_lie_biao, qi_shi, jie_shu) : undefined}
            renderItem={(qu_mu) => (
              <TrackRow
                key={`${qu_mu.source}:${qu_mu.id}`}
                track={qu_mu}
                active={zheng_zai_bo_fang_qu_mu?.id === qu_mu.id && zheng_zai_bo_fang_qu_mu?.source === qu_mu.source}
                playing={
                  shi_fou_bo_fang_zhong &&
                  zheng_zai_bo_fang_qu_mu?.id === qu_mu.id &&
                  zheng_zai_bo_fang_qu_mu?.source === qu_mu.source
                }
                liked={pan_duan_shi_fou_xi_huan?.(qu_mu)}
                proxyImage={dai_li_tu_pian}
                onPlay={() => bo_fang_qu_mu(qu_mu)}
                onPrefetch={yu_qu_qu_mu ? (you_xian_ji) => yu_qu_qu_mu(qu_mu, you_xian_ji) : undefined}
                onFavorite={qie_huan_xi_huan ? () => qie_huan_xi_huan(qu_mu) : undefined}
                onDownload={xia_zai_qu_mu ? () => xia_zai_qu_mu(qu_mu) : undefined}
                onComments={da_kai_ping_lun ? () => da_kai_ping_lun(qu_mu) : undefined}
                onArtistClick={dian_ji_ge_shou}
                onMore={geng_duo_cao_zuo ? () => geng_duo_cao_zuo(qu_mu) : undefined}
              />
            )}
          />
        ) : (
          <StateView kind="search" onSwitchSource={() => qie_huan_ping_tai(dang_qian_ping_tai === 'wy' ? 'tx' : 'wy')} />
        )
      ) : ge_dan_lie_biao.length ? (
        <div className="card-grid">
          {ge_dan_lie_biao.map((ge_dan_xiang) => (
            <button
              type="button"
              className="playlist-card tilt-3d" {...chuang_jian_qing_xie_shi_jian({ maxDeg: 5 })}
              key={`${ge_dan_xiang.source}:${ge_dan_xiang.id}`}
              onClick={() => da_kai_ge_dan(ge_dan_xiang)}
            >
              <div className="cover-wrap">
                <CoverImage src={ge_dan_xiang.cover} alt={ge_dan_xiang.name} proxyImage={dai_li_tu_pian} />
                {ge_dan_xiang.playCount && (
                  <span className="cover-playcount">
                    <Headphones size={11} />
                    {ge_dan_xiang.playCount}
                  </span>
                )}
                <span className="icon-btn">
                  <Play size={15} fill="currentColor" />
                </span>
              </div>
              <h3>{ge_dan_xiang.name}</h3>
              <p>{ge_dan_xiang.author ?? (ge_dan_xiang.playCount ? `播放 ${ge_dan_xiang.playCount}` : '平台歌单')}</p>
            </button>
          ))}
        </div>
      ) : (
        <StateView kind="search" onSwitchSource={() => qie_huan_ping_tai(dang_qian_ping_tai === 'wy' ? 'tx' : 'wy')} />
      )}
      {zong_ye_shu > 1 && (
        <div className="toolbar" style={{ justifyContent: 'center', marginTop: 22 }}>
          <button
            type="button"
            className="icon-btn"
            aria-label="上一页"
            disabled={dang_qian_ye_ma <= 1}
            onClick={() => qie_huan_ye_ma(dang_qian_ye_ma - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="muted">
            {dang_qian_ye_ma} / {zong_ye_shu}
          </span>
          <button
            type="button"
            className="icon-btn"
            aria-label="下一页"
            disabled={dang_qian_ye_ma >= zong_ye_shu}
            onClick={() => qie_huan_ye_ma(dang_qian_ye_ma + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
