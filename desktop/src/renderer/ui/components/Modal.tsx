import { useEffect, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'

export interface ModalProps {
  open: boolean
  title: string
  description?: string
  input?: { value?: string; placeholder?: string; label?: string }
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  children?: ReactNode
  actions?: ReactNode
  onClose: () => void
  onConfirm?: (value?: string) => void | Promise<void>
}

export default function Modal({
  open: shi_fou_da_kai,
  title: dan_chuang_biao_ti,
  description: miao_shu_wen_an,
  input: shu_ru_pei_zhi,
  confirmLabel: que_ren_wen_an = '确认',
  cancelLabel: qu_xiao_wen_an = '取消',
  danger: wei_xian_cao_zuo,
  children: zi_jie_dian,
  actions: zi_ding_yi_dong_zuo_lan,
  onClose: guan_bi_dan_chuang,
  onConfirm: que_ren_hui_diao,
}: ModalProps) {
  const [shu_ru_zhi, she_zhi_shu_ru_zhi] = useState(shu_ru_pei_zhi?.value ?? '')
  useEffect(() => {
    if (shi_fou_da_kai) she_zhi_shu_ru_zhi(shu_ru_pei_zhi?.value ?? '')
  }, [shi_fou_da_kai, shu_ru_pei_zhi?.value])

  useEffect(() => {
    if (!shi_fou_da_kai) return
    const chu_li_an_jian = (shi_jian: KeyboardEvent) => {
      if (shi_jian.key === 'Escape') guan_bi_dan_chuang()
      if (
        shi_jian.key === 'Enter' &&
        que_ren_hui_diao &&
        (!shu_ru_pei_zhi || (shi_jian.target as HTMLElement)?.tagName !== 'TEXTAREA')
      ) {
        shi_jian.preventDefault()
        void que_ren_hui_diao(shu_ru_pei_zhi ? shu_ru_zhi : undefined)
      }
    }
    window.addEventListener('keydown', chu_li_an_jian)
    return () => window.removeEventListener('keydown', chu_li_an_jian)
  }, [shi_fou_da_kai, shu_ru_pei_zhi, guan_bi_dan_chuang, que_ren_hui_diao, shu_ru_zhi])

  if (!shi_fou_da_kai) return null

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(shi_jian) => {
        if (shi_jian.target === shi_jian.currentTarget) guan_bi_dan_chuang()
      }}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Auralis · 星聆</span>
            <h2 id="modal-title">{dan_chuang_biao_ti}</h2>
          </div>
          <button className="icon-btn" aria-label="关闭" onClick={guan_bi_dan_chuang}>
            <X size={18} />
          </button>
        </div>
        {miao_shu_wen_an && <p className="muted">{miao_shu_wen_an}</p>}
        {shu_ru_pei_zhi && (
          <label style={{ display: 'grid', gap: 6, marginTop: 10 }}>
            <span className="muted">{shu_ru_pei_zhi.label ?? '名称'}</span>
            <input
              autoFocus
              className="input"
              value={shu_ru_zhi}
              placeholder={shu_ru_pei_zhi.placeholder}
              onChange={(shi_jian) => she_zhi_shu_ru_zhi(shi_jian.target.value)}
            />
          </label>
        )}
        {zi_jie_dian}
        {zi_ding_yi_dong_zuo_lan ? (
          <div className="modal-actions">{zi_ding_yi_dong_zuo_lan}</div>
        ) : que_ren_hui_diao ? (
          <div className="modal-actions">
            <button className="btn" onClick={guan_bi_dan_chuang}>
              {qu_xiao_wen_an}
            </button>
            <button
              className={`btn ${wei_xian_cao_zuo ? 'primary' : 'primary'}`}
              onClick={() => void que_ren_hui_diao(shu_ru_pei_zhi ? shu_ru_zhi : undefined)}
            >
              {que_ren_wen_an}
            </button>
          </div>
        ) : null}
      </section>
    </div>
  )
}
