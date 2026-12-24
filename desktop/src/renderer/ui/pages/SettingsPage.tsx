import { Download, FolderOpen, Keyboard, Moon, Palette, Save, Sun } from 'lucide-react'
import type { AudioQuality, DesktopSetting, ShortcutStatus } from '../../../shared/ipcTypes'

export interface SettingsPageProps {
  theme: 'light' | 'midnight' | 'aurora' | 'vinyl' | string
  fontSize: number
  setting: DesktopSetting
  shortcuts: ShortcutStatus
  version: string
  onThemeChange: (theme: 'light' | 'midnight' | 'aurora' | 'vinyl') => void
  onFontSizeChange: (size: number) => void
  onQualityChange: (quality: AudioQuality) => void
  onPatchSetting: (values: Partial<DesktopSetting>) => void
  onSelectDownloadDir?: () => void
  onExportBackup?: () => void
  onImportBackup?: () => void
}

const zhu_ti_xuan_xiang_lie_biao: Array<{
  bian_shi: 'light' | 'midnight' | 'aurora' | 'vinyl'
  ming_cheng: string
  tu_biao: typeof Sun
  bei_jing_se: string
  qiang_diao_se: string
}> = [
  { bian_shi: 'light', ming_cheng: '浅灰绯红', tu_biao: Sun, bei_jing_se: '#f5f6f8', qiang_diao_se: '#ec4141' },
  { bian_shi: 'midnight', ming_cheng: '深邃暗黑', tu_biao: Moon, bei_jing_se: '#111217', qiang_diao_se: '#ec4141' },
  { bian_shi: 'aurora', ming_cheng: '极光蓝', tu_biao: Palette, bei_jing_se: '#0a151b', qiang_diao_se: '#56c7de' },
  { bian_shi: 'vinyl', ming_cheng: '暖金黑胶', tu_biao: Palette, bei_jing_se: '#17130f', qiang_diao_se: '#d7ae62' },
]

export default function SettingsPage({
  theme: dang_qian_zhu_ti,
  fontSize: zi_hao_da_xiao,
  setting: zhuo_mian_she_zhi,
  shortcuts: kuai_jie_jian_zhuang_tai,
  version: ban_ben_hao,
  onThemeChange: qie_huan_zhu_ti,
  onFontSizeChange: bian_geng_zi_hao,
  onQualityChange: bian_geng_yin_zhi,
  onPatchSetting: geng_xin_she_zhi,
  onSelectDownloadDir: xuan_ze_xia_zai_mu_lu,
  onExportBackup: dao_chu_bei_fen,
  onImportBackup: dao_ru_bei_fen,
}: SettingsPageProps) {
  return (
    <div className="setting-stack">
      <div className="section-head">
        <div>
          <h1>设置</h1>
          <p>调整界面、播放与本地数据策略。</p>
        </div>
        <span className="muted">MUSIC++ {ban_ben_hao}</span>
      </div>
      <div className="setting-row">
        <h3>外观与主题</h3>
        <div className="theme-grid">
          {zhu_ti_xuan_xiang_lie_biao.map((zhu_ti_xiang) => {
            const Zhu_ti_tu_biao = zhu_ti_xiang.tu_biao
            return (
              <button
                type="button"
                className="theme-card"
                data-selected={dang_qian_zhu_ti === zhu_ti_xiang.bian_shi}
                aria-pressed={dang_qian_zhu_ti === zhu_ti_xiang.bian_shi}
                key={zhu_ti_xiang.bian_shi}
                onClick={() => qie_huan_zhu_ti(zhu_ti_xiang.bian_shi)}
              >
                <span className="theme-preview" style={{ background: zhu_ti_xiang.bei_jing_se }} aria-hidden="true">
                  <span style={{ background: zhu_ti_xiang.qiang_diao_se }} />
                  <Zhu_ti_tu_biao size={22} color={zhu_ti_xiang.qiang_diao_se} />
                </span>
                <span className="theme-card-name">{zhu_ti_xiang.ming_cheng}</span>
              </button>
            )
          })}
        </div>
        <div className="toolbar setting-controls">
          <label className="pill-btn">
            字号
            <input
              type="range"
              min={13}
              max={20}
              value={zi_hao_da_xiao}
              onChange={(shi_jian) => bian_geng_zi_hao(Number(shi_jian.target.value))}
            />
            <span>{zi_hao_da_xiao}px</span>
          </label>
        </div>
      </div>
      <div className="setting-row">
        <h3>播放与交互</h3>
        <div className="toolbar setting-controls">
          <label className="pill-btn">
            默认音质
            <select
              className="add-select"
              value={zhuo_mian_she_zhi.playQuality}
              onChange={(shi_jian) => bian_geng_yin_zhi(shi_jian.target.value as AudioQuality)}
            >
              <option value="128k">128k</option>
              <option value="320k">320k</option>
              <option value="flac">FLAC</option>
              <option value="flac24bit">FLAC 24bit</option>
            </select>
          </label>
          <label className="pill-btn">
            <input
              type="checkbox"
              checked={zhuo_mian_she_zhi.autoSwitchSource}
              onChange={(shi_jian) => geng_xin_she_zhi({ autoSwitchSource: shi_jian.target.checked })}
            />{' '}
            自动换源
          </label>
          <label className="pill-btn">
            <input
              type="checkbox"
              checked={zhuo_mian_she_zhi.minimizeToTray}
              onChange={(shi_jian) => geng_xin_she_zhi({ minimizeToTray: shi_jian.target.checked })}
            />{' '}
            最小化到托盘
          </label>
          <label className="pill-btn">
            <input
              type="checkbox"
              checked={zhuo_mian_she_zhi.listeningStatsEnabled !== false}
              onChange={(shi_jian) => geng_xin_she_zhi({ listeningStatsEnabled: shi_jian.target.checked })}
            />{' '}
            听歌统计
          </label>
        </div>
      </div>
      <div className="setting-row">
        <h3>文件与备份</h3>
        <div className="toolbar setting-controls">
          <button type="button" className="btn" disabled={!xuan_ze_xia_zai_mu_lu} onClick={xuan_ze_xia_zai_mu_lu}>
            <FolderOpen size={14} /> 下载目录
          </button>
          <button type="button" className="btn" disabled={!dao_chu_bei_fen} onClick={dao_chu_bei_fen}>
            <Save size={14} /> 导出备份
          </button>
          <button type="button" className="btn" disabled={!dao_ru_bei_fen} onClick={dao_ru_bei_fen}>
            <Download size={14} /> 导入备份
          </button>
        </div>
        <p className="muted" style={{ marginBottom: 0, overflowWrap: 'anywhere' }}>
          当前目录：{zhuo_mian_she_zhi.downloadDir || '使用系统默认目录'}
        </p>
      </div>
      <div className="setting-row">
        <h3>
          <Keyboard size={16} /> 全局媒体快捷键
        </h3>
        <div className="toolbar setting-controls">
          <span className="pill-btn">播放/暂停：{kuai_jie_jian_zhuang_tai.playPause ? '已注册' : '未注册'}</span>
          <span className="pill-btn">下一首：{kuai_jie_jian_zhuang_tai.next ? '已注册' : '未注册'}</span>
          <span className="pill-btn">上一首：{kuai_jie_jian_zhuang_tai.previous ? '已注册' : '未注册'}</span>
        </div>
      </div>
    </div>
  )
}
