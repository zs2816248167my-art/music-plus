import { Cloud, LogIn, LogOut, RefreshCw, UserPlus } from 'lucide-react'
import type { SyncConflictStrategy, SyncDomain } from '../../../../../shared/sync/types'

export interface AccountPageProps {
  serverUrl: string
  username: string
  password: string
  displayName: string
  loggedIn: boolean
  accountName?: string
  syncEnabled: boolean
  strategy: SyncConflictStrategy
  domains: SyncDomain[]
  syncStatus: string
  lastSyncAt?: number | null
  onServerUrlChange: (value: string) => void
  onUsernameChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onDisplayNameChange: (value: string) => void
  onLogin: () => void
  onRegister: () => void
  onLogout: () => void
  onSync: () => void
  onSyncEnabledChange: (value: boolean) => void
  onStrategyChange: (value: SyncConflictStrategy) => void
  onDomainsChange: (domains: SyncDomain[]) => void
}

const tong_bu_yu_xuan_xiang: Array<{ bian_shi: SyncDomain; biao_qian: string }> = [
  { bian_shi: 'playlists', biao_qian: '歌单' },
  { bian_shi: 'recentTracks', biao_qian: '最近播放' },
  { bian_shi: 'preferences', biao_qian: '偏好与历史' },
  { bian_shi: 'userApis', biao_qian: '自定义音源' },
  { bian_shi: 'settings', biao_qian: '设置' },
]

export default function AccountPage({
  serverUrl: fu_wu_qi_di_zhi,
  username: yong_hu_ming,
  password: mi_ma,
  displayName: xian_shi_ming_cheng,
  loggedIn: yi_deng_lu,
  accountName: zhang_hao_ming_cheng,
  syncEnabled: yi_qi_yong_tong_bu,
  strategy: chong_tu_ce_lve,
  domains: tong_bu_yu_lie_biao,
  syncStatus: tong_bu_zhuang_tai,
  lastSyncAt: shang_ci_tong_bu_shi_jian,
  onServerUrlChange: bian_geng_fu_wu_qi_di_zhi,
  onUsernameChange: bian_geng_yong_hu_ming,
  onPasswordChange: bian_geng_mi_ma,
  onDisplayNameChange: bian_geng_xian_shi_ming_cheng,
  onLogin: chu_fa_deng_lu,
  onRegister: chu_fa_zhu_ce,
  onLogout: chu_fa_deng_chu,
  onSync: chu_fa_tong_bu,
  onSyncEnabledChange: bian_geng_tong_bu_kai_guan,
  onStrategyChange: bian_geng_chong_tu_ce_lve,
  onDomainsChange: bian_geng_tong_bu_yu,
}: AccountPageProps) {
  return (
    <div className="setting-stack">
      <div className="section-head">
        <div>
          <h1>账号与同步</h1>
          <p>连接同步服务器，在 Windows 与安卓之间保持歌单与偏好一致。</p>
        </div>
        <span className="pill-btn" role="status">
          <Cloud size={14} /> {tong_bu_zhuang_tai}
        </span>
      </div>
      <div className="setting-row">
        <h3>服务器</h3>
        <input
          className="input"
          aria-label="同步服务器地址"
          style={{ width: '100%', marginTop: 12 }}
          value={fu_wu_qi_di_zhi}
          onChange={(shi_jian) => bian_geng_fu_wu_qi_di_zhi(shi_jian.target.value)}
          placeholder="https://your-server.example"
        />
      </div>
      {yi_deng_lu ? (
        <div className="setting-row">
          <div className="section-head" style={{ marginBottom: 0 }}>
            <div>
              <h3>{zhang_hao_ming_cheng ?? yong_hu_ming}</h3>
              <p>
                已登录 · {shang_ci_tong_bu_shi_jian ? `上次同步 ${new Date(shang_ci_tong_bu_shi_jian).toLocaleString()}` : '尚未同步'}
              </p>
            </div>
            <button type="button" className="btn" onClick={chu_fa_deng_chu}>
              <LogOut size={14} /> 登出
            </button>
          </div>
        </div>
      ) : (
        <div className="setting-row">
          <h3>登录或注册</h3>
          <div className="account-form-grid">
            <label>
              用户名
              <input
                className="input"
                autoComplete="username"
                value={yong_hu_ming}
                placeholder="输入用户名"
                onChange={(shi_jian) => bian_geng_yong_hu_ming(shi_jian.target.value)}
              />
            </label>
            <label>
              密码
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                value={mi_ma}
                placeholder="输入密码"
                onChange={(shi_jian) => bian_geng_mi_ma(shi_jian.target.value)}
              />
            </label>
            <label>
              显示名称
              <input
                className="input"
                autoComplete="nickname"
                value={xian_shi_ming_cheng}
                placeholder="注册时填写"
                onChange={(shi_jian) => bian_geng_xian_shi_ming_cheng(shi_jian.target.value)}
              />
            </label>
          </div>
          <div className="toolbar setting-controls">
            <button type="button" className="btn primary" onClick={chu_fa_deng_lu}>
              <LogIn size={14} /> 登录
            </button>
            <button type="button" className="btn" onClick={chu_fa_zhu_ce}>
              <UserPlus size={14} /> 注册
            </button>
          </div>
        </div>
      )}
      <div className="setting-row">
        <div className="section-head">
          <div>
            <h3>同步域与冲突策略</h3>
            <p>选择需要同步的数据范围。</p>
          </div>
          <label className="pill-btn">
            <input
              type="checkbox"
              checked={yi_qi_yong_tong_bu}
              onChange={(shi_jian) => bian_geng_tong_bu_kai_guan(shi_jian.target.checked)}
            />{' '}
            开启同步
          </label>
        </div>
        <div className="sync-domain-grid">
          {tong_bu_yu_xuan_xiang.map((xuan_xiang) => (
            <label className="pill-btn" key={xuan_xiang.bian_shi}>
              <input
                type="checkbox"
                checked={tong_bu_yu_lie_biao.includes(xuan_xiang.bian_shi)}
                onChange={(shi_jian) =>
                  bian_geng_tong_bu_yu(
                    shi_jian.target.checked
                      ? [...tong_bu_yu_lie_biao, xuan_xiang.bian_shi]
                      : tong_bu_yu_lie_biao.filter((tong_bu_yu) => tong_bu_yu !== xuan_xiang.bian_shi),
                  )
                }
              />{' '}
              {xuan_xiang.biao_qian}
            </label>
          ))}
        </div>
        <div className="toolbar setting-controls" style={{ alignItems: 'flex-end' }}>
          <label className="sync-strategy">
            冲突处理策略
            <select
              className="input"
              value={chong_tu_ce_lve}
              onChange={(shi_jian) => bian_geng_chong_tu_ce_lve(shi_jian.target.value as SyncConflictStrategy)}
            >
              <option value="merge">自动合并</option>
              <option value="cloud">云端覆盖本地</option>
              <option value="local">本地覆盖云端</option>
            </select>
          </label>
          <button type="button" className="btn primary" disabled={!yi_deng_lu || !yi_qi_yong_tong_bu} onClick={chu_fa_tong_bu}>
            <RefreshCw size={14} /> 立即双向同步
          </button>
        </div>
      </div>
    </div>
  )
}
