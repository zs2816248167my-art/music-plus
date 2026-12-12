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
  onPrefetch?: (track: Track) => void
  onFavorite?: (track: Track) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
  proxyImage?: (url: string) => Promise<string>
}

export default function ChartsPage({
  source,
  charts,
  selectedChart,
  tracks,
  loading = false,
  error,
  playing,
  isPlaying = false,
  isFavorite,
  onSourceChange,
  onSelectChart,
  onPrefetchDetail,
  onRefresh,
  onPlayAll,
  onPlay,
  onPrefetch,
  onFavorite,
  onDownload,
  onComments,
  onArtistClick,
  onMore,
  proxyImage,
}: ChartsPageProps) {
  const heroCover = tracks[0]?.img

  return (
    <div>
      <div className="section-head">
        <div>
          <h1>排行榜</h1>
          <p>官方榜单与平台热度，实时同步更新</p>
        </div>
        <div className="toolbar">
          <div className="segmented">
            {sources.map((item) => (
              <button className={item.id === source ? 'active' : ''} key={item.id} onClick={() => onSourceChange(item.id)}>
                {item.name}
              </button>
            ))}
          </div>
          <button className="btn" onClick={onRefresh}>
            <RefreshCw size={14} /> 刷新
          </button>
        </div>
      </div>

      <div className="charts-layout">
        <aside className="charts-sidebar" aria-label="官方榜单列表">
          <div className="charts-sidebar-head">
            <Trophy size={14} />
            <span>{sourceName(source)}官方榜</span>
            <small>{charts.length}</small>
          </div>
          <div className="charts-sidebar-list">
            {charts.map((chart) => {
              const active = selectedChart?.id === chart.id
              return (
                <button
                  className={`nav-item chart-nav-item ${active ? 'active' : ''}`}
                  data-selected={active}
                  key={chart.id}
                  onClick={() => onSelectChart(chart)}
                  onMouseEnter={() => onPrefetchDetail?.(chart)}
                  title={chart.name}
                >
                  <span>{chart.name}</span>
                </button>
              )
            })}
          </div>
        </aside>

        <section className="charts-content">
          {selectedChart ? (
            <>
              <div className="charts-hero">
                <div className="charts-hero-cover">
                  <CoverImage src={heroCover} alt={selectedChart.name} proxyImage={proxyImage} />
                </div>
                <div className="charts-hero-meta">
                  <span className="eyebrow">{sourceName(selectedChart.source)} · 官方榜单</span>
                  <h2>{selectedChart.name}</h2>
                  <p>
                    当期实时拉取 · 共 {tracks.length} 首曲目
                  </p>
                  <div className="detail-actions">
                    <button className="btn primary" disabled={!tracks.length} onClick={onPlayAll}>
                      <Play size={14} fill="currentColor" /> 播放全部
                    </button>
                  </div>
                </div>
              </div>

              {error ? (
                <StateView kind="error" description={error} onRetry={onRefresh} />
              ) : loading ? (
                <TrackListSkeleton />
              ) : tracks.length ? (
                <VirtualTrackList
                  className="track-list"
                  style={{ marginTop: 14 }}
                  items={tracks}
                  itemKey={(track, index) => `${track.source}:${track.id}:${index}`}
                  renderItem={(track, idx) => {
                    const active = playing?.id === track.id && playing?.source === track.source
                    return (
                      <TrackRow
                        key={`${track.source}:${track.id}:${idx}`}
                        track={track}
                        active={active}
                        playing={isPlaying && active}
                        liked={isFavorite?.(track)}
                        onPlay={() => onPlay(track)}
                        onDoubleClick={() => onPlay(track)}
                        onPrefetch={onPrefetch ? () => onPrefetch(track) : undefined}
                        onFavorite={onFavorite ? () => onFavorite(track) : undefined}
                        onDownload={onDownload ? () => onDownload(track) : undefined}
                        onComments={onComments ? () => onComments(track) : undefined}
                        onArtistClick={onArtistClick}
                        onMore={onMore ? () => onMore(track) : undefined}
                        proxyImage={proxyImage}
                      />
                    )
                  }}
                />
              ) : (
                <StateView title="该榜单暂无曲目" description="可点击右上角刷新或切换其他平台榜单。" onRetry={onRefresh} />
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
