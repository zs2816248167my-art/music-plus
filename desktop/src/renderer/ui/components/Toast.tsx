import { useEffect } from 'react'
import { CheckCircle2, Info, XCircle, X } from 'lucide-react'

export type ToastKind = 'success' | 'info' | 'error'
export interface ToastItem { id: string; message: string; kind?: ToastKind; duration?: number }
export interface ToastProps { items: ToastItem[]; onDismiss: (id: string) => void }

export default function Toast({ items, onDismiss }: ToastProps) {
  useEffect(() => { const timers = items.map((item) => window.setTimeout(() => onDismiss(item.id), item.duration ?? 2600)); return () => timers.forEach((timer) => window.clearTimeout(timer)) }, [items, onDismiss])
  return <div className="toast-stack" aria-live="polite">{items.map((item) => { const Icon = item.kind === 'success' ? CheckCircle2 : item.kind === 'error' ? XCircle : Info; return <div className={`toast-item ${item.kind ?? 'info'}`} key={item.id}><Icon size={16} /><span>{item.message}</span><button className="icon-btn" aria-label="关闭提示" onClick={() => onDismiss(item.id)}><X size={14} /></button></div> })}</div>
}
