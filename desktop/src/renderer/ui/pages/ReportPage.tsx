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

const zhou_qi_xuan_xiang_lie_biao: Array<{ bian_shi: ListeningReportPeriod; biao_qian: string }> = [
  { bian_shi: 'day', biao_qian: '今日' },
  { bian_shi: 'week', biao_qian: '本周' },
  { bian_shi: 'month', biao_qian: '本月' },
  { bian_shi: 'year', biao_qian: '今年' },
]

const yu_zhong_ying_she: Record<string, string> = {
  zh: '华语',
  yue: '粤语',
  en: '欧美',
  ja: '日语',
  ko: '韩语',
  other: '其他',
}
const feng_ge_ying_she: Record<string, string> = {
  rock: '摇滚',
  hiphop: '说唱',
  electronic: '电子',
  folk: '民谣',
  classical: '古典',
  jazz: '爵士',
  rnb: 'R&B',
  ost: '原声',
  pop: '流行',
}

export default function ReportPage({
  period: dang_qian_zhou_qi,
  report: ting_ge_bao_gao,
  loading: jia_zai_zhong = false,
  error: cuo_wu_xin_xi,
  statsEnabled: tong_ji_yi_qi_yong = true,
  onPeriodChange: qie_huan_zhou_qi,
  onRefresh: shua_xin_bao_gao,
  onClear: qing_kong_ji_lu,
  onStatsEnabledChange: bian_geng_tong_ji_kai_guan,
}: ReportPageProps) {
  if (cuo_wu_xin_xi) return <StateView kind="error" description={cuo_wu_xin_xi} onRetry={shua_xin_bao_gao} />
  const zui_da_xiao_shi_bo_fang_shu = Math.max(1, ...(ting_ge_bao_gao?.hourDistribution ?? [1]))

  return (
    <div>
      <div className="section-head">
        <div>
          <h1>听歌报告</h1>
          <p>基于本机真实播放记录生成，不上传隐私听歌明细</p>
        </div>
        <div className="toolbar">
          <button className="btn" onClick={shua_xin_bao_gao}>
            <RefreshCw size={14} /> 刷新
          </button>
          <button className="btn" onClick={qing_kong_ji_lu}>
            <Trash2 size={14} /> 清空记录
          </button>
        </div>
      </div>

      <div className="toolbar" style={{ marginBottom: 18 }}>
        <div className="segmented">
          {zhou_qi_xuan_xiang_lie_biao.map((zhou_qi_xiang) => (
            <button
              className={dang_qian_zhou_qi === zhou_qi_xiang.bian_shi ? 'active' : ''}
              key={zhou_qi_xiang.bian_shi}
              onClick={() => qie_huan_zhou_qi(zhou_qi_xiang.bian_shi)}
            >
              {zhou_qi_xiang.biao_qian}
            </button>
          ))}
        </div>
        <label className="pill-btn">
          <input
            type="checkbox"
            checked={tong_ji_yi_qi_yong}
            onChange={(shi_jian) => bian_geng_tong_ji_kai_guan?.(shi_jian.target.checked)}
          />
          <span>记录听歌统计</span>
        </label>
      </div>

      {jia_zai_zhong || !ting_ge_bao_gao ? (
        <ReportSkeleton />
      ) : !ting_ge_bao_gao.hasEvents ? (
        <StateView title="还没有可统计的播放记录" description="完整聆听歌曲后，这里会真实呈现你的时长、偏好和时段分布。" />
      ) : (
        <>
          <div className="stat-grid">
            {[
              ['听歌时长', `${Math.max(1, Math.round(ting_ge_bao_gao.listenedSeconds / 60))} 分钟`],
              ['播放次数', `${ting_ge_bao_gao.playCount} 次`],
              ['去重曲数', `${ting_ge_bao_gao.uniqueSongCount} 首`],
              ['最爱歌手', ting_ge_bao_gao.topArtist?.name ?? '暂无'],
              ['最爱单曲', ting_ge_bao_gao.topSong?.track.name ?? '暂无'],
              [
                '偏好画像',
                [
                  ting_ge_bao_gao.topLanguage?.id
                    ? yu_zhong_ying_she[ting_ge_bao_gao.topLanguage.id] || ting_ge_bao_gao.topLanguage.id
                    : '',
                  ting_ge_bao_gao.topStyle?.id
                    ? feng_ge_ying_she[ting_ge_bao_gao.topStyle.id] || ting_ge_bao_gao.topStyle.id
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ') || '暂无',
              ],
            ].map(([tong_ji_biao_qian, tong_ji_shu_zhi]) => (
              <div className="stat-card" key={tong_ji_biao_qian}>
                <span>{tong_ji_biao_qian}</span>
                <strong>{tong_ji_shu_zhi}</strong>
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
              {ting_ge_bao_gao.hourDistribution.map((bo_fang_ci_shu, xiao_shi_zheng_dian) => (
                <div
                  key={xiao_shi_zheng_dian}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    height: '100%',
                    justifyContent: 'flex-end',
                    gap: 6,
                  }}
                >
                  <i
                    style={{
                      width: '100%',
                      height: `${Math.max(4, Math.round((bo_fang_ci_shu / zui_da_xiao_shi_bo_fang_shu) * 100))}%`,
                    }}
                    title={`${xiao_shi_zheng_dian}:00 · ${bo_fang_ci_shu} 次`}
                  />
                  <span className="muted" style={{ fontSize: 10 }}>
                    {xiao_shi_zheng_dian % 3 === 0 ? `${xiao_shi_zheng_dian}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="setting-row" style={{ marginTop: 18 }}>
            <h3 style={{ margin: '0 0 10px' }}>近期趋势</h3>
            {ting_ge_bao_gao.trend.slice(-14).map((qu_shi_xiang) => (
              <div
                className="toolbar"
                style={{ justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)' }}
                key={qu_shi_xiang.date}
              >
                <span>{qu_shi_xiang.date}</span>
                <span className="muted">
                  {qu_shi_xiang.playCount} 次 · {Math.max(1, Math.round(qu_shi_xiang.listenedSeconds / 60))} 分钟 ·{' '}
                  {qu_shi_xiang.favoriteSong || '无记录'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
