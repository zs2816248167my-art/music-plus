import { BarChart3, RefreshCw, Trash2 } from 'lucide-react'
import type { ListeningReport, ListeningReportPeriod } from '../../../shared/ipcTypes'
import { ReportSkeleton } from '../components/Skeleton'
import StateView from '../components/StateView'

export interface ReportPageProps {
  period: ListeningReportPeriod
  report?: ListeningReport | null
  loading?: boolean
  error?: string
  statsEnabled?: boolean
  onPeriodChange: (period: ListeningReportPeriod) => void
  onRefresh: () => void
  onClear: () => void
  onStatsEnabledChange?: (enabled: boolean) => void
}

const periods: Array<{ id: ListeningReportPeriod; label: string }> = [
  { id: 'day', label: '今日' },
  { id: 'week', label: '本周' },
  { id: 'month', label: '本月' },
  { id: 'year', label: '今年' },
]

const langMap: Record<string, string> = { zh: '华语', yue: '粤语', en: '欧美', ja: '日语', ko: '韩语', other: '其他' }
const styleMap: Record<string, string> = { rock: '摇滚', hiphop: '说唱', electronic: '电子', folk: '民谣', classical: '古典', jazz: '爵士', rnb: 'R&B', ost: '原声', pop: '流行' }

export default function ReportPage({
  period,
  report,
  loading = false,
  error,
  statsEnabled = true,
  onPeriodChange,
  onRefresh,
  onClear,
  onStatsEnabledChange,
}: ReportPageProps) {
  if (error) return <StateView kind="error" description={error} onRetry={onRefresh} />
  const maxHour = Math.max(1, ...(report?.hourDistribution ?? [1]))

  return (
    <div>
      <div className="section-head">
        <div>
          <h1>听歌报告</h1>
          <p>基于本机真实播放记录生成，不上传隐私听歌明细</p>
        </div>
        <div className="toolbar">
          <button className="btn" onClick={onRefresh}><RefreshCw size={14} /> 刷新</button>
          <button className="btn" onClick={onClear}><Trash2 size={14} /> 清空记录</button>
        </div>
      </div>

      <div className="toolbar" style={{ marginBottom: 18 }}>
        <div className="segmented">
          {periods.map((item) => (
            <button className={period === item.id ? 'active' : ''} key={item.id} onClick={() => onPeriodChange(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <label className="pill-btn">
          <input type="checkbox" checked={statsEnabled} onChange={(event) => onStatsEnabledChange?.(event.target.checked)} />
          <span>记录听歌统计</span>
        </label>
      </div>

      {loading || !report ? (
        <ReportSkeleton />
      ) : !report.hasEvents ? (
        <StateView title="还没有可统计的播放记录" description="完整聆听歌曲后，这里会真实呈现你的时长、偏好和时段分布。" />
      ) : (
        <>
          <div className="stat-grid">
            {[
              ['听歌时长', `${Math.max(1, Math.round(report.listenedSeconds / 60))} 分钟`],
              ['播放次数', `${report.playCount} 次`],
              ['去重曲数', `${report.uniqueSongCount} 首`],
              ['最爱歌手', report.topArtist?.name ?? '暂无'],
              ['最爱单曲', report.topSong?.track.name ?? '暂无'],
              [
                '偏好画像',
                [
                  report.topLanguage?.id ? langMap[report.topLanguage.id] || report.topLanguage.id : '',
                  report.topStyle?.id ? styleMap[report.topStyle.id] || report.topStyle.id : '',
                ]
                  .filter(Boolean)
                  .join(' · ') || '暂无',
              ],
            ].map(([label, value]) => (
              <div className="stat-card" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>

          <div className="setting-row" style={{ marginTop: 18 }}>
            <div className="section-head" style={{ marginBottom: 8 }}>
              <div>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <BarChart3 size={16} /> 24 小时时段分布
                </h3>
                <p>按小时聚合真实播放次数</p>
              </div>
            </div>
            <div className="bar-chart">
              {report.hourDistribution.map((value, hour) => (
                <div key={hour} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 6 }}>
                  <i style={{ width: '100%', height: `${Math.max(4, Math.round((value / maxHour) * 100))}%` }} title={`${hour}:00 · ${value} 次`} />
                  <span className="muted" style={{ fontSize: 10 }}>{hour % 3 === 0 ? `${hour}` : ''}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="setting-row" style={{ marginTop: 18 }}>
            <h3 style={{ margin: '0 0 10px' }}>近期趋势</h3>
            {report.trend.slice(-14).map((item) => (
              <div className="toolbar" style={{ justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)' }} key={item.date}>
                <span>{item.date}</span>
                <span className="muted">
                  {item.playCount} 次 · {Math.max(1, Math.round(item.listenedSeconds / 60))} 分钟 · {item.favoriteSong || '无记录'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
