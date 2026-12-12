import { Calendar, Compass, Heart, Play, Radio, RefreshCw, Sparkles } from 'lucide-react'
import type { OnlineMusicSource, RecommendResult, Track } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'
import { CardGridSkeleton, HeroCardsSkeleton, TrackListSkeleton } from '../components/Skeleton'
import StateView from '../components/StateView'
import TrackRow from '../components/TrackRow'
import VirtualTrackList from '../components/VirtualTrackList'
import { sources } from '../utils'

export interface RecommendPageProps {
  source: OnlineMusicSource
  result?: RecommendResult | null
  loading?: boolean
  error?: string
  playing?: Track | null
  isPlaying?: boolean
  favoriteTracks?: Track[]
  isFavorite?: (track: Track) => boolean
  onSourceChange: (source: OnlineMusicSource) => void
  onRefresh: (force?: boolean) => void
  onPlay: (track: Track, list?: Track[]) => void
  onStartFM?: () => void
  fmMode?: boolean
  onPlayLove?: () => void
  onOpenPlaylist?: (id: string, source: OnlineMusicSource) => void
  onPrefetchDetail?: (id: string, source: OnlineMusicSource) => void
  onOpenReport?: () => void
  onPrefetch?: (track: Track) => void
  onFavorite?: (track: Track) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
  onDislike?: (track: Track) => void
  proxyImage?: (url: string) => Promise<string>
}

const langNames: Record<string, string> = { zh: '华语', yue: '粤语', en: '欧美', ja: '日语', ko: '韩语' }
const styleNames: Record<string, string> = {
  rock: '摇滚', hiphop: '说唱', electronic: '电子', folk: '民谣',
  classical: '古典', jazz: '爵士', rnb: 'R&B', ost: '原声', pop: '流行',
}

export default function RecommendPage({
  source,
  result,
  loading = false,
  error,
  playing,
  isPlaying = false,
  favoriteTracks = [],
  isFavorite,
  onSourceChange,
  onRefresh,
  onPlay,
  onStartFM,
  fmMode = false,
  onPlayLove,
  onOpenPlaylist,
  onPrefetchDetail,
  onOpenReport,
  onPrefetch,
  onFavorite,
  onDownload,
  onComments,
  onArtistClick,
  onMore,
  onDislike,
  proxyImage,
}: RecommendPageProps) {
  if (error) return <StateView kind="error" description={error} onRetry={() => onRefresh()} />

  const topLangLabel = result?.topLanguage ? langNames[result.topLanguage] || '华语' : '精选'
  const topStyleLabel = result?.topStyle ? styleNames[result.topStyle] || '每日听歌画像' : '根据近期播放整理'

  const heroCards = result
    ? [
        {
          id: 'daily',
          badge: '每日推荐',
          icon: Calendar,
          title: `今日 ${Math.max(result.songs.length, 1)} 首推荐`,
          sub: result.songs[0] ? `从《${result.songs[0].name}》听起` : '基于真实听歌偏好',
          cover: result.songs[0]?.img || result.playlists[0]?.cover,
          onClick: () => {
            if (result.songs.length) onPlay(result.songs[0], result.songs)
            else if (result.playlists[0]) onOpenPlaylist?.(result.playlists[0].id, result.playlists[0].source)
          },
        },
        {
          id: 'fm',
          badge: '私人漫游 FM',
          icon: Radio,
          title: fmMode ? '漫游中' : '开启实时调权',
          sub: '边听边学，越听越懂你',
          cover: result.songs[1]?.img || result.playlists[0]?.cover,
          onClick: () => onStartFM?.(),
        },
        {
          id: 'love',
          badge: '红心漫游',
          icon: Heart,
          title: '我喜欢的旋律',
          sub: favoriteTracks.length ? `已收藏 ${favoriteTracks.length} 首红心歌曲` : '收藏歌曲后开启红心漫游',
          cover: favoriteTracks[0]?.img || result.playlists[1]?.cover,
          onClick: () => onPlayLove?.(),
        },
        {
          id: 'radar',
          badge: '时段场景雷达',
          icon: Compass,
          title: result.timeBucket === 'morning' ? '清晨通勤' : result.timeBucket === 'daytime' ? '白天专注' : result.timeBucket === 'evening' ? '傍晚放松' : '深夜独处',
          sub: `${topLangLabel} · ${topStyleLabel}`,
          cover: result.playlists[0]?.cover || result.songs[2]?.img,
          onClick: () => {
            if (result.playlists[0]) onOpenPlaylist?.(result.playlists[0].id, result.playlists[0].source)
          },
        },
        {
          id: 'report',
          badge: '听歌报告',
          icon: Sparkles,
          title: '本地听歌画像',
          sub: '24 小时时段与偏好趋势',
          cover: result.playlists[2]?.cover || result.songs[3]?.img,
          onClick: () => onOpenReport?.(),
        },
      ]
    : []

  return (
    <div>
      <div className="section-head">
        <div>
          <h1>为我推荐</h1>
          <p>根据真实播放与收藏整理的每日推荐与精选歌单</p>
        </div>
        <div className="toolbar">
          <div className="segmented">
            {sources.map((item) => (
              <button className={item.id === source ? 'active' : ''} key={item.id} onClick={() => onSourceChange(item.id)}>
                {item.name}
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => onRefresh()}>
            <RefreshCw size={14} /> 刷新
          </button>
        </div>
      </div>

      {loading || !result ? (
        <>
          <HeroCardsSkeleton />
          <div className="section-head" style={{ marginTop: 28 }}>
            <h2>推荐歌单</h2>
          </div>
          <CardGridSkeleton columns={6} />
          <div className="section-head" style={{ marginTop: 28 }}>
            <h2>猜你喜欢</h2>
          </div>
          <TrackListSkeleton />
        </>
      ) : (
        <>
          <div className="hero-grid">
            {heroCards.map((card) => {
              const Icon = card.icon
              return (
                <button className={`hero-card ${card.id === 'fm' && fmMode ? 'fm-active' : ''}`} key={card.id} onClick={card.onClick}>
                  <div className="hero-card-bg">
                    <CoverImage src={card.cover} alt={card.title} proxyImage={proxyImage} />
                  </div>
                  <span className="hero-card-badge">
                    <Icon size={12} /> {card.badge}
                  </span>
                  <div className="hero-card-content">
                    <div style={{ minWidth: 0 }}>
                      <h3>{card.title}</h3>
                      <p>{card.sub}</p>
                    </div>
                    <span className="hero-play-btn">
                      <Play size={15} fill="currentColor" />
                    </span>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="section-head" style={{ marginTop: 28 }}>
            <h2>推荐歌单</h2>
          </div>
          <div className="card-grid">
            {result.playlists.map((playlist) => (
              <button
                className="playlist-card"
                key={`${playlist.source}:${playlist.id}`}
                onClick={() => onOpenPlaylist?.(playlist.id, playlist.source)}
                onMouseEnter={() => onPrefetchDetail?.(playlist.id, playlist.source)}
              >
                <div className="cover-wrap">
                  <CoverImage src={playlist.cover} alt={playlist.name} proxyImage={proxyImage} />
                  <span className="icon-btn">
                    <Play size={15} fill="currentColor" />
                  </span>
                </div>
                <h3>{playlist.name}</h3>
                <p>{playlist.playCount ? `播放 ${playlist.playCount}` : playlist.total ? `${playlist.total} 首` : playlist.author || '精选歌单'}</p>
              </button>
            ))}
          </div>

          <div className="section-head" style={{ marginTop: 28 }}>
            <h2>猜你喜欢 / 每日推荐</h2>
            <div className="toolbar">
              <button className="btn" onClick={() => onRefresh(true)}><RefreshCw size={14} /> 换一批</button>
            <button
              className="btn primary"
              disabled={!result.songs.length}
              onClick={() => result.songs.length && onPlay(result.songs[0], result.songs)}
            >
              <Play size={14} fill="currentColor" /> 播放全部
            </button>
          </div>
          </div>
          <VirtualTrackList
            items={result.songs}
            itemKey={(track) => `${track.source}:${track.id}`}
            renderItem={(track) => {
              const active = playing?.id === track.id && playing?.source === track.source
              return (
                <TrackRow
                  key={`${track.source}:${track.id}`}
                  track={track}
                  active={active}
                  playing={isPlaying && active}
                  liked={isFavorite?.(track)}
                  onPlay={() => onPlay(track, result.songs)}
                  onDoubleClick={() => onPlay(track, result.songs)}
                  onPrefetch={onPrefetch ? () => onPrefetch(track) : undefined}
                  onFavorite={onFavorite ? () => onFavorite(track) : undefined}
                  onDownload={onDownload ? () => onDownload(track) : undefined}
                  onComments={onComments ? () => onComments(track) : undefined}
                  onArtistClick={onArtistClick}
                  onMore={onMore ? () => onMore(track) : undefined}
                  reason={result.reasonsByTrackId?.[`${track.source}:${track.id}`]?.[0] ?? result.reasonsByTrackId?.[track.id]?.[0]}
                  onDislike={onDislike ? () => onDislike(track) : undefined}
                  proxyImage={proxyImage}
                />
              )
            }}
          />
        </>
      )}
    </div>
  )
}
