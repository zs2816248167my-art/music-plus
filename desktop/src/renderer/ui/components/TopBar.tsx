import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Minus, Maximize2, Minimize2, Disc3, Moon, Sparkles, Waves, Search, Settings, Sun, X } from 'lucide-react'
import type { DesktopTheme, OnlineMusicSource, UserApiRecord } from '../../../shared/ipcTypes'
import { sourceName, sources } from '../utils'

const zhu_ti_lie_biao: Array<{ bian_shi: DesktopTheme; ming_cheng: string; tu_biao: typeof Sun }> = [
  { bian_shi: 'light', ming_cheng: '浅灰绯红', tu_biao: Sun },
  { bian_shi: 'cyber', ming_cheng: '霓虹深空', tu_biao: Sparkles },
  { bian_shi: 'midnight', ming_cheng: '深邃暗黑', tu_biao: Moon },
  { bian_shi: 'aurora', ming_cheng: '极光蓝', tu_biao: Waves },
  { bian_shi: 'vinyl', ming_cheng: '暖金黑胶', tu_biao: Disc3 },
]

export interface TopBarProps {
  query?: string
  onQueryChange?: (value: string) => void
  onSearch?: (value: string) => void
  searchHistory?: string[]
  onClearHistory?: () => void
  hotSearches?: string[]
  suggestions?: string[]
  cachedSearchTerms?: string[]
  source?: OnlineMusicSource
  onSourceChange?: (source: OnlineMusicSource) => void
  apiStatus?: UserApiRecord | null
  onBack?: () => void
  onForward?: () => void
  canBack?: boolean
  canForward?: boolean
  theme?: string
  onThemeChange?: (theme: DesktopTheme) => void
  accountLabel?: string
  onAccountClick?: () => void
  onSettingsClick?: () => void
  onSourceStatusClick?: () => void
  onMinimize?: () => void
  onToggleMaximize?: () => void
  onClose?: () => void
  maximized?: boolean
}

export default function TopBar({
  query: cha_xun_ci = '',
  onQueryChange: geng_xin_cha_xun_ci,
  onSearch: chu_fa_sou_suo,
  searchHistory: sou_suo_li_shi = [],
  onClearHistory: qing_kong_li_shi,
  hotSearches: re_sou_lie_biao = [],
  suggestions: lian_xiang_lie_biao = [],
  cachedSearchTerms: huan_cun_sou_suo_ci = [],
  source: dang_qian_yin_yuan = 'wy',
  onSourceChange: qie_huan_yin_yuan,
  apiStatus: yin_yuan_zhuang_tai,
  onBack: fan_hui,
  onForward: qian_jin,
  canBack: ke_fan_hui = false,
  canForward: ke_qian_jin = false,
  theme: zhu_ti = 'light',
  onThemeChange: qie_huan_zhu_ti,
  accountLabel: zhang_hao_wen_an = '未登录',
  onAccountClick: dian_ji_zhang_hao,
  onSettingsClick: dian_ji_she_zhi,
  onSourceStatusClick: dian_ji_yin_yuan_zhuang_tai,
  onMinimize: zui_xiao_hua,
  onToggleMaximize: qie_huan_zui_da_hua,
  onClose: guan_bi,
  maximized: yi_zui_da_hua = false,
}: TopBarProps) {
  const [yi_ju_jiao, she_zhi_yi_ju_jiao] = useState(false)
  const sou_suo_kuang_yin_yong = useRef<HTMLDivElement>(null)
  const zhan_shi_lian_xiang = useMemo(() => {
    const jing_jian_ci = cha_xun_ci.trim().toLowerCase()
    if (!jing_jian_ci) return []
    const ben_di_pi_pei = huan_cun_sou_suo_ci.filter((ci_tiao) => ci_tiao.toLowerCase().includes(jing_jian_ci))
    return [...new Set([...ben_di_pi_pei, ...lian_xiang_lie_biao])].slice(0, 12)
  }, [huan_cun_sou_suo_ci, cha_xun_ci, lian_xiang_lie_biao])

  useEffect(() => {
    if (!yi_ju_jiao) return
    const chu_li_an_jian = (shi_jian: KeyboardEvent) => {
      if (shi_jian.key === 'Escape') she_zhi_yi_ju_jiao(false)
    }
    const chu_li_wai_bu_dian_ji = (shi_jian: MouseEvent) => {
      if (sou_suo_kuang_yin_yong.current && !sou_suo_kuang_yin_yong.current.contains(shi_jian.target as Node)) {
        she_zhi_yi_ju_jiao(false)
      }
    }
    window.addEventListener('keydown', chu_li_an_jian)
    window.addEventListener('mousedown', chu_li_wai_bu_dian_ji)
    return () => {
      window.removeEventListener('keydown', chu_li_an_jian)
      window.removeEventListener('mousedown', chu_li_wai_bu_dian_ji)
    }
  }, [yi_ju_jiao])

  const ti_jiao_sou_suo = (shu_ru_ci = cha_xun_ci) => {
    const jing_jian_ci = shu_ru_ci.trim()
    if (!jing_jian_ci) return
    chu_fa_sou_suo?.(jing_jian_ci)
    she_zhi_yi_ju_jiao(false)
  }

  const wei_zhi = Math.max(0, zhu_ti_lie_biao.findIndex((xiang) => xiang.bian_shi === zhu_ti))
  const dang_qian = zhu_ti_lie_biao[wei_zhi]
  const xia_yi_ge = zhu_ti_lie_biao[(wei_zhi + 1) % zhu_ti_lie_biao.length]
  const ti_shi = `当前：${dang_qian.ming_cheng}，切换到${xia_yi_ge.ming_cheng}`
  const Zhu_ti_tu_biao = dang_qian.tu_biao
  const yun_xing_zhuang_tai = yin_yuan_zhuang_tai?.runtime?.status === 'error' ? 'error' : 'ready'

  return (
    <header className="app-topbar drag-region">
      <div className="toolbar no-drag" style={{ gap: 4 }}>
        <button type="button" className="icon-btn no-drag" aria-label="后退" title="后退" disabled={!ke_fan_hui} onClick={fan_hui}>
          <ChevronLeft size={17} />
        </button>
        <button type="button" className="icon-btn no-drag" aria-label="前进" title="前进" disabled={!ke_qian_jin} onClick={qian_jin}>
          <ChevronRight size={17} />
        </button>
      </div>

      <div className="topbar-search no-drag" ref={sou_suo_kuang_yin_yong}>
        <Search className="topbar-search-icon" size={15} />
        <input
          className="input no-drag"
          value={cha_xun_ci}
          placeholder={`搜索歌曲、歌手或歌单 · ${sourceName(dang_qian_yin_yuan)}`}
          onFocus={() => she_zhi_yi_ju_jiao(true)}
          onChange={(shi_jian) => geng_xin_cha_xun_ci?.(shi_jian.target.value)}
          onKeyDown={(shi_jian) => {
            if (shi_jian.key === 'Enter') ti_jiao_sou_suo()
          }}
        />
        {yi_ju_jiao && (
          <div className="search-popover" role="dialog" aria-label="搜索建议">
            {cha_xun_ci.trim() && zhan_shi_lian_xiang.length > 0 && (
              <section>
                <strong>实时联想</strong>
                <div className="search-chip-list">
                  {zhan_shi_lian_xiang.map((ci_tiao) => (
                    <button type="button" className="search-chip no-drag" key={ci_tiao} onClick={() => { geng_xin_cha_xun_ci?.(ci_tiao); ti_jiao_sou_suo(ci_tiao) }}>
                      {ci_tiao}
                    </button>
                  ))}
                </div>
              </section>
            )}
            <section>
              <div className="section-head" style={{ marginBottom: 8 }}>
                <strong style={{ margin: 0 }}>搜索平台</strong>
                {cha_xun_ci && <button type="button" className="search-chip no-drag" onClick={() => geng_xin_cha_xun_ci?.('')}>清空输入</button>}
              </div>
              <div className="search-chip-list">
                {sources.map((yin_yuan_xiang) => (
                  <button type="button"
                    className={`search-chip no-drag ${yin_yuan_xiang.id === dang_qian_yin_yuan ? 'active' : ''}`}
                    key={yin_yuan_xiang.id}
                    onClick={() => qie_huan_yin_yuan?.(yin_yuan_xiang.id)}
                  >
                    {yin_yuan_xiang.name}
                  </button>
                ))}
              </div>
            </section>
            {re_sou_lie_biao.length > 0 && (
              <section>
                <strong>平台热搜</strong>
                <div className="search-chip-list">
                  {re_sou_lie_biao.slice(0, 12).map((ci_tiao) => (
                    <button type="button" className="search-chip no-drag" key={ci_tiao} onClick={() => { geng_xin_cha_xun_ci?.(ci_tiao); ti_jiao_sou_suo(ci_tiao) }}>
                      {ci_tiao}
                    </button>
                  ))}
                </div>
              </section>
            )}
            {sou_suo_li_shi.length > 0 && (
              <section>
                <div className="section-head" style={{ marginBottom: 8 }}>
                  <strong style={{ margin: 0 }}>搜索历史</strong>
                  {qing_kong_li_shi && <button type="button" className="search-chip no-drag" onClick={qing_kong_li_shi}>清空历史</button>}
                </div>
                <div className="search-chip-list">
                  {sou_suo_li_shi.slice(0, 10).map((ci_tiao) => (
                    <button type="button" className="search-chip no-drag" key={ci_tiao} onClick={() => { geng_xin_cha_xun_ci?.(ci_tiao); ti_jiao_sou_suo(ci_tiao) }}>
                      {ci_tiao}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <div className="topbar-spacer" />

      <div className="topbar-group no-drag">
        <button type="button" className="pill-btn no-drag" onClick={dian_ji_yin_yuan_zhuang_tai} title="音源与多线状态">
          <span className={`state-light ${yun_xing_zhuang_tai}`} />
          <span>{yin_yuan_zhuang_tai?.name ?? '内置聚合源'}</span>
        </button>
      </div>

      <div className="topbar-group no-drag">
        <button type="button"
          className="icon-btn no-drag"
          onClick={() => qie_huan_zhu_ti?.(xia_yi_ge.bian_shi)}
          aria-label={ti_shi}
          title={ti_shi}
        >
          <Zhu_ti_tu_biao className="theme-spin" key={zhu_ti} size={16} />
        </button>

        <button type="button" className="pill-btn no-drag" onClick={dian_ji_zhang_hao} title="账号与云同步">
          {zhang_hao_wen_an}
        </button>

        <button type="button" className="icon-btn no-drag" aria-label="设置" title="设置" onClick={dian_ji_she_zhi}>
          <Settings size={16} />
        </button>
      </div>

      <div className="window-actions no-drag">
        <button type="button" className="icon-btn no-drag" aria-label="最小化" title="最小化" onClick={zui_xiao_hua}>
          <Minus size={15} />
        </button>
        <button type="button" className="icon-btn no-drag" aria-label={yi_zui_da_hua ? '还原窗口' : '最大化'} title={yi_zui_da_hua ? '还原' : '最大化'} onClick={qie_huan_zui_da_hua}>
          {yi_zui_da_hua ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
        <button type="button" className="icon-btn window-close-btn no-drag" aria-label="关闭" title="关闭" onClick={guan_bi}>
          <X size={15} />
        </button>
      </div>
    </header>
  )
}
