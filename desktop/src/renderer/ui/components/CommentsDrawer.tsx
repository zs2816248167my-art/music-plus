import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ExternalLink, MessageCircle, RefreshCw, Search, ThumbsUp, X } from 'lucide-react'
import type { CommentItem, CommentPageResult, Track } from '../../../shared/ipcTypes'

export interface CommentsDrawerProps {
  open: boolean
  track: Track | null
  result?: CommentPageResult | null
  loading?: boolean
  error?: string | null
  onClose: () => void
  onLoad: (options: { source: 'wy' | 'tx'; type: 'hot' | 'new'; page: number; refresh?: boolean }) => void
  onOpenExternal?: (url: string) => void
}

const shai_xuan_ping_lun = (lie_biao: CommentItem[], guan_jian_ci: string): CommentItem[] => {
  const sou_suo_ci = guan_jian_ci.trim().toLowerCase()
  if (!sou_suo_ci) return lie_biao
  return lie_biao.filter((ping_lun_xiang) => {
    if (ping_lun_xiang.text.toLowerCase().includes(sou_suo_ci)) return true
    if (ping_lun_xiang.userName.toLowerCase().includes(sou_suo_ci)) return true
    if (ping_lun_xiang.reply?.some((hui_fu) =>
      hui_fu.text.toLowerCase().includes(sou_suo_ci) || hui_fu.userName.toLowerCase().includes(sou_suo_ci),
    )) return true
    return false
  })
}

export default function CommentsDrawer({
  open: shi_fou_da_kai,
  track: dang_qian_qu_mu,
  result: ping_lun_jie_guo,
  loading: jia_zai_zhong = false,
  error: cuo_wu_wen_an = null,
  onClose: guan_bi_chou_ti,
  onLoad: jia_zai_ping_lun,
  onOpenExternal: da_kai_wai_bu_lian_jie,
}: CommentsDrawerProps) {
  const qu_mu_jian = dang_qian_qu_mu ? `${dang_qian_qu_mu.source}:${dang_qian_qu_mu.id}` : ''
  const mo_ren_ping_tai: 'wy' | 'tx' = dang_qian_qu_mu?.source === 'tx' ? 'tx' : 'wy'
  const [ping_lun_ping_tai, she_zhi_ping_lun_ping_tai] = useState<'wy' | 'tx'>(mo_ren_ping_tai)
  const [pai_xu_lei_xing, she_zhi_pai_xu_lei_xing] = useState<'hot' | 'new'>('hot')
  const [sou_suo_guan_jian_ci, she_zhi_sou_suo_guan_jian_ci] = useState('')
  const [zhan_kai_ping_lun_biao_shi, she_zhi_zhan_kai_ping_lun_biao_shi] = useState<string | null>(null)
  const jia_zai_hui_diao_yin_yong = useRef(jia_zai_ping_lun)
  const shang_ci_qu_mu_jian_yin_yong = useRef('')

  useEffect(() => {
    jia_zai_hui_diao_yin_yong.current = jia_zai_ping_lun
  }, [jia_zai_ping_lun])

  useEffect(() => {
    if (!shi_fou_da_kai || !qu_mu_jian) {
      shang_ci_qu_mu_jian_yin_yong.current = ''
      return
    }
    let mu_biao_ping_tai = ping_lun_ping_tai
    if (shang_ci_qu_mu_jian_yin_yong.current !== qu_mu_jian) {
      shang_ci_qu_mu_jian_yin_yong.current = qu_mu_jian
      mu_biao_ping_tai = mo_ren_ping_tai
      she_zhi_sou_suo_guan_jian_ci('')
      she_zhi_zhan_kai_ping_lun_biao_shi(null)
      if (ping_lun_ping_tai !== mo_ren_ping_tai) {
        she_zhi_ping_lun_ping_tai(mo_ren_ping_tai)
        return
      }
    }
    jia_zai_hui_diao_yin_yong.current({ source: mu_biao_ping_tai, type: pai_xu_lei_xing, page: 1 })
  }, [shi_fou_da_kai, qu_mu_jian, mo_ren_ping_tai, ping_lun_ping_tai, pai_xu_lei_xing])

  const quan_bu_ping_lun = ping_lun_jie_guo?.list ?? []
  const zhan_shi_ping_lun = useMemo(
    () => shai_xuan_ping_lun(quan_bu_ping_lun, sou_suo_guan_jian_ci),
    [quan_bu_ping_lun, sou_suo_guan_jian_ci],
  )
  const you_sou_suo_ci = sou_suo_guan_jian_ci.trim().length > 0
  const ling_yi_ping_tai: 'wy' | 'tx' = ping_lun_ping_tai === 'wy' ? 'tx' : 'wy'
  const ling_yi_ping_tai_ming = ling_yi_ping_tai === 'wy' ? '网易云' : 'QQ 音乐'
  const ke_jia_zai_geng_duo = Boolean(ping_lun_jie_guo?.hasMore) && !jia_zai_zhong
  const dang_qian_ye_ma = ping_lun_jie_guo?.page ?? 1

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
            {ping_lun_jie_guo && ping_lun_jie_guo.total > 0 ? <span className="comment-count-badge">{ping_lun_jie_guo.total}</span> : null}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              className="icon-btn"
              aria-label="刷新评论"
              title="刷新评论"
              disabled={jia_zai_zhong}
              onClick={() => jia_zai_hui_diao_yin_yong.current({ source: ping_lun_ping_tai, type: pai_xu_lei_xing, page: 1, refresh: true })}
            >
              <RefreshCw size={15} />
            </button>
            <button className="icon-btn" aria-label="关闭" onClick={guan_bi_chou_ti}>
              <X size={16} />
            </button>
          </div>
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
        <div className="comment-search-box">
          <Search size={14} className="comment-search-icon" />
          <input
            type="text"
            value={sou_suo_guan_jian_ci}
            onChange={(shi_jian) => she_zhi_sou_suo_guan_jian_ci(shi_jian.target.value)}
            placeholder="搜索已加载评论内容或用户名…"
            aria-label="搜索评论"
          />
          {you_sou_suo_ci && (
            <button
              type="button"
              className="icon-btn"
              aria-label="清空搜索"
              onClick={() => she_zhi_sou_suo_guan_jian_ci('')}
            >
              <X size={13} />
            </button>
          )}
        </div>
        {ping_lun_jie_guo?.matchedTrack && (
          <div className="comment-matched-tip">
            已匹配：{ping_lun_jie_guo.matchedTrack.name} · {ping_lun_jie_guo.matchedTrack.singer}
          </div>
        )}
        {you_sou_suo_ci && quan_bu_ping_lun.length > 0 && (
          <div className="comment-matched-tip">
            在已加载的 {quan_bu_ping_lun.length} 条评论中匹配到 {zhan_shi_ping_lun.length} 条
          </div>
        )}
        {jia_zai_zhong && quan_bu_ping_lun.length === 0 ? (
          <div className="empty-state">正在加载评论…</div>
        ) : cuo_wu_wen_an && quan_bu_ping_lun.length === 0 ? (
          <div className="empty-state comment-empty-actions">
            <p>{cuo_wu_wen_an}</p>
            <div className="comment-action-row">
              <button
                className="btn"
                onClick={() => jia_zai_hui_diao_yin_yong.current({ source: ping_lun_ping_tai, type: pai_xu_lei_xing, page: 1, refresh: true })}
              >
                重试
              </button>
              <button
                className="btn"
                onClick={() => she_zhi_ping_lun_ping_tai(ling_yi_ping_tai)}
              >
                切到{ling_yi_ping_tai_ming}
              </button>
            </div>
          </div>
        ) : zhan_shi_ping_lun.length === 0 ? (
          <div className="empty-state comment-empty-actions">
            <p>{you_sou_suo_ci ? '未搜索到匹配的评论，可尝试加载更多评论或换个关键词' : '暂无公开评论'}</p>
            <div className="comment-action-row">
              {you_sou_suo_ci ? (
                <button className="btn" onClick={() => she_zhi_sou_suo_guan_jian_ci('')}>清空筛选</button>
              ) : (
                <button className="btn" onClick={() => she_zhi_ping_lun_ping_tai(ling_yi_ping_tai)}>查看{ling_yi_ping_tai_ming}评论</button>
              )}
              {ke_jia_zai_geng_duo && (
                <button
                  className="btn"
                  onClick={() => jia_zai_hui_diao_yin_yong.current({ source: ping_lun_ping_tai, type: pai_xu_lei_xing, page: dang_qian_ye_ma + 1 })}
                >
                  加载更多
                </button>
              )}
            </div>
          </div>
        ) : (
          <div style={{ marginTop: 14 }}>
            {zhan_shi_ping_lun.map((ping_lun_xiang) => (
              <article className="comment-item" key={ping_lun_xiang.id}>
                <div className="comment-meta">
                  <span className="comment-user">{ping_lun_xiang.userName}</span>
                  <span className="comment-right-meta">
                    {ping_lun_xiang.likedCount != null && ping_lun_xiang.likedCount > 0 && (
                      <span className="comment-likes">
                        <ThumbsUp size={11} /> {ping_lun_xiang.likedCount}
                      </span>
                    )}
                    <span>{ping_lun_xiang.timeStr ?? ''}</span>
                  </span>
                </div>
                <p>{ping_lun_xiang.text}</p>
                {ping_lun_xiang.reply && ping_lun_xiang.reply.length > 0 && (
                  <button
                    className="pill-btn"
                    onClick={() =>
                      she_zhi_zhan_kai_ping_lun_biao_shi(zhan_kai_ping_lun_biao_shi === ping_lun_xiang.id ? null : ping_lun_xiang.id)
                    }
                  >
                    <ChevronDown size={14} />
                    {ping_lun_xiang.reply.length} 条回复
                  </button>
                )}
                {zhan_kai_ping_lun_biao_shi === ping_lun_xiang.id && (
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
            <div className="comment-footer-actions">
              {ke_jia_zai_geng_duo && (
                <button
                  className="btn"
                  onClick={() => jia_zai_hui_diao_yin_yong.current({ source: ping_lun_ping_tai, type: pai_xu_lei_xing, page: dang_qian_ye_ma + 1 })}
                >
                  加载更多评论
                </button>
              )}
              {jia_zai_zhong && quan_bu_ping_lun.length > 0 && <span className="comment-loading-more">正在加载更多…</span>}
              {ping_lun_jie_guo?.webUrl && (
                <button
                  className="btn"
                  onClick={() => da_kai_wai_bu_lian_jie?.(ping_lun_jie_guo.webUrl ?? '')}
                >
                  <ExternalLink size={14} /> 在原页打开
                </button>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
