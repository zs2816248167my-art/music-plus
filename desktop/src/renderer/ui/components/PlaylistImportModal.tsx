import { useState } from 'react'
import { Link2, LoaderCircle, X } from 'lucide-react'
import type { OnlineMusicSource, PlaylistDetailResult } from '../../../shared/ipcTypes'

export interface PlaylistImportModalProps {
  open: boolean
  source?: OnlineMusicSource
  loading?: boolean
  result?: PlaylistDetailResult | null
  onClose: () => void
  onImport: (input: string, source?: OnlineMusicSource) => void
  onConfirm?: (result: PlaylistDetailResult) => void
}

export default function PlaylistImportModal({
  open: shi_fou_da_kai,
  source: mu_biao_ping_tai,
  loading: jia_zai_zhong = false,
  result: jie_xi_jie_guo,
  onClose: guan_bi_dan_chuang,
  onImport: jie_xi_ge_dan_shu_ru,
  onConfirm: que_ren_dao_ru,
}: PlaylistImportModalProps) {
  const [shu_ru_nei_rong, she_zhi_shu_ru_nei_rong] = useState('')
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
          <h2>导入外部歌单</h2>
          <button className="icon-btn" aria-label="关闭" onClick={guan_bi_dan_chuang}>
            <X size={16} />
          </button>
        </div>
        <p className="muted">粘贴歌单链接或平台 ID，系统会解析真实曲目并保存到本地。</p>
        <div className="toolbar">
          <input
            className="input"
            style={{ flex: 1 }}
            value={shu_ru_nei_rong}
            placeholder="https://... 或歌单 ID"
            onChange={(shi_jian) => she_zhi_shu_ru_nei_rong(shi_jian.target.value)}
          />
          <button
            className="btn primary"
            disabled={!shu_ru_nei_rong.trim() || jia_zai_zhong}
            onClick={() => jie_xi_ge_dan_shu_ru(shu_ru_nei_rong.trim(), mu_biao_ping_tai)}
          >
            {jia_zai_zhong ? <LoaderCircle size={14} /> : <Link2 size={14} />} 解析
          </button>
        </div>
        {jie_xi_jie_guo && (
          <div className="setting-row" style={{ marginTop: 14 }}>
            <strong>{jie_xi_jie_guo.info.name}</strong>
            <p className="muted">
              {jie_xi_jie_guo.total} 首 · {jie_xi_jie_guo.info.author ?? '未知作者'}
            </p>
            <button className="btn primary" onClick={() => que_ren_dao_ru?.(jie_xi_jie_guo)}>
              导入为本地歌单
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
