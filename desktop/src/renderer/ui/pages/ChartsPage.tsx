import { chuang_jian_qing_xie_shi_jian } from '../motion/li_ti_qing_xie'
import { Play, RefreshCw, Trophy } from 'lucide-react'
import type { ChartInfo, OnlineMusicSource, Track } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'
import { TrackListSkeleton } from '../components/Skeleton'
import StateView from '../components/StateView'
import TrackRow from '../components/TrackRow'
import VirtualTrackList from '../components/VirtualTrackList'
import { sourceName, sources } from '../utils'

export interface ChartsPageProps {
  source: OnlineMusicSource
  charts: ChartInfo[]
  selectedChart?: ChartInfo | null
  tracks: Track[]
  loading?: boolean
  error?: string
  playing?: Track | null
  isPlaying?: boolean
  isFavorite?: (track: Track) => boolean
  onSourceChange: (source: OnlineMusicSource) => void
  onSelectChart: (chart: ChartInfo) => void
  onPrefetchDetail?: (chart: ChartInfo) => void
  onRefresh: () => void
  onPlayAll: () => void
  onPlay: (track: Track) => void
  onPrefetch?: (track: Track, priority?: 'high' | 'normal') => void
  onVisibleTracksChange?: (tracks: Track[], start: number, end: number) => void
  onFavorite?: (track: Track) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
  proxyImage?: (url: string) => Promise<string>
}

export default function ChartsPage({
  source: dang_qian_ping_tai,
  charts: bang_dan_lie_biao,
  selectedChart: xuan_zhong_bang_dan,
  tracks: qu_mu_lie_biao,
  loading: jia_zai_zhong = false,
  error: cuo_wu_xin_xi,
  playing: zheng_zai_bo_fang_qu_mu,
  isPlaying: shi_fou_bo_fang_zhong = false,
  isFavorite: pan_duan_shi_fou_xi_huan,
  onSourceChange: qie_huan_ping_tai,
  onSelectChart: xuan_ze_bang_dan,
  onPrefetchDetail: yu_qu_bang_dan_xiang_qing,
  onRefresh: shua_xin_bang_dan,
  onPlayAll: bo_fang_quan_bu,
  onPlay: bo_fang_qu_mu,
  onPrefetch: yu_qu_qu_mu,
  onVisibleTracksChange: ke_jian_qu_mu_bian_geng,
  onFavorite: qie_huan_xi_huan,
  onDownload: xia_zai_qu_mu,
  onComments: da_kai_ping_lun,
  onArtistClick: dian_ji_ge_shou,
  onMore: geng_duo_cao_zuo,
  proxyImage: dai_li_tu_pian,
}: ChartsPageProps) {
  const tou_tu_feng_mian = qu_mu_lie_biao[0]?.img

  return (
    <div>
      <div className="section-head">
        <div>
          <h1>排行榜</h1>
          <p>官方榜单与平台热度，实时同步更新</p>
        </div>
        <div className="toolbar">
          <div className="segmented">
            {sources.map((ping_tai_xiang) => (
              <button
                className={ping_tai_xiang.id === dang_qian_ping_tai ? 'active' : ''}
                key={ping_tai_xiang.id}
                onClick={() => qie_huan_ping_tai(ping_tai_xiang.id)}
              >
                {ping_tai_xiang.name}
              </button>
            ))}
          </div>
          <button className="btn" onClick={shua_xin_bang_dan}>
            <RefreshCw size={14} /> 刷新
          </button>
        </div>
      </div>

      <div className="charts-layout">
        <aside className="charts-sidebar" aria-label="官方榜单列表">
          <div className="charts-sidebar-head">
            <Trophy size={14} />
            <span>{sourceName(dang_qian_ping_tai)}官方榜</span>
            <small>{bang_dan_lie_biao.length}</small>
          </div>
          <div className="charts-sidebar-list">
            {bang_dan_lie_biao.map((bang_dan_xiang) => {
              const shi_fou_ji_huo = xuan_zhong_bang_dan?.id === bang_dan_xiang.id
              return (
                <button
                  className={`nav-item chart-nav-item ${shi_fou_ji_huo ? 'active' : ''}`}
                  data-selected={shi_fou_ji_huo}
                  key={bang_dan_xiang.id}
                  onClick={() => xuan_ze_bang_dan(bang_dan_xiang)}
                  onMouseEnter={() => yu_qu_bang_dan_xiang_qing?.(bang_dan_xiang)}
                  title={bang_dan_xiang.name}
                >
                  <span>{bang_dan_xiang.name}</span>
                </button>
              )
            })}
          </div>
        </aside>

        <section className="charts-content">
          {xuan_zhong_bang_dan ? (
            <>
              <div className="charts-hero">
                <div className="charts-hero-cover tilt-3d" {...chuang_jian_qing_xie_shi_jian({ maxDeg: 5 })}>
                  <CoverImage src={tou_tu_feng_mian} alt={xuan_zhong_bang_dan.name} proxyImage={dai_li_tu_pian} />
                </div>
                <div className="charts-hero-meta">
                  <span className="eyebrow">{sourceName(xuan_zhong_bang_dan.source)} · 官方榜单</span>
                  <h2>{xuan_zhong_bang_dan.name}</h2>
                  <p>当期实时拉取 · 共 {qu_mu_lie_biao.length} 首曲目</p>
                  <div className="detail-actions">
                    <button className="btn primary" disabled={!qu_mu_lie_biao.length} onClick={bo_fang_quan_bu}>
                      <Play size={14} fill="currentColor" /> 播放全部
                    </button>
                  </div>
                </div>
              </div>

              {cuo_wu_xin_xi ? (
                <StateView kind="error" description={cuo_wu_xin_xi} onRetry={shua_xin_bang_dan} />
              ) : jia_zai_zhong ? (
                <TrackListSkeleton />
              ) : qu_mu_lie_biao.length ? (
                <VirtualTrackList
                  className="track-list"
                  style={{ marginTop: 14 }}
                  items={qu_mu_lie_biao}
                  itemKey={(qu_mu, hang_suo_yin) => `${qu_mu.source}:${qu_mu.id}:${hang_suo_yin}`}
                  onVisibleRangeChange={ke_jian_qu_mu_bian_geng ? (qi_shi, jie_shu) => ke_jian_qu_mu_bian_geng(qu_mu_lie_biao, qi_shi, jie_shu) : undefined}
                  renderItem={(qu_mu, hang_suo_yin) => {
                    const shi_fou_dang_qian =
                      zheng_zai_bo_fang_qu_mu?.id === qu_mu.id && zheng_zai_bo_fang_qu_mu?.source === qu_mu.source
                    return (
                      <TrackRow
                        key={`${qu_mu.source}:${qu_mu.id}:${hang_suo_yin}`}
                        track={qu_mu}
                        active={shi_fou_dang_qian}
                        playing={shi_fou_bo_fang_zhong && shi_fou_dang_qian}
                        liked={pan_duan_shi_fou_xi_huan?.(qu_mu)}
                        onPlay={() => bo_fang_qu_mu(qu_mu)}
                        onDoubleClick={() => bo_fang_qu_mu(qu_mu)}
                        onPrefetch={yu_qu_qu_mu ? (you_xian_ji) => yu_qu_qu_mu(qu_mu, you_xian_ji) : undefined}
                        onFavorite={qie_huan_xi_huan ? () => qie_huan_xi_huan(qu_mu) : undefined}
                        onDownload={xia_zai_qu_mu ? () => xia_zai_qu_mu(qu_mu) : undefined}
                        onComments={da_kai_ping_lun ? () => da_kai_ping_lun(qu_mu) : undefined}
                        onArtistClick={dian_ji_ge_shou}
                        onMore={geng_duo_cao_zuo ? () => geng_duo_cao_zuo(qu_mu) : undefined}
                        proxyImage={dai_li_tu_pian}
                      />
                    )
                  }}
                />
              ) : (
                <StateView title="该榜单暂无曲目" description="可点击右上角刷新或切换其他平台榜单。" onRetry={shua_xin_bang_dan} />
              )}
            </>
          ) : (
            <StateView title="选择一个榜单" description="在左侧选择官方榜单查看当期曲目。" />
          )}
        </section>
      </div>
    </div>
  )
}
