import { chuang_jian_qing_xie_shi_jian } from '../motion/li_ti_qing_xie'
import { ArrowLeft, Heart, Play, Search, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { PlaylistDetailResult, SearchResult, Track } from '../../../shared/ipcTypes'
import CoverImage from './CoverImage'
import TrackRow from './TrackRow'
import VirtualTrackList from './VirtualTrackList'

interface DetailViewProps {
  title: string
  cover?: string
  description?: string
  author?: string
  playCount?: string
  tracks: Track[]
  playing: Track | null
  isPlaying: boolean
  onBack: () => void
  onPlayAll: () => void
  onPlay: (track: Track) => void
  onPrefetch?: (track: Track, priority?: 'high' | 'normal') => void
  onVisibleTracksChange?: (tracks: Track[], start: number, end: number) => void
  onFavorite?: (track: Track) => void
  isFavorite?: (track: Track) => boolean
  onAdd?: (listId: string, track: Track) => void
  lists?: Array<{ id: string; name: string }>
  onProxyImage?: (url: string) => Promise<string>
  source?: string
  liked?: boolean
  onFavoritePlaylist?: () => void
  onFilterChange?: (value: string) => void
  onSortChange?: (value: 'default' | 'name' | 'artist') => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onMore?: (track: Track) => void
}

export default function DetailView({
  title: xiang_qing_biao_ti,
  cover: feng_mian_di_zhi,
  description: xiang_qing_jian_jie,
  author: zuo_zhe_ming_cheng,
  playCount: bo_fang_liang_wen_ben,
  tracks: qu_mu_lie_biao,
  playing: zheng_zai_bo_fang_qu_mu,
  isPlaying: shi_fou_bo_fang_zhong,
  onBack: fan_hui_shang_yi_ye,
  onPlayAll: bo_fang_quan_bu,
  onPlay: bo_fang_qu_mu,
  onPrefetch: yu_qu_qu_mu,
  onVisibleTracksChange: ke_jian_qu_mu_bian_geng,
  onFavorite: qie_huan_xi_huan,
  isFavorite: pan_duan_shi_fou_xi_huan,
  onAdd: tian_jia_dao_ge_dan,
  lists: ke_xuan_ge_dan_lie_biao,
  onProxyImage: dai_li_tu_pian,
  source: lai_yuan_biao_qian,
  liked: yi_shou_cang_ge_dan = false,
  onFavoritePlaylist: shou_cang_ge_dan,
  onFilterChange: bian_geng_shai_xuan_hui_diao,
  onSortChange: bian_geng_pai_xu_hui_diao,
  onDownload: xia_zai_qu_mu,
  onComments: da_kai_ping_lun,
  onArtistClick: dian_ji_ge_shou,
  onMore: geng_duo_cao_zuo,
}: DetailViewProps) {
  const [shai_xuan_ci, she_zhi_shai_xuan_ci] = useState('')
  const [pai_xu_fang_shi, she_zhi_pai_xu_fang_shi] = useState<'default' | 'name' | 'artist'>('default')
  const ke_jian_qu_mu_lie_biao = useMemo(() => {
    const guo_lv_jie_guo = qu_mu_lie_biao.filter(
      (qu_mu) =>
        !shai_xuan_ci ||
        `${qu_mu.name} ${qu_mu.singer} ${qu_mu.albumName ?? ''}`.toLowerCase().includes(shai_xuan_ci.toLowerCase()),
    )
    if (pai_xu_fang_shi === 'name') {
      return [...guo_lv_jie_guo].sort((qian_qu_mu, hou_qu_mu) => qian_qu_mu.name.localeCompare(hou_qu_mu.name, 'zh-CN'))
    }
    if (pai_xu_fang_shi === 'artist') {
      return [...guo_lv_jie_guo].sort((qian_qu_mu, hou_qu_mu) => qian_qu_mu.singer.localeCompare(hou_qu_mu.singer, 'zh-CN'))
    }
    return guo_lv_jie_guo
  }, [shai_xuan_ci, pai_xu_fang_shi, qu_mu_lie_biao])

  return (
    <div className="detail-view">
      <button type="button" className="subtle back-button" onClick={fan_hui_shang_yi_ye}>
        <ArrowLeft size={15} /> 返回
      </button>
      <div className="detail-head detail-hero">
        <div className="detail-cover tilt-3d" {...chuang_jian_qing_xie_shi_jian({ maxDeg: 5 })}>
          <CoverImage src={feng_mian_di_zhi} alt={`${xiang_qing_biao_ti}封面`} proxyImage={dai_li_tu_pian} />
        </div>
        <div className="detail-copy detail-meta">
          <span className="eyebrow">DETAIL</span>
          <h2>{xiang_qing_biao_ti}</h2>
          <p>
            {zuo_zhe_ming_cheng ? `作者：${zuo_zhe_ming_cheng}` : ''}
            {bo_fang_liang_wen_ben ? `${zuo_zhe_ming_cheng ? ' · ' : ''}播放 ${bo_fang_liang_wen_ben}` : ''}
            {!zuo_zhe_ming_cheng && !bo_fang_liang_wen_ben ? `共 ${qu_mu_lie_biao.length} 首歌曲` : ''}
          </p>
          <p className="detail-description">{xiang_qing_jian_jie || '暂无简介'}</p>
          <div className="detail-actions">
            <button className="btn primary" onClick={bo_fang_quan_bu} disabled={qu_mu_lie_biao.length === 0}>
              <Play size={15} /> 播放全部 ({qu_mu_lie_biao.length})
            </button>
            {shou_cang_ge_dan && (
              <button
                className={`btn ${yi_shou_cang_ge_dan ? 'active' : ''}`}
                data-selected={yi_shou_cang_ge_dan}
                onClick={shou_cang_ge_dan}
              >
                <Heart size={15} fill={yi_shou_cang_ge_dan ? 'currentColor' : 'none'} />
                {yi_shou_cang_ge_dan ? '已收藏' : '收藏歌单'}
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="toolbar" style={{ margin: '18px 0 10px' }}>
        <label className="input" style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 220 }}>
          <Search size={15} />
          <input
            value={shai_xuan_ci}
            placeholder="筛选歌名、歌手或专辑"
            style={{ width: '100%', border: 0, outline: 0, color: 'inherit', background: 'transparent' }}
            onChange={(shi_jian) => {
              she_zhi_shai_xuan_ci(shi_jian.target.value)
              bian_geng_shai_xuan_hui_diao?.(shi_jian.target.value)
            }}
          />
        </label>
        <label className="pill-btn">
          <SlidersHorizontal size={14} />
          <select
            value={pai_xu_fang_shi}
            style={{ border: 0, color: 'inherit', background: 'transparent', outline: 0 }}
            onChange={(shi_jian) => {
              const xin_pai_xu = shi_jian.target.value as 'default' | 'name' | 'artist'
              she_zhi_pai_xu_fang_shi(xin_pai_xu)
              bian_geng_pai_xu_hui_diao?.(xin_pai_xu)
            }}
          >
            <option value="default">默认排序</option>
            <option value="name">按歌名</option>
            <option value="artist">按歌手</option>
          </select>
        </label>
        {lai_yuan_biao_qian && <span className="muted">{lai_yuan_biao_qian}</span>}
      </div>
      <div className="detail-list">
        {ke_jian_qu_mu_lie_biao.length ? (
          <VirtualTrackList
            className="detail-list"
            items={ke_jian_qu_mu_lie_biao}
            itemKey={(qu_mu, hang_suo_yin) => `${qu_mu.source}-${qu_mu.id}-${hang_suo_yin}`}
            onVisibleRangeChange={ke_jian_qu_mu_bian_geng ? (qi_shi, jie_shu) => ke_jian_qu_mu_bian_geng(ke_jian_qu_mu_lie_biao, qi_shi, jie_shu) : undefined}
            renderItem={(qu_mu) => (
              <TrackRow
                track={qu_mu}
                active={zheng_zai_bo_fang_qu_mu?.id === qu_mu.id && zheng_zai_bo_fang_qu_mu?.source === qu_mu.source}
                playing={
                  zheng_zai_bo_fang_qu_mu?.id === qu_mu.id &&
                  zheng_zai_bo_fang_qu_mu?.source === qu_mu.source &&
                  shi_fou_bo_fang_zhong
                }
                liked={pan_duan_shi_fou_xi_huan?.(qu_mu)}
                onPlay={() => bo_fang_qu_mu(qu_mu)}
                onPrefetch={yu_qu_qu_mu ? (you_xian_ji) => yu_qu_qu_mu(qu_mu, you_xian_ji) : undefined}
                onFavorite={qie_huan_xi_huan ? () => qie_huan_xi_huan(qu_mu) : undefined}
                onAdd={tian_jia_dao_ge_dan ? (ge_dan_biao_shi) => tian_jia_dao_ge_dan(ge_dan_biao_shi, qu_mu) : undefined}
                lists={ke_xuan_ge_dan_lie_biao}
                proxyImage={dai_li_tu_pian}
                onDownload={xia_zai_qu_mu ? () => xia_zai_qu_mu(qu_mu) : undefined}
                onComments={da_kai_ping_lun ? () => da_kai_ping_lun(qu_mu) : undefined}
                onArtistClick={dian_ji_ge_shou}
                onMore={geng_duo_cao_zuo ? () => geng_duo_cao_zuo(qu_mu) : undefined}
              />
            )}
          />
        ) : (
          <div className="empty">暂无曲目</div>
        )}
      </div>
    </div>
  )
}

export type DetailData =
  | Pick<PlaylistDetailResult, 'list' | 'info'>
  | (Pick<SearchResult, 'list'> & {
      info: { name: string; cover?: string; desc?: string; author?: string; playCount?: string }
    })
