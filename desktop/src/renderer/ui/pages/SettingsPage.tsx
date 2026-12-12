import { Download, FolderOpen, Keyboard, Moon, Palette, Save, Sun } from 'lucide-react'
import type { AudioQuality, DesktopSetting, ShortcutStatus } from '../../../shared/ipcTypes'

export interface SettingsPageProps { theme: 'light' | 'midnight' | 'aurora' | 'vinyl' | string; fontSize: number; setting: DesktopSetting; shortcuts: ShortcutStatus; version: string; onThemeChange: (theme: 'light' | 'midnight' | 'aurora' | 'vinyl') => void; onFontSizeChange: (size: number) => void; onQualityChange: (quality: AudioQuality) => void; onPatchSetting: (values: Partial<DesktopSetting>) => void; onSelectDownloadDir?: () => void; onExportBackup?: () => void; onImportBackup?: () => void }
const themes: Array<{ id: 'light' | 'midnight' | 'aurora' | 'vinyl'; label: string; icon: typeof Sun; background: string; accent: string }> = [
  { id: 'light', label: '浅灰绯红', icon: Sun, background: '#f5f6f8', accent: '#ec4141' },
  { id: 'midnight', label: '深邃暗黑', icon: Moon, background: '#111217', accent: '#ec4141' },
  { id: 'aurora', label: '极光蓝', icon: Palette, background: '#0a151b', accent: '#56c7de' },
  { id: 'vinyl', label: '暖金黑胶', icon: Palette, background: '#17130f', accent: '#d7ae62' },
]

export default function SettingsPage({ theme, fontSize, setting, shortcuts, version, onThemeChange, onFontSizeChange, onQualityChange, onPatchSetting, onSelectDownloadDir, onExportBackup, onImportBackup }: SettingsPageProps) {
  return (
    <div className="setting-stack">
      <div className="section-head">
        <div><h1>设置</h1><p>调整界面、播放与本地数据策略。</p></div>
        <span className="muted">MUSIC++ {version}</span>
      </div>
      <div className="setting-row">
        <h3>外观与主题</h3>
        <div className="theme-grid">
          {themes.map((item) => {
            const Icon = item.icon
            return (
              <button type="button" className="theme-card" data-selected={theme === item.id} aria-pressed={theme === item.id} key={item.id} onClick={() => onThemeChange(item.id)}>
                <span className="theme-preview" style={{ background: item.background }} aria-hidden="true"><span style={{ background: item.accent }} /><Icon size={22} color={item.accent} /></span>
                <span className="theme-card-name">{item.label}</span>
              </button>
            )
          })}
        </div>
        <div className="toolbar setting-controls">
          <label className="pill-btn">字号<input type="range" min={13} max={20} value={fontSize} onChange={(event) => onFontSizeChange(Number(event.target.value))} /><span>{fontSize}px</span></label>
        </div>
      </div>
      <div className="setting-row">
        <h3>播放与交互</h3>
        <div className="toolbar setting-controls">
          <label className="pill-btn">默认音质<select className="add-select" value={setting.playQuality} onChange={(event) => onQualityChange(event.target.value as AudioQuality)}><option value="128k">128k</option><option value="320k">320k</option><option value="flac">FLAC</option><option value="flac24bit">FLAC 24bit</option></select></label>
          <label className="pill-btn"><input type="checkbox" checked={setting.autoSwitchSource} onChange={(event) => onPatchSetting({ autoSwitchSource: event.target.checked })} /> 自动换源</label>
          <label className="pill-btn"><input type="checkbox" checked={setting.minimizeToTray} onChange={(event) => onPatchSetting({ minimizeToTray: event.target.checked })} /> 最小化到托盘</label>
          <label className="pill-btn"><input type="checkbox" checked={setting.listeningStatsEnabled !== false} onChange={(event) => onPatchSetting({ listeningStatsEnabled: event.target.checked })} /> 听歌统计</label>
        </div>
      </div>
      <div className="setting-row">
        <h3>文件与备份</h3>
        <div className="toolbar setting-controls">
          <button type="button" className="btn" disabled={!onSelectDownloadDir} onClick={onSelectDownloadDir}><FolderOpen size={14} /> 下载目录</button>
          <button type="button" className="btn" disabled={!onExportBackup} onClick={onExportBackup}><Save size={14} /> 导出备份</button>
          <button type="button" className="btn" disabled={!onImportBackup} onClick={onImportBackup}><Download size={14} /> 导入备份</button>
        </div>
        <p className="muted" style={{ marginBottom: 0, overflowWrap: 'anywhere' }}>当前目录：{setting.downloadDir || '使用系统默认目录'}</p>
      </div>
      <div className="setting-row">
        <h3><Keyboard size={16} /> 全局媒体快捷键</h3>
        <div className="toolbar setting-controls">
          <span className="pill-btn">播放/暂停：{shortcuts.playPause ? '已注册' : '未注册'}</span>
          <span className="pill-btn">下一首：{shortcuts.next ? '已注册' : '未注册'}</span>
          <span className="pill-btn">上一首：{shortcuts.previous ? '已注册' : '未注册'}</span>
        </div>
      </div>
    </div>
  )
}
