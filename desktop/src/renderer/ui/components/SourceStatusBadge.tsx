import type { UserApiRecord } from '../../../shared/ipcTypes'
import { qualityNames, sourceName } from '../utils'

export default function SourceStatusBadge({ api }: { api: UserApiRecord }) {
  const status = api.runtime?.status ?? 'idle'
  const label = status === 'ready' ? '就绪' : status === 'initing' ? '初始化中' : status === 'error' ? `异常${api.runtime?.message ? `：${api.runtime.message}` : ''}` : '未初始化'
  const capabilities = Object.entries(api.runtime?.sources ?? {})
  return <div className="api-meta"><span className={`status-badge ${status}`}>{label}</span><span>{api.builtin ? '内置' : '自定义'}</span>{capabilities.length > 0 && <span>{capabilities.map(([source, capability]) => `${sourceName(source)} · ${qualityNames(capability.qualitys)}`).join('；')}</span>}</div>
}
