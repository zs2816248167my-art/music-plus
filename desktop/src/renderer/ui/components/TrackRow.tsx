import { memo, useEffect, useRef } from 'react'
import { Download, Heart, MessageCircle, MoreHorizontal, Pause, Play, ThumbsDown, Trash2 } from 'lucide-react'
import type { Track } from '../../../shared/ipcTypes'
import { fmt, sourceName } from '../utils'
import { chu_fa_xin_xing_li_zi } from '../motion/dian_ji_fan_kui'
import { jian_shao_dong_xiao } from '../motion/li_ti_qing_xie'
import CoverImage from './CoverImage'

interface TrackRowProps {
  track: Track
  active?: boolean
  playing?: boolean
  onPlay: () => void
  onPrefetch?: (priority?: 'high' | 'normal') => void
  onFavorite?: () => void
  onRemove?: () => void
  onAdd?: (listId: string) => void
  lists?: Array<{ id: string; name: string }>
  proxyImage?: (url: string) => Promise<string>
  selected?: boolean
  liked?: boolean
  onDoubleClick?: () => void
  onArtistClick?: (artist: string) => void
  onDownload?: () => void
  onComments?: () => void
  onMore?: () => void
  disabled?: boolean
  reason?: string
  onDislike?: () => void
}

function TrackRow({
  track: qu_mu,
  active: yi_ji_huo,
  playing: zheng_zai_bo_fang,
  onPlay: chu_fa_bo_fang,
  onPrefetch: chu_fa_yu_re,
  onFavorite: chu_fa_shou_cang,
  onRemove: chu_fa_yi_chu,
  onAdd: jia_ru_ge_dan,
  lists: ge_dan_lie_biao,
  proxyImage: dai_li_feng_mian,
  selected: yi_xuan_zhong,
  liked: yi_xi_huan,
  onDoubleClick: chu_fa_shuang_ji,
  onArtistClick: dian_ji_ge_shou,
  onDownload: chu_fa_xia_zai,
  onComments: da_kai_ping_lun,
  onMore: dian_ji_geng_duo,
  disabled: yi_jin_yong,
  reason: tui_jian_li_you,
  onDislike: bu_gan_xing_qu,
}: TrackRowProps) {
  const xuan_ting_ding_shi_qi = useRef<number | undefined>()
  useEffect(() => () => {
    if (xuan_ting_ding_shi_qi.current !== undefined) window.clearTimeout(xuan_ting_ding_shi_qi.current)
  }, [])
  const yu_yue_yu_re = (): void => {
    if (!chu_fa_yu_re || xuan_ting_ding_shi_qi.current !== undefined) return
    xuan_ting_ding_shi_qi.current = window.setTimeout(() => {
      xuan_ting_ding_shi_qi.current = undefined
      chu_fa_yu_re('normal')
    }, 100)
  }
  const qu_xiao_yu_re = (): void => {
    if (xuan_ting_ding_shi_qi.current !== undefined) window.clearTimeout(xuan_ting_ding_shi_qi.current)
    xuan_ting_ding_shi_qi.current = undefined
  }
  const sao_guang = (hang: HTMLElement | null) => {
    if (!hang || jian_shao_dong_xiao()) return
    hang.classList.remove('just-clicked')
    void hang.offsetWidth
    hang.classList.add('just-clicked')
  }
  return (
    <div className={`track track-row ${yi_ji_huo ? 'active' : ''}`} data-selected={yi_xuan_zhong || yi_ji_huo ? 'true' : 'false'} onMouseEnter={yu_yue_yu_re} onMouseLeave={qu_xiao_yu_re} onDoubleClick={(shi_jian) => {
      if (chu_fa_shuang_ji) sao_guang(shi_jian.currentTarget)
      chu_fa_shuang_ji?.()
    }} onAnimationEnd={(shi_jian) => {
      if (shi_jian.animationName === 'track-sweep') shi_jian.currentTarget.classList.remove('just-clicked')
    }}>
      <button className="track-play icon-btn" disabled={yi_jin_yong} onPointerDown={() => chu_fa_yu_re?.('high')} onClick={(shi_jian) => {
        sao_guang(shi_jian.currentTarget.parentElement)
        chu_fa_bo_fang()
      }} aria-label={zheng_zai_bo_fang ? '暂停' : '播放'}>
        {zheng_zai_bo_fang ? <>
          <span className="eq-bars" aria-hidden="true"><i /><i /><i /><i /></span>
          <Pause size={16} />
        </> : <Play size={16} />}
      </button>
      <div className="cover tiny track-cover">
        <CoverImage src={qu_mu.img} alt={`${qu_mu.name} 封面`} proxyImage={dai_li_feng_mian} />
      </div>
      <div className="track-name track-main">
        <b>{qu_mu.name}{tui_jian_li_you && <span className="track-reason-pill" title={tui_jian_li_you}>{tui_jian_li_you}</span>}</b>
        <span>
          <button className="artist-link" onClick={() => dian_ji_ge_shou?.(qu_mu.singer)}>{qu_mu.singer || '未知歌手'}</button>
          {qu_mu.albumName ? ` · ${qu_mu.albumName}` : ''}
        </span>
      </div>
      <span className="source-tag track-source">{sourceName(qu_mu.source)}</span>
      <span className="duration track-duration">{qu_mu.interval || fmt(0)}</span>
      <div className="track-actions">
      {bu_gan_xing_qu && <button className="icon-btn" title="不感兴趣，减少类似推荐" aria-label="不感兴趣，减少类似推荐" onClick={bu_gan_xing_qu}><ThumbsDown size={15} /></button>}
      {chu_fa_shou_cang && <button className={`icon-btn track-action-fav ${yi_xi_huan ? 'active' : ''}`} data-selected={yi_xi_huan} title={yi_xi_huan ? '取消喜欢' : '喜欢'} aria-label={yi_xi_huan ? '取消喜欢' : '喜欢'} onClick={(shi_jian) => {
        if (!yi_xi_huan) chu_fa_xin_xing_li_zi(shi_jian.currentTarget)
        chu_fa_shou_cang()
      }}><Heart size={16} fill={yi_xi_huan ? 'currentColor' : 'none'} /></button>}
      {chu_fa_xia_zai && <button className="icon-btn" title="下载" aria-label="下载" onClick={chu_fa_xia_zai}><Download size={15} /></button>}
      {da_kai_ping_lun && <button className="icon-btn" title="评论" aria-label="评论" onClick={da_kai_ping_lun}><MessageCircle size={15} /></button>}
      {jia_ru_ge_dan && ge_dan_lie_biao && ge_dan_lie_biao.length > 0 && (
        <select
          className="add-select"
          value=""
          aria-label="加入歌单"
          onChange={(shi_jian) => {
            if (shi_jian.target.value) jia_ru_ge_dan(shi_jian.target.value)
          }}
        >
          <option value="">＋歌单</option>
          {ge_dan_lie_biao.map((ge_dan) => (
            <option value={ge_dan.id} key={ge_dan.id}>
              {ge_dan.name}
            </option>
          ))}
        </select>
      )}
      {chu_fa_yi_chu && (
        <button className="icon-btn" title="移除" onClick={chu_fa_yi_chu}>
          <Trash2 size={15} />
        </button>
      )}
      {dian_ji_geng_duo && <button className="icon-btn" title="更多" aria-label="更多" onClick={dian_ji_geng_duo}><MoreHorizontal size={16} /></button>}
      </div>
    </div>
  )
}

export default memo(TrackRow)
