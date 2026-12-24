import { useEffect, useState } from 'react'
import { ChevronDown, ExternalLink, MessageCircle, X } from 'lucide-react'
import type { CommentPageResult, Track } from '../../../shared/ipcTypes'

export interface CommentsDrawerProps {
  open: boolean
  track: Track | null
  result?: CommentPageResult | null
  loading?: boolean
  onClose: () => void
  onLoad: (options: { source: 'wy' | 'tx'; type: 'hot' | 'new'; page: number }) => void
  onOpenExternal?: (url: string) => void
}

export default function CommentsDrawer({
  open: shi_fou_da_kai,
  track: dang_qian_qu_mu,
  result: ping_lun_jie_guo,
  loading: jia_zai_zhong = false,
  onClose: guan_bi_chou_ti,
  onLoad: jia_zai_ping_lun,
  onOpenExternal: da_kai_wai_bu_lian_jie,
}: CommentsDrawerProps) {
  const [ping_lun_ping_tai, she_zhi_ping_lun_ping_tai] = useState<'wy' | 'tx'>(ping_lun_jie_guo?.source ?? 'wy')
  const [pai_xu_lei_xing, she_zhi_pai_xu_lei_xing] = useState<'hot' | 'new'>(ping_lun_jie_guo?.type ?? 'hot')
  const [zhan_kai_ping_lun_id, she_zhi_zhan_kai_ping_lun_id] = useState<string | null>(null)

  useEffect(() => {
    if (shi_fou_da_kai && dang_qian_qu_mu) {
      jia_zai_ping_lun({ source: ping_lun_ping_tai, type: pai_xu_lei_xing, page: 1 })
    }
  }, [shi_fou_da_kai, dang_qian_qu_mu, jia_zai_ping_lun, ping_lun_ping_tai, pai_xu_lei_xing])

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
            <MessageCircle size={18} /> 评论 {dang_qian_qu_mu ? `· ${dang_qian_qu_mu.name}` : ''}
          </h2>
          <button className="icon-btn" aria-label="关闭" onClick={guan_bi_chou_ti}>
            <X size={16} />
          </button>
        </div>
        <div className="toolbar">
          <div className="segmented">
            {(['wy', 'tx'] as const).map((ping_tai_xiang) => (
              <button
                className={ping_lun_ping_tai === ping_tai_xiang ? 'active' : ''}
                key={ping_tai_xiang}
                onClick={() => she_zhi_ping_lun_ping_tai(ping_tai_xiang)}
              >
                {ping_tai_xiang === 'wy' ? '网易云' : 'QQ 音乐'}
              </button>
            ))}
          </div>
          <div className="segmented">
            {(['hot', 'new'] as const).map((lei_xing_xiang) => (
              <button
                className={pai_xu_lei_xing === lei_xing_xiang ? 'active' : ''}
                key={lei_xing_xiang}
                onClick={() => she_zhi_pai_xu_lei_xing(lei_xing_xiang)}
              >
                {lei_xing_xiang === 'hot' ? '热门' : '最新'}
              </button>
            ))}
          </div>
        </div>
        {jia_zai_zhong ? (
          <div className="empty-state">加载评论中…</div>
        ) : (
          <div style={{ marginTop: 14 }}>
            {ping_lun_jie_guo?.list.map((ping_lun_xiang) => (
              <article className="comment-item" key={ping_lun_xiang.id}>
                <div className="comment-meta">
                  <span>{ping_lun_xiang.userName}</span>
                  <span>{ping_lun_xiang.timeStr ?? ''}</span>
                </div>
                <p>{ping_lun_xiang.text}</p>
                {ping_lun_xiang.reply && ping_lun_xiang.reply.length > 0 && (
                  <button
                    className="pill-btn"
                    onClick={() =>
                      she_zhi_zhan_kai_ping_lun_id(zhan_kai_ping_lun_id === ping_lun_xiang.id ? null : ping_lun_xiang.id)
                    }
                  >
                    <ChevronDown size={14} />
                    {ping_lun_xiang.reply.length} 条回复
                  </button>
                )}
                {zhan_kai_ping_lun_id === ping_lun_xiang.id && (
                  <div className="reply-list">
                    {ping_lun_xiang.reply?.map((hui_fu_xiang) => (
                      <p key={hui_fu_xiang.id}>
                        <strong>{hui_fu_xiang.userName}</strong>：{hui_fu_xiang.text}
                      </p>
                    ))}
                  </div>
                )}
              </article>
            ))}
            {ping_lun_jie_guo?.webUrl && (
              <button
                className="btn"
                style={{ marginTop: 12 }}
                onClick={() => da_kai_wai_bu_lian_jie?.(ping_lun_jie_guo.webUrl ?? '')}
              >
                <ExternalLink size={14} /> 在原页打开
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  )
}
