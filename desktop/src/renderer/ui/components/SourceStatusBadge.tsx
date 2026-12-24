import type { UserApiRecord } from '../../../shared/ipcTypes'
import { qualityNames, sourceName } from '../utils'

export default function SourceStatusBadge({ api: yin_yuan }: { api: UserApiRecord }) {
  const zhuang_tai = yin_yuan.runtime?.status ?? 'idle'
  const wen_an = zhuang_tai === 'ready' ? '就绪' : zhuang_tai === 'initing' ? '初始化中' : zhuang_tai === 'error' ? `异常${yin_yuan.runtime?.message ? `：${yin_yuan.runtime.message}` : ''}` : '未初始化'
  const zhi_chi_neng_li = Object.entries(yin_yuan.runtime?.sources ?? {})
  return <div className="api-meta"><span className={`status-badge ${zhuang_tai}`}>{wen_an}</span><span>{yin_yuan.builtin ? '内置' : '自定义'}</span>{zhi_chi_neng_li.length > 0 && <span>{zhi_chi_neng_li.map(([lai_yuan, neng_li]) => `${sourceName(lai_yuan)} · ${qualityNames(neng_li.qualitys)}`).join('；')}</span>}</div>
}
