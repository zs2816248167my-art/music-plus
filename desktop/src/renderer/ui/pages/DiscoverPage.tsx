import { useState } from 'react'
import { ChevronDown, Play, RefreshCw } from 'lucide-react'
import type { OnlineMusicSource, PlaylistCard, PlaylistTagGroup, PlaylistTagItem } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'
import { CardGridSkeleton } from '../components/Skeleton'
import StateView from '../components/StateView'
import { sources } from '../utils'

export interface DiscoverPageProps {
  source: OnlineMusicSource
  list: PlaylistCard[]
  sortList: Array<{ id: string; name: string }>
  selectedSort?: string
  selectedTag?: string
  hotTags?: PlaylistTagItem[]
  tags?: PlaylistTagGroup[]
  loading?: boolean
  error?: string
  hasMore?: boolean
  onSourceChange: (source: OnlineMusicSource) => void
  onSortChange: (id: string) => void
  onTagChange?: (id: string) => void
  onOpen: (playlist: PlaylistCard) => void
  onPrefetchDetail?: (playlist: PlaylistCard) => void
  onRetry: () => void
  onLoadMore?: () => void
  proxyImage?: (url: string) => Promise<string>
}

export default function DiscoverPage({
  source,
  list,
  sortList,
  selectedSort,
  selectedTag,
  hotTags = [],
  tags = [],
  loading = false,
  error,
  hasMore = false,
  onSourceChange,
  onSortChange,
  onTagChange,
  onOpen,
  onPrefetchDetail,
  onRetry,
  onLoadMore,
  proxyImage,
}: DiscoverPageProps) {
  const [showAllTags, setShowAllTags] = useState(false)

  return (
    <div>
      <div className="section-head">
        <div>
          <h1>发现歌单</h1>
          <p>五个平台真实官方歌单，支持分类标签与排序筛选</p>
        </div>
        <button className="btn" onClick={onRetry}>
          <RefreshCw size={14} /> 刷新
        </button>
      </div>

      <div className="toolbar">
        <div className="segmented">
          {sources.map((item) => (
            <button className={item.id === source ? 'active' : ''} key={item.id} onClick={() => onSourceChange(item.id)}>
              {item.name}
            </button>
          ))}
        </div>
        <select className="input" value={selectedSort ?? ''} onChange={(event) => onSortChange(event.target.value)}>
          <option value="">默认排序</option>
          {sortList.map((item) => (
            <option value={item.id} key={item.id}>{item.name}</option>
          ))}
        </select>
      </div>

      <div className="search-chip-list" style={{ margin: '14px 0 18px' }}>
        <button className={`search-chip ${!selectedTag ? 'active' : ''}`} onClick={() => onTagChange?.('')}>
          全部
        </button>
        {hotTags.map((tag) => (
          <button
            className={`search-chip ${selectedTag === tag.id ? 'active' : ''}`}
            key={tag.id}
            onClick={() => onTagChange?.(tag.id)}
          >
            {tag.name}
          </button>
        ))}
        {tags.length > 0 && (
          <button className={`search-chip ${showAllTags ? 'active' : ''}`} onClick={() => setShowAllTags((v) => !v)}>
            <ChevronDown size={13} style={{ transform: showAllTags ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }} />
            全部分类
          </button>
        )}
      </div>

      {showAllTags && tags.length > 0 && (
        <div className="setting-row" style={{ marginBottom: 18, display: 'grid', gap: 12 }}>
          {tags.map((group) => (
            <div key={group.name}>
              <strong style={{ display: 'block', marginBottom: 8, fontSize: 12, color: 'var(--text-secondary)' }}>{group.name}</strong>
              <div className="search-chip-list">
                {group.list.map((tag) => (
                  <button
                    className={`search-chip ${selectedTag === tag.id ? 'active' : ''}`}
                    key={`${group.name}-${tag.id}`}
                    onClick={() => { onTagChange?.(tag.id); setShowAllTags(false) }}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {error ? (
        <StateView kind="error" description={error} onRetry={onRetry} />
      ) : loading && list.length === 0 ? (
        <CardGridSkeleton columns={6} rows={2} />
      ) : list.length === 0 ? (
        <StateView title="暂无匹配歌单" description="可以切换其他分类或音乐平台试试。" onRetry={onRetry} />
      ) : (
        <>
          <div className="card-grid">
            {list.map((playlist) => (
              <button className="playlist-card" key={`${playlist.source}:${playlist.id}`} onClick={() => onOpen(playlist)} onMouseEnter={() => onPrefetchDetail?.(playlist)}>
                <div className="cover-wrap">
                  <CoverImage src={playlist.cover} alt={playlist.name} proxyImage={proxyImage} />
                  <span className="icon-btn">
                    <Play size={15} fill="currentColor" />
                  </span>
                </div>
                <h3>{playlist.name}</h3>
                <p>{playlist.playCount ? `播放 ${playlist.playCount}` : playlist.author ?? '平台歌单'}</p>
              </button>
            ))}
          </div>
          {hasMore && (
            <div style={{ display: 'grid', placeItems: 'center', marginTop: 24 }}>
              <button className="btn" onClick={onLoadMore} disabled={loading}>
                {loading ? '加载中…' : '加载更多歌单'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
