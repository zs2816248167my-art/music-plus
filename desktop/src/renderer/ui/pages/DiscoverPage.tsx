import { chuang_jian_qing_xie_shi_jian } from '../motion/li_ti_qing_xie'
import { useState } from 'react'
import { ChevronDown, Headphones, Play, RefreshCw } from 'lucide-react'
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
  source: dang_qian_ping_tai,
  list: ge_dan_lie_biao,
  sortList: pai_xu_xuan_xiang_lie_biao,
  selectedSort: xuan_zhong_pai_xu,
  selectedTag: xuan_zhong_biao_qian,
  hotTags: re_men_biao_qian_lie_biao = [],
  tags: biao_qian_fen_zu_lie_biao = [],
  loading: jia_zai_zhong = false,
  error: cuo_wu_xin_xi,
  hasMore: hai_you_geng_duo = false,
  onSourceChange: qie_huan_ping_tai,
  onSortChange: qie_huan_pai_xu,
  onTagChange: qie_huan_biao_qian,
  onOpen: da_kai_ge_dan,
  onPrefetchDetail: yu_qu_ge_dan_xiang_qing,
  onRetry: chong_shi_jia_zai,
  onLoadMore: jia_zai_geng_duo,
  proxyImage: dai_li_tu_pian,
}: DiscoverPageProps) {
  const [zhan_shi_quan_bu_biao_qian, she_zhi_zhan_shi_quan_bu_biao_qian] = useState(false)

  return (
    <div>
      <div className="section-head">
        <div>
          <h1>发现歌单</h1>
          <p>五个平台真实官方歌单，支持分类标签与排序筛选</p>
        </div>
        <button className="btn" onClick={chong_shi_jia_zai}>
          <RefreshCw size={14} /> 刷新
        </button>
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
        <select
          className="input"
          value={xuan_zhong_pai_xu ?? ''}
          onChange={(shi_jian) => qie_huan_pai_xu(shi_jian.target.value)}
        >
          <option value="">默认排序</option>
          {pai_xu_xuan_xiang_lie_biao.map((pai_xu_xiang) => (
            <option value={pai_xu_xiang.id} key={pai_xu_xiang.id}>
              {pai_xu_xiang.name}
            </option>
          ))}
        </select>
      </div>

      <div className="search-chip-list" style={{ margin: '14px 0 18px' }}>
        <button className={`search-chip ${!xuan_zhong_biao_qian ? 'active' : ''}`} onClick={() => qie_huan_biao_qian?.('')}>
          全部
        </button>
        {re_men_biao_qian_lie_biao.map((biao_qian_xiang) => (
          <button
            className={`search-chip ${xuan_zhong_biao_qian === biao_qian_xiang.id ? 'active' : ''}`}
            key={biao_qian_xiang.id}
            onClick={() => qie_huan_biao_qian?.(biao_qian_xiang.id)}
          >
            {biao_qian_xiang.name}
          </button>
        ))}
        {biao_qian_fen_zu_lie_biao.length > 0 && (
          <button
            className={`search-chip ${zhan_shi_quan_bu_biao_qian ? 'active' : ''}`}
            onClick={() => she_zhi_zhan_shi_quan_bu_biao_qian((yuan_zhuang_tai) => !yuan_zhuang_tai)}
          >
            <ChevronDown
              size={13}
              style={{ transform: zhan_shi_quan_bu_biao_qian ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }}
            />
            全部分类
          </button>
        )}
      </div>

      {zhan_shi_quan_bu_biao_qian && biao_qian_fen_zu_lie_biao.length > 0 && (
        <div className="setting-row" style={{ marginBottom: 18, display: 'grid', gap: 12 }}>
          {biao_qian_fen_zu_lie_biao.map((biao_qian_zu) => (
            <div key={biao_qian_zu.name}>
              <strong style={{ display: 'block', marginBottom: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                {biao_qian_zu.name}
              </strong>
              <div className="search-chip-list">
                {biao_qian_zu.list.map((biao_qian_xiang) => (
                  <button
                    className={`search-chip ${xuan_zhong_biao_qian === biao_qian_xiang.id ? 'active' : ''}`}
                    key={`${biao_qian_zu.name}-${biao_qian_xiang.id}`}
                    onClick={() => {
                      qie_huan_biao_qian?.(biao_qian_xiang.id)
                      she_zhi_zhan_shi_quan_bu_biao_qian(false)
                    }}
                  >
                    {biao_qian_xiang.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {cuo_wu_xin_xi ? (
        <StateView kind="error" description={cuo_wu_xin_xi} onRetry={chong_shi_jia_zai} />
      ) : jia_zai_zhong && ge_dan_lie_biao.length === 0 ? (
        <CardGridSkeleton columns={6} rows={2} />
      ) : ge_dan_lie_biao.length === 0 ? (
        <StateView title="暂无匹配歌单" description="可以切换其他分类或音乐平台试试。" onRetry={chong_shi_jia_zai} />
      ) : (
        <>
          <div className="card-grid">
            {ge_dan_lie_biao.map((ge_dan_xiang) => (
              <button
                className="playlist-card tilt-3d" {...chuang_jian_qing_xie_shi_jian({ maxDeg: 5 })}
                key={`${ge_dan_xiang.source}:${ge_dan_xiang.id}`}
                onClick={() => da_kai_ge_dan(ge_dan_xiang)}
                onMouseEnter={() => yu_qu_ge_dan_xiang_qing?.(ge_dan_xiang)}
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
          {hai_you_geng_duo && (
            <div style={{ display: 'grid', placeItems: 'center', marginTop: 24 }}>
              <button className="btn" onClick={jia_zai_geng_duo} disabled={jia_zai_zhong}>
                {jia_zai_zhong ? '加载中…' : '加载更多歌单'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
