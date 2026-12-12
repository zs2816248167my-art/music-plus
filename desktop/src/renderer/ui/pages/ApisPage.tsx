import { Check, Code2, FlaskConical, Power, Trash2, Upload } from 'lucide-react'
import type { UserApiRecord } from '../../../shared/ipcTypes'
import SourceStatusBadge from '../components/SourceStatusBadge'
import StateView from '../components/StateView'

export interface ApisPageProps { apis: UserApiRecord[]; selectedApiId?: string | null; testingApiId?: string | null; onImportFile?: () => void; onPasteCode?: () => void; onSelect: (api: UserApiRecord) => void; onToggle: (api: UserApiRecord, enabled: boolean) => void; onTest: (api: UserApiRecord) => void; onRemove: (api: UserApiRecord) => void }
export default function ApisPage({ apis, selectedApiId, testingApiId, onImportFile, onPasteCode, onSelect, onToggle, onTest, onRemove }: ApisPageProps) {
  return (
    <div>
      <div className="section-head">
        <div><h1>自定义音源</h1><p>管理内置与外部 LX 音源，切换默认主源并测试连通性。</p></div>
        <div className="toolbar">
          <button type="button" className="btn" disabled={!onPasteCode} onClick={onPasteCode}><Code2 size={14} /> 粘贴代码</button>
          <button type="button" className="btn primary" disabled={!onImportFile} onClick={onImportFile}><Upload size={14} /> 导入脚本</button>
        </div>
      </div>
      {apis.length ? (
        <div className="api-list">
          {apis.map((api) => (
            <article className="setting-row api-card" data-selected={selectedApiId === api.id} key={api.id}>
              <div className="section-head">
                <div><h3>{api.name}</h3><p>{api.description ?? '未提供描述'} · {api.version ?? '未声明版本'}</p></div>
                <span className="tag">{api.builtin ? '内置' : '自定义'}</span>
              </div>
              <SourceStatusBadge api={api} />
              <div className="toolbar" style={{ marginTop: 12 }}>
                <label className="pill-btn"><input type="checkbox" checked={api.enabled !== false} onChange={(event) => onToggle(api, event.target.checked)} /><Power size={14} /> 启用</label>
                <button type="button" className={`btn ${selectedApiId === api.id ? 'active' : ''}`} data-selected={selectedApiId === api.id} onClick={() => onSelect(api)}><Check size={14} />{selectedApiId === api.id ? '默认主源' : '设为主源'}</button>
                <button type="button" className="btn" disabled={testingApiId === api.id} onClick={() => onTest(api)}><FlaskConical size={14} />{testingApiId === api.id ? '测试中…' : '连通测试'}</button>
                {!api.builtin && <button type="button" className="btn" onClick={() => onRemove(api)}><Trash2 size={14} /> 删除</button>}
              </div>
            </article>
          ))}
        </div>
      ) : <StateView title="还没有音源" description="导入 LX 脚本后即可开始测试。" />}
    </div>
  )
}
