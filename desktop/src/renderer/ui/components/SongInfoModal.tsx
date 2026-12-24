import { ExternalLink, X } from 'lucide-react'
import type { OfficialSongInfo, Track } from '../../../shared/ipcTypes'

export interface SongInfoModalProps {
  open: boolean
  track: Track | null
  info?: OfficialSongInfo | null
  loading?: boolean
  onClose: () => void
  onOpenExternal?: (url: string) => void
}

function du_qu_wen_ben(shu_zhi: unknown): string | undefined {
  const wen_ben = typeof shu_zhi === 'string' ? shu_zhi.trim() : ''
  return wen_ben && wen_ben !== '[object Object]' ? wen_ben : undefined
}

function ge_shi_hua_yin_zhi(yin_zhi_shu_zu: unknown, du_qu_tiao_mu: (tiao_mu: unknown) => unknown = (tiao_mu) => tiao_mu): string | undefined {
  if (!Array.isArray(yin_zhi_shu_zu)) return undefined
  return yin_zhi_shu_zu.map((tiao_mu: unknown) => du_qu_wen_ben(du_qu_tiao_mu(tiao_mu))).filter(Boolean).join(' / ') || undefined
}

function du_qu_qu_mu_yin_zhi(tiao_mu: unknown): unknown {
  return tiao_mu !== null && typeof tiao_mu === 'object' && 'type' in tiao_mu ? tiao_mu.type : undefined
}

function du_qu_wang_ye_lian_jie(shu_zhi: unknown): string | undefined {
  const lian_jie = du_qu_wen_ben(shu_zhi)
  if (!lian_jie || !/^https?:\/\/[^/\\\s]/i.test(lian_jie)) return undefined
  try {
    return new URL(lian_jie).href
  } catch {
    return undefined
  }
}

export default function SongInfoModal({ open: shi_fou_da_kai, track: qu_mu, info: zi_liao, loading: jia_zai_zhong = false, onClose: guan_bi, onOpenExternal: da_kai_wai_bu }: SongInfoModalProps) {
  if (!shi_fou_da_kai) return null

  const ge_ming = du_qu_wen_ben(zi_liao?.name) ?? du_qu_wen_ben(qu_mu?.name) ?? '未知歌曲'
  const ge_shou = du_qu_wen_ben(zi_liao?.singer) ?? du_qu_wen_ben(qu_mu?.singer) ?? '未知歌手'
  const zhuan_ji_ming = du_qu_wen_ben(zi_liao?.albumName) ?? du_qu_wen_ben(qu_mu?.albumName) ?? du_qu_wen_ben(qu_mu?.meta?.albumName) ?? '未知专辑'
  const lai_yuan = du_qu_wen_ben(zi_liao?.source) ?? du_qu_wen_ben(qu_mu?.source) ?? '未知'
  const shi_chang = du_qu_wen_ben(zi_liao?.interval) ?? du_qu_wen_ben(qu_mu?.interval) ?? '未知'
  const ke_yong_yin_zhi = ge_shi_hua_yin_zhi(zi_liao?.qualities) ??
    ge_shi_hua_yin_zhi(qu_mu?.types, du_qu_qu_mu_yin_zhi) ??
    ge_shi_hua_yin_zhi(qu_mu?.meta?.qualitys, du_qu_qu_mu_yin_zhi) ?? '未声明'
  const wang_ye_lian_jie = du_qu_wang_ye_lian_jie(zi_liao?.webUrl)

  return (
    <div className="modal-backdrop" onMouseDown={(shi_jian) => { if (shi_jian.target === shi_jian.currentTarget) guan_bi() }}>
      <section className="modal">
        <div className="modal-head">
          <h2>歌曲资料</h2>
          <button className="icon-btn" aria-label="关闭" onClick={guan_bi}><X size={16} /></button>
        </div>
        {jia_zai_zhong ? (
          <div className="empty-state">加载资料中…</div>
        ) : zi_liao || qu_mu ? (
          <div className="setting-row">
            <strong>{ge_ming}</strong>
            <p className="muted">{ge_shou} · {zhuan_ji_ming}</p>
            <p className="muted">来源：{lai_yuan}　时长：{shi_chang}</p>
            <p className="muted">可用音质：{ke_yong_yin_zhi}</p>
            {wang_ye_lian_jie && da_kai_wai_bu && (
              <button className="btn" onClick={() => da_kai_wai_bu(wang_ye_lian_jie)}><ExternalLink size={14} /> 原页链接</button>
            )}
          </div>
        ) : (
          <div className="empty-state">暂无歌曲资料</div>
        )}
      </section>
    </div>
  )
}
