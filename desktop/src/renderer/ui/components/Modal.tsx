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
  open,
  title,
  description,
  input,
  confirmLabel = '确认',
  cancelLabel = '取消',
  danger,
  children,
  actions,
  onClose,
  onConfirm,
}: ModalProps) {
  const [value, setValue] = useState(input?.value ?? '')
  useEffect(() => {
    if (open) setValue(input?.value ?? '')
  }, [open, input?.value])

  useEffect(() => {
    if (!open) return
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Enter' && onConfirm && (!input || (event.target as HTMLElement)?.tagName !== 'TEXTAREA')) {
        event.preventDefault()
        void onConfirm(input ? value : undefined)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, input, onClose, onConfirm, value])

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head">
          <div>
            <span className="eyebrow">MUSIC++</span>
            <h2 id="modal-title">{title}</h2>
          </div>
          <button className="icon-btn" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {description && <p className="muted">{description}</p>}
        {input && (
          <label style={{ display: 'grid', gap: 6, marginTop: 10 }}>
            <span className="muted">{input.label ?? '名称'}</span>
            <input autoFocus className="input" value={value} placeholder={input.placeholder} onChange={(event) => setValue(event.target.value)} />
          </label>
        )}
        {children}
        {actions ? (
          <div className="modal-actions">{actions}</div>
        ) : onConfirm ? (
          <div className="modal-actions">
            <button className="btn" onClick={onClose}>{cancelLabel}</button>
            <button className={`btn ${danger ? 'primary' : 'primary'}`} onClick={() => void onConfirm(input ? value : undefined)}>{confirmLabel}</button>
          </div>
        ) : null}
      </section>
    </div>
  )
}
