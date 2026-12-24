import { ListMusic, Play, Trash2, X } from 'lucide-react'
import type { Track } from '../../../shared/ipcTypes'
import TrackRow from './TrackRow'

export interface QueueDrawerProps {
  open: boolean
  tracks: Track[]
  currentTrack?: Track | null
  playing?: boolean
  onClose: () => void
  onPlay: (track: Track) => void
  onClear?: () => void
  onRemove?: (track: Track) => void
  onPrefetch?: (track: Track) => void
  proxyImage?: (url: string) => Promise<string>
}

export default function QueueDrawer({
  open: shi_fou_da_kai,
  tracks: dui_lie_qu_mu_lie_biao,
  currentTrack: dang_qian_qu_mu,
  playing: zheng_zai_bo_fang = false,
  onClose: guan_bi_chou_ti,
  onPlay: bo_fang_qu_mu,
  onClear: qing_kong_dui_lie,
  onRemove: yi_chu_qu_mu,
  onPrefetch: yu_qu_qu_mu,
  proxyImage: dai_li_tu_pian,
}: QueueDrawerProps) {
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
          <h2>
            <ListMusic size={18} /> 播放队列 <span className="muted">{dui_lie_qu_mu_lie_biao.length}</span>
          </h2>
          <div className="toolbar">
            {qing_kong_dui_lie && (
              <button className="icon-btn" aria-label="清空队列" onClick={qing_kong_dui_lie}>
                <Trash2 size={16} />
              </button>
            )}
            <button className="icon-btn" aria-label="关闭" onClick={guan_bi_chou_ti}>
              <X size={16} />
            </button>
          </div>
        </div>
        {dui_lie_qu_mu_lie_biao.length ? (
          <div className="track-list">
            {dui_lie_qu_mu_lie_biao.map((qu_mu, hang_suo_yin) => (
              <TrackRow
                key={`${qu_mu.source}:${qu_mu.id}:${hang_suo_yin}`}
                track={qu_mu}
                active={dang_qian_qu_mu?.id === qu_mu.id && dang_qian_qu_mu.source === qu_mu.source}
                playing={zheng_zai_bo_fang && dang_qian_qu_mu?.id === qu_mu.id && dang_qian_qu_mu.source === qu_mu.source}
                onPlay={() => bo_fang_qu_mu(qu_mu)}
                onPrefetch={yu_qu_qu_mu ? () => yu_qu_qu_mu(qu_mu) : undefined}
                onRemove={yi_chu_qu_mu ? () => yi_chu_qu_mu(qu_mu) : undefined}
                proxyImage={dai_li_tu_pian}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Play size={26} />
            <span>队列为空</span>
          </div>
        )}
      </aside>
    </div>
  )
}
