import { useEffect } from 'react'
import { CheckCircle2, Info, XCircle, X } from 'lucide-react'

export type ToastKind = 'success' | 'info' | 'error'
export interface ToastItem { id: string; message: string; kind?: ToastKind; duration?: number }
export interface ToastProps { items: ToastItem[]; onDismiss: (id: string) => void }

export default function Toast({ items: ti_shi_lie_biao, onDismiss: guan_bi_ti_shi }: ToastProps) {
  useEffect(() => { const ding_shi_qi_lie_biao = ti_shi_lie_biao.map((ti_shi_xiang) => window.setTimeout(() => guan_bi_ti_shi(ti_shi_xiang.id), ti_shi_xiang.duration ?? 2600)); return () => ding_shi_qi_lie_biao.forEach((ding_shi_qi) => window.clearTimeout(ding_shi_qi)) }, [ti_shi_lie_biao, guan_bi_ti_shi])
  return <div className="toast-stack" aria-live="polite">{ti_shi_lie_biao.map((ti_shi_xiang) => { const TuBiao = ti_shi_xiang.kind === 'success' ? CheckCircle2 : ti_shi_xiang.kind === 'error' ? XCircle : Info; return <div className={`toast-item ${ti_shi_xiang.kind ?? 'info'}`} key={ti_shi_xiang.id}><TuBiao size={16} /><span>{ti_shi_xiang.message}</span><button className="icon-btn" aria-label="关闭提示" onClick={() => guan_bi_ti_shi(ti_shi_xiang.id)}><X size={14} /></button></div> })}</div>
}
