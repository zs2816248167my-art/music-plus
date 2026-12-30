import { chuang_jian_qing_xie_shi_jian } from '../motion/li_ti_qing_xie'
import { Download, ListFilter, Play, Search, Trash2, Upload } from 'lucide-react'
import type { Track } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'
import StateView from '../components/StateView'
import TrackRow from '../components/TrackRow'
import VirtualTrackList from '../components/VirtualTrackList'

export interface PlaylistPageProps {
  playlistId: string
  title: string
  cover?: string
  description?: string
  tracks: Track[]
  selectedIds?: string[]
  playing?: Track | null
  isPlaying?: boolean
  filter?: string
  sort?: 'default' | 'name' | 'artist'
  onFilterChange?: (value: string) => void
  onSortChange?: (value: 'default' | 'name' | 'artist') => void
  onPlayAll: () => void
  onPlay: (track: Track) => void
  onSelect?: (track: Track, selected: boolean) => void
  onBatchPlay?: () => void
  onBatchRemove?: () => void
  onBatchAdd?: () => void
  onRemove?: (track: Track) => void
  onFavorite?: (track: Track) => void
  isFavorite?: (track: Track) => boolean
  onPrefetch?: (track: Track, priority?: 'high' | 'normal') => void
  onVisibleTracksChange?: (tracks: Track[], start: number, end: number) => void
  onDownload?: (track: Track) => void
  onComments?: (track: Track) => void
  onArtistClick?: (artist: string) => void
  onSongInfo?: (track: Track) => void
  onImport?: () => void
  onExport?: () => void
  onBackupImport?: () => void
  onBackupExport?: () => void
  onRename?: () => void
  onDelete?: () => void
  onUploadCover?: () => void
  onRestoreCover?: () => void
  proxyImage?: (url: string) => Promise<string>
}

const shi_fou_dang_qian_qu_mu = (bo_fang_qu_mu: Track | null | undefined, mu_biao_qu_mu: Track) =>
  bo_fang_qu_mu?.id === mu_biao_qu_mu.id && bo_fang_qu_mu?.source === mu_biao_qu_mu.source

export default function PlaylistPage({
  title: ge_dan_biao_ti,
  cover: ge_dan_feng_mian,
  description: ge_dan_jian_jie,
  tracks: qu_mu_lie_biao,
  selectedIds: yi_xuan_biao_shi_lie_biao = [],
  playing: zheng_zai_bo_fang_qu_mu,
  isPlaying: shi_fou_bo_fang_zhong = false,
  filter: shai_xuan_guan_jian_ci = '',
  sort: pai_xu_fang_shi = 'default',
  onFilterChange: bian_geng_shai_xuan,
  onSortChange: bian_geng_pai_xu,
  onPlayAll: bo_fang_quan_bu,
  onPlay: bo_fang_qu_mu,
  onSelect: xuan_ze_qu_mu,
  onBatchPlay: pi_liang_bo_fang,
  onBatchRemove: pi_liang_yi_chu,
  onBatchAdd: pi_liang_tian_jia,
  onRemove: yi_chu_qu_mu,
  onFavorite: qie_huan_xi_huan,
  isFavorite: pan_duan_shi_fou_xi_huan,
  onPrefetch: yu_qu_qu_mu,
  onVisibleTracksChange: ke_jian_qu_mu_bian_geng,
  onDownload: xia_zai_qu_mu,
  onComments: da_kai_ping_lun,
  onArtistClick: dian_ji_ge_shou,
  onSongInfo: cha_kan_ge_qu_zi_liao,
  onImport: dao_ru_wai_bu_ge_dan,
  onExport: dao_chu_ge_dan,
  onBackupImport: dao_ru_bei_fen,
  onBackupExport: dao_chu_bei_fen,
  onRename: chong_ming_ming_ge_dan,
  onDelete: shan_chu_ge_dan,
  onUploadCover: shang_chuan_feng_mian,
  onRestoreCover: hui_fu_shou_qu_feng_mian,
  proxyImage: dai_li_tu_pian,
}: PlaylistPageProps) {
  const guo_lv_hou_qu_mu = qu_mu_lie_biao.filter(
    (qu_mu) =>
      !shai_xuan_guan_jian_ci ||
      `${qu_mu.name} ${qu_mu.singer}`.toLowerCase().includes(shai_xuan_guan_jian_ci.toLowerCase()),
  )
  const pai_xu_hou_qu_mu = [...guo_lv_hou_qu_mu].sort((qian_qu_mu, hou_qu_mu) =>
    pai_xu_fang_shi === 'name'
      ? qian_qu_mu.name.localeCompare(hou_qu_mu.name, 'zh-CN')
      : pai_xu_fang_shi === 'artist'
        ? qian_qu_mu.singer.localeCompare(hou_qu_mu.singer, 'zh-CN')
        : 0,
  )
  const pan_duan_yi_xuan_zhong = (qu_mu: Track) =>
    yi_xuan_biao_shi_lie_biao.includes(qu_mu.id) || yi_xuan_biao_shi_lie_biao.includes(`${qu_mu.source}:${qu_mu.id}`)
  const yi_xuan_shu_liang = qu_mu_lie_biao.filter(pan_duan_yi_xuan_zhong).length
  const zhi_xing_dao_chu_bei_fen = dao_chu_bei_fen ?? dao_chu_ge_dan
  const feng_mian_jie_dian = <CoverImage src={ge_dan_feng_mian} alt={ge_dan_biao_ti} proxyImage={dai_li_tu_pian} />

  return (
    <div>
      <div className="detail-hero">
        {shang_chuan_feng_mian ? (
          <button type="button" className="detail-hero-cover tilt-3d" {...chuang_jian_qing_xie_shi_jian({ maxDeg: 5 })} onClick={shang_chuan_feng_mian} aria-label="更换歌单封面">
            {feng_mian_jie_dian}
          </button>
        ) : (
          <div className="detail-hero-cover tilt-3d" {...chuang_jian_qing_xie_shi_jian({ maxDeg: 5 })}>{feng_mian_jie_dian}</div>
        )}
        <div className="detail-meta">
          <span className="muted">本地歌单</span>
          <h1>{ge_dan_biao_ti}</h1>
          <p>{ge_dan_jian_jie ?? `${qu_mu_lie_biao.length} 首歌曲`}</p>
          <div className="detail-actions">
            <button type="button" className="btn primary" onClick={bo_fang_quan_bu} disabled={qu_mu_lie_biao.length === 0}>
              <Play size={14} /> 播放全部
            </button>
            <button type="button" className="btn" onClick={shang_chuan_feng_mian} disabled={!shang_chuan_feng_mian}>
              <Upload size={14} /> 更换封面
            </button>
            <button type="button" className="btn" onClick={hui_fu_shou_qu_feng_mian} disabled={!hui_fu_shou_qu_feng_mian}>
              <ListFilter size={14} /> 恢复首曲封面
            </button>
            {chong_ming_ming_ge_dan && (
              <button type="button" className="btn" onClick={chong_ming_ming_ge_dan}>
                重命名
              </button>
            )}
            {shan_chu_ge_dan && (
              <button type="button" className="btn" onClick={shan_chu_ge_dan}>
                <Trash2 size={14} /> 删除
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="playlist-toolbar">
        <div className="playlist-toolbar-main">
          <label className="input" style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 220px', minWidth: 0 }}>
            <Search size={14} />
            <input
              value={shai_xuan_guan_jian_ci}
              aria-label="搜索歌单内歌曲"
              placeholder="搜索歌单内歌曲"
              style={{ width: '100%', minWidth: 0, border: 0, outline: 0, background: 'transparent', color: 'inherit' }}
              onChange={(shi_jian) => bian_geng_shai_xuan?.(shi_jian.target.value)}
            />
          </label>
          <select
            className="input"
            aria-label="歌单排序"
            value={pai_xu_fang_shi}
            onChange={(shi_jian) => bian_geng_pai_xu?.(shi_jian.target.value as 'default' | 'name' | 'artist')}
          >
            <option value="default">默认排序</option>
            <option value="name">歌名</option>
            <option value="artist">歌手</option>
          </select>
        </div>
        <div className="playlist-secondary-actions">
          <button type="button" className="btn" onClick={dao_ru_wai_bu_ge_dan} disabled={!dao_ru_wai_bu_ge_dan}>
            <Upload size={13} /> 导入外部歌单
          </button>
          <button type="button" className="btn" onClick={zhi_xing_dao_chu_bei_fen} disabled={!zhi_xing_dao_chu_bei_fen}>
            <Download size={13} /> 导出备份
          </button>
          <button type="button" className="btn" onClick={dao_ru_bei_fen} disabled={!dao_ru_bei_fen}>
            导入备份
          </button>
        </div>
      </div>
      {yi_xuan_shu_liang > 0 && (
        <div className="toolbar" style={{ marginBottom: 10 }}>
          <span className="muted">已选 {yi_xuan_shu_liang} 首</span>
          {pi_liang_bo_fang && (
            <button type="button" className="btn" onClick={pi_liang_bo_fang}>
              <Play size={14} /> 批量播放
            </button>
          )}
          {pi_liang_tian_jia && (
            <button type="button" className="btn" onClick={pi_liang_tian_jia}>
              加入歌单
            </button>
          )}
          {pi_liang_yi_chu && (
            <button type="button" className="btn" onClick={pi_liang_yi_chu}>
              批量移除
            </button>
          )}
        </div>
      )}
      {pai_xu_hou_qu_mu.length ? (
        <VirtualTrackList
          items={pai_xu_hou_qu_mu}
          itemKey={(qu_mu) => `${qu_mu.source}:${qu_mu.id}`}
          onVisibleRangeChange={ke_jian_qu_mu_bian_geng ? (qi_shi, jie_shu) => ke_jian_qu_mu_bian_geng(pai_xu_hou_qu_mu, qi_shi, jie_shu) : undefined}
          renderItem={(qu_mu) => (
            <div className={xuan_ze_qu_mu ? 'playlist-track' : undefined} key={`${qu_mu.source}:${qu_mu.id}`}>
              {xuan_ze_qu_mu && (
                <label className="track-select" title={pan_duan_yi_xuan_zhong(qu_mu) ? '取消选择' : '选择歌曲'}>
                  <input
                    type="checkbox"
                    aria-label={`选择 ${qu_mu.name}`}
                    checked={pan_duan_yi_xuan_zhong(qu_mu)}
                    onChange={(shi_jian) => xuan_ze_qu_mu(qu_mu, shi_jian.target.checked)}
                  />
                </label>
              )}
              <TrackRow
                track={qu_mu}
                active={shi_fou_dang_qian_qu_mu(zheng_zai_bo_fang_qu_mu, qu_mu)}
                playing={shi_fou_bo_fang_zhong && shi_fou_dang_qian_qu_mu(zheng_zai_bo_fang_qu_mu, qu_mu)}
                selected={pan_duan_yi_xuan_zhong(qu_mu)}
                liked={pan_duan_shi_fou_xi_huan?.(qu_mu)}
                onPlay={() => bo_fang_qu_mu(qu_mu)}
                onPrefetch={yu_qu_qu_mu ? (you_xian_ji) => yu_qu_qu_mu(qu_mu, you_xian_ji) : undefined}
                onFavorite={qie_huan_xi_huan ? () => qie_huan_xi_huan(qu_mu) : undefined}
                onRemove={yi_chu_qu_mu ? () => yi_chu_qu_mu(qu_mu) : undefined}
                onDownload={xia_zai_qu_mu ? () => xia_zai_qu_mu(qu_mu) : undefined}
                onComments={da_kai_ping_lun ? () => da_kai_ping_lun(qu_mu) : undefined}
                onArtistClick={dian_ji_ge_shou}
                onMore={cha_kan_ge_qu_zi_liao ? () => cha_kan_ge_qu_zi_liao(qu_mu) : undefined}
                proxyImage={dai_li_tu_pian}
              />
            </div>
          )}
        />
      ) : (
        <StateView title={qu_mu_lie_biao.length ? '没有匹配的歌曲' : '歌单里还没有歌曲'} />
      )}
    </div>
  )
}
