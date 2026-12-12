import { AlertCircle, CloudOff, SearchX } from 'lucide-react'

export type StateViewKind = 'empty' | 'error' | 'search'
export interface StateViewProps { kind?: StateViewKind; title?: string; description?: string; retryLabel?: string; switchLabel?: string; onRetry?: () => void; onSwitchSource?: () => void }
export default function StateView({ kind = 'empty', title, description, retryLabel = '重试', switchLabel = '切换其他平台试试', onRetry, onSwitchSource }: StateViewProps) {
  const Icon = kind === 'error' ? CloudOff : kind === 'search' ? SearchX : AlertCircle
  const defaultTitle = kind === 'error' ? '暂时无法连接音源' : kind === 'search' ? '没有找到相关内容' : '这里还没有内容'
  return <div className="empty-state"><Icon size={30} color="var(--accent)" /><strong>{title ?? defaultTitle}</strong><span>{description ?? (kind === 'error' ? '请检查网络或稍后再试' : kind === 'search' ? '换个关键词或尝试其他平台' : '完成一次播放或导入后，内容会显示在这里')}</span><div className="toolbar">{kind === 'error' && onRetry && <button className="btn primary" onClick={onRetry}>{retryLabel}</button>}{kind === 'search' && onSwitchSource && <button className="btn" onClick={onSwitchSource}>{switchLabel}</button>}</div></div>
}
