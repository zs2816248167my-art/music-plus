import { Cloud, LogIn, LogOut, RefreshCw, UserPlus } from 'lucide-react'
import type { SyncConflictStrategy, SyncDomain } from '../../../../../shared/sync/types'

export interface AccountPageProps { serverUrl: string; username: string; password: string; displayName: string; loggedIn: boolean; accountName?: string; syncEnabled: boolean; strategy: SyncConflictStrategy; domains: SyncDomain[]; syncStatus: string; lastSyncAt?: number | null; onServerUrlChange: (value: string) => void; onUsernameChange: (value: string) => void; onPasswordChange: (value: string) => void; onDisplayNameChange: (value: string) => void; onLogin: () => void; onRegister: () => void; onLogout: () => void; onSync: () => void; onSyncEnabledChange: (value: boolean) => void; onStrategyChange: (value: SyncConflictStrategy) => void; onDomainsChange: (domains: SyncDomain[]) => void }
const domainOptions: Array<{ id: SyncDomain; label: string }> = [{ id: 'playlists', label: '歌单' }, { id: 'recentTracks', label: '最近播放' }, { id: 'preferences', label: '偏好与历史' }, { id: 'userApis', label: '自定义音源' }, { id: 'settings', label: '设置' }]
export default function AccountPage({ serverUrl, username, password, displayName, loggedIn, accountName, syncEnabled, strategy, domains, syncStatus, lastSyncAt, onServerUrlChange, onUsernameChange, onPasswordChange, onDisplayNameChange, onLogin, onRegister, onLogout, onSync, onSyncEnabledChange, onStrategyChange, onDomainsChange }: AccountPageProps) {
  return (
    <div className="setting-stack">
      <div className="section-head">
        <div><h1>账号与同步</h1><p>连接同步服务器，在 Windows 与安卓之间保持歌单与偏好一致。</p></div>
        <span className="pill-btn" role="status"><Cloud size={14} /> {syncStatus}</span>
      </div>
      <div className="setting-row">
        <h3>服务器</h3>
        <input className="input" aria-label="同步服务器地址" style={{ width: '100%', marginTop: 12 }} value={serverUrl} onChange={(event) => onServerUrlChange(event.target.value)} placeholder="https://your-server.example" />
      </div>
      {loggedIn ? (
        <div className="setting-row">
          <div className="section-head" style={{ marginBottom: 0 }}>
            <div><h3>{accountName ?? username}</h3><p>已登录 · {lastSyncAt ? `上次同步 ${new Date(lastSyncAt).toLocaleString()}` : '尚未同步'}</p></div>
            <button type="button" className="btn" onClick={onLogout}><LogOut size={14} /> 登出</button>
          </div>
        </div>
      ) : (
        <div className="setting-row">
          <h3>登录或注册</h3>
          <div className="account-form-grid">
            <label>用户名<input className="input" autoComplete="username" value={username} placeholder="输入用户名" onChange={(event) => onUsernameChange(event.target.value)} /></label>
            <label>密码<input className="input" type="password" autoComplete="current-password" value={password} placeholder="输入密码" onChange={(event) => onPasswordChange(event.target.value)} /></label>
            <label>显示名称<input className="input" autoComplete="nickname" value={displayName} placeholder="注册时填写" onChange={(event) => onDisplayNameChange(event.target.value)} /></label>
          </div>
          <div className="toolbar setting-controls">
            <button type="button" className="btn primary" onClick={onLogin}><LogIn size={14} /> 登录</button>
            <button type="button" className="btn" onClick={onRegister}><UserPlus size={14} /> 注册</button>
          </div>
        </div>
      )}
      <div className="setting-row">
        <div className="section-head">
          <div><h3>同步域与冲突策略</h3><p>选择需要同步的数据范围。</p></div>
          <label className="pill-btn"><input type="checkbox" checked={syncEnabled} onChange={(event) => onSyncEnabledChange(event.target.checked)} /> 开启同步</label>
        </div>
        <div className="sync-domain-grid">
          {domainOptions.map((item) => <label className="pill-btn" key={item.id}><input type="checkbox" checked={domains.includes(item.id)} onChange={(event) => onDomainsChange(event.target.checked ? [...domains, item.id] : domains.filter((domain) => domain !== item.id))} /> {item.label}</label>)}
        </div>
        <div className="toolbar setting-controls" style={{ alignItems: 'flex-end' }}>
          <label className="sync-strategy">冲突处理策略
            <select className="input" value={strategy} onChange={(event) => onStrategyChange(event.target.value as SyncConflictStrategy)}>
              <option value="merge">自动合并</option><option value="cloud">云端覆盖本地</option><option value="local">本地覆盖云端</option>
            </select>
          </label>
          <button type="button" className="btn primary" disabled={!loggedIn || !syncEnabled} onClick={onSync}><RefreshCw size={14} /> 立即双向同步</button>
        </div>
      </div>
    </div>
  )
}
