import { AlertCircle, CloudOff, SearchX } from 'lucide-react'

export type StateViewKind = 'empty' | 'error' | 'search'
export interface StateViewProps { kind?: StateViewKind; title?: string; description?: string; retryLabel?: string; switchLabel?: string; onRetry?: () => void; onSwitchSource?: () => void }
export default function StateView({ kind: lei_xing = 'empty', title: biao_ti, description: miao_shu, retryLabel: chong_shi_wen_an = '重试', switchLabel: qie_huan_wen_an = '切换其他平台试试', onRetry: chong_shi, onSwitchSource: qie_huan_yin_yuan }: StateViewProps) {
  const TuBiao = lei_xing === 'error' ? CloudOff : lei_xing === 'search' ? SearchX : AlertCircle
  const mo_ren_biao_ti = lei_xing === 'error' ? '暂时无法连接音源' : lei_xing === 'search' ? '没有找到相关内容' : '这里还没有内容'
  return <div className="empty-state"><TuBiao size={30} color="var(--accent)" /><strong>{biao_ti ?? mo_ren_biao_ti}</strong><span>{miao_shu ?? (lei_xing === 'error' ? '请检查网络或稍后再试' : lei_xing === 'search' ? '换个关键词或尝试其他平台' : '完成一次播放或导入后，内容会显示在这里')}</span><div className="toolbar">{lei_xing === 'error' && chong_shi && <button className="btn primary" onClick={chong_shi}>{chong_shi_wen_an}</button>}{lei_xing === 'search' && qie_huan_yin_yuan && <button className="btn" onClick={qie_huan_yin_yuan}>{qie_huan_wen_an}</button>}</div></div>
}
