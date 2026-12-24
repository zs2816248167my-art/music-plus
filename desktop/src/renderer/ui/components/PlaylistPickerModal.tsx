import { useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import type { Track } from '../../../shared/ipcTypes'

export interface PlaylistPickerItem {
  id: string
  name: string
  count?: number
}
export interface PlaylistPickerModalProps {
  open: boolean
  track?: Track | null
  playlists: PlaylistPickerItem[]
  onClose: () => void
  onPick: (playlistId: string, track?: Track) => void
  onCreate: (name: string) => void
}

export default function PlaylistPickerModal({
  open: shi_fou_da_kai,
  track: mu_biao_qu_mu,
  playlists: ge_dan_lie_biao,
  onClose: guan_bi_dan_chuang,
  onPick: xuan_ze_ge_dan,
  onCreate: chuang_jian_ge_dan,
}: PlaylistPickerModalProps) {
  const [zheng_zai_chuang_jian, she_zhi_zheng_zai_chuang_jian] = useState(false)
  const [xin_ge_dan_ming_cheng, she_zhi_xin_ge_dan_ming_cheng] = useState('')
  if (!shi_fou_da_kai) return null
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(shi_jian) => {
        if (shi_jian.target === shi_jian.currentTarget) guan_bi_dan_chuang()
      }}
    >
      <section className="modal">
        <div className="modal-head">
          <h2>收藏到歌单</h2>
          <button className="icon-btn" aria-label="关闭" onClick={guan_bi_dan_chuang}>
            <X size={16} />
          </button>
        </div>
        {mu_biao_qu_mu && (
          <p className="muted">
            {mu_biao_qu_mu.name} · {mu_biao_qu_mu.singer}
          </p>
        )}
        <div className="track-list">
          {ge_dan_lie_biao.map((ge_dan_xiang) => (
            <button
              className="nav-item"
              key={ge_dan_xiang.id}
              onClick={() => xuan_ze_ge_dan(ge_dan_xiang.id, mu_biao_qu_mu ?? undefined)}
            >
              <span>{ge_dan_xiang.name}</span>
              <span className="nav-count">{ge_dan_xiang.count ?? 0}</span>
              <Check size={15} />
            </button>
          ))}
        </div>
        {zheng_zai_chuang_jian ? (
          <div className="toolbar" style={{ marginTop: 12 }}>
            <input
              className="input"
              style={{ flex: 1 }}
              autoFocus
              value={xin_ge_dan_ming_cheng}
              placeholder="新歌单名称"
              onChange={(shi_jian) => she_zhi_xin_ge_dan_ming_cheng(shi_jian.target.value)}
            />
            <button
              className="btn primary"
              disabled={!xin_ge_dan_ming_cheng.trim()}
              onClick={() => {
                chuang_jian_ge_dan(xin_ge_dan_ming_cheng.trim())
                she_zhi_xin_ge_dan_ming_cheng('')
                she_zhi_zheng_zai_chuang_jian(false)
              }}
            >
              创建
            </button>
          </div>
        ) : (
          <button className="btn" style={{ marginTop: 12 }} onClick={() => she_zhi_zheng_zai_chuang_jian(true)}>
            <Plus size={14} /> 新建歌单
          </button>
        )}
      </section>
    </div>
  )
}
