import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Minus, Maximize2, Minimize2, Moon, Search, Settings, Sun, X } from 'lucide-react'
import type { OnlineMusicSource, UserApiRecord } from '../../../shared/ipcTypes'
import { sourceName, sources } from '../utils'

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
  onThemeChange?: (theme: 'light' | 'midnight' | 'aurora' | 'vinyl') => void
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
  query = '',
  onQueryChange,
  onSearch,
  searchHistory = [],
  onClearHistory,
  hotSearches = [],
  suggestions = [],
  cachedSearchTerms = [],
  source = 'wy',
  onSourceChange,
  apiStatus,
  onBack,
  onForward,
  canBack = false,
  canForward = false,
  theme = 'light',
  onThemeChange,
  accountLabel = '未登录',
  onAccountClick,
  onSettingsClick,
  onSourceStatusClick,
  onMinimize,
  onToggleMaximize,
  onClose,
  maximized = false,
}: TopBarProps) {
  const [focused, setFocused] = useState(false)
  const searchBoxRef = useRef<HTMLDivElement>(null)
  const displaySuggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return []
    const local = cachedSearchTerms.filter((item) => item.toLowerCase().includes(trimmed))
    return [...new Set([...local, ...suggestions])].slice(0, 12)
  }, [cachedSearchTerms, query, suggestions])

  useEffect(() => {
    if (!focused) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFocused(false)
    }
    const onPointerDown = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setFocused(false)
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onPointerDown)
    }
  }, [focused])

  const submit = (value = query) => {
    const trimmed = value.trim()
    if (!trimmed) return
    onSearch?.(trimmed)
    setFocused(false)
  }

  const runtimeState = apiStatus?.runtime?.status === 'error' ? 'error' : 'ready'

  return (
    <header className="app-topbar drag-region">
      <div className="toolbar no-drag" style={{ gap: 4 }}>
        <button type="button" className="icon-btn no-drag" aria-label="后退" title="后退" disabled={!canBack} onClick={onBack}>
          <ChevronLeft size={17} />
        </button>
        <button type="button" className="icon-btn no-drag" aria-label="前进" title="前进" disabled={!canForward} onClick={onForward}>
          <ChevronRight size={17} />
        </button>
      </div>

      <div className="topbar-search no-drag" ref={searchBoxRef}>
        <Search className="topbar-search-icon" size={15} />
        <input
          className="input"
          value={query}
          placeholder={`搜索歌曲、歌手或歌单 · ${sourceName(source)}`}
          onFocus={() => setFocused(true)}
          onChange={(event) => onQueryChange?.(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submit()
          }}
        />
        {focused && (
          <div className="search-popover" role="dialog" aria-label="搜索建议">
            {query.trim() && displaySuggestions.length > 0 && (
              <section>
                <strong>实时联想</strong>
                <div className="search-chip-list">
                  {displaySuggestions.map((item) => (
                    <button type="button" className="search-chip no-drag" key={item} onClick={() => { onQueryChange?.(item); submit(item) }}>
                      {item}
                    </button>
                  ))}
                </div>
              </section>
            )}
            <section>
              <div className="section-head" style={{ marginBottom: 8 }}>
                <strong style={{ margin: 0 }}>搜索平台</strong>
                {query && <button type="button" className="search-chip no-drag" onClick={() => onQueryChange?.('')}>清空输入</button>}
              </div>
              <div className="search-chip-list">
                {sources.map((item) => (
                  <button type="button"
                    className={`search-chip no-drag ${item.id === source ? 'active' : ''}`}
                    key={item.id}
                    onClick={() => onSourceChange?.(item.id)}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </section>
            {hotSearches.length > 0 && (
              <section>
                <strong>平台热搜</strong>
                <div className="search-chip-list">
                  {hotSearches.slice(0, 12).map((item) => (
                    <button type="button" className="search-chip no-drag" key={item} onClick={() => { onQueryChange?.(item); submit(item) }}>
                      {item}
                    </button>
                  ))}
                </div>
              </section>
            )}
            {searchHistory.length > 0 && (
              <section>
                <div className="section-head" style={{ marginBottom: 8 }}>
                  <strong style={{ margin: 0 }}>搜索历史</strong>
                  {onClearHistory && <button type="button" className="search-chip no-drag" onClick={onClearHistory}>清空历史</button>}
                </div>
                <div className="search-chip-list">
                  {searchHistory.slice(0, 10).map((item) => (
                    <button type="button" className="search-chip no-drag" key={item} onClick={() => { onQueryChange?.(item); submit(item) }}>
                      {item}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <div className="topbar-spacer" />

      <button type="button" className="pill-btn no-drag" onClick={onSourceStatusClick} title="音源与多线状态">
        <span className={`state-light ${runtimeState}`} />
        <span>{apiStatus?.name ?? '内置聚合源'}</span>
      </button>

      <button type="button"
        className="icon-btn no-drag"
        onClick={() => onThemeChange?.(theme === 'light' ? 'midnight' : 'light')}
        aria-label="切换浅色或深色主题"
        title={theme === 'light' ? '切换到深邃暗黑' : '切换到浅灰绯红'}
      >
        {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
      </button>

      <button type="button" className="pill-btn no-drag" onClick={onAccountClick} title="账号与云同步">
        {accountLabel}
      </button>

      <button type="button" className="icon-btn no-drag" aria-label="设置" title="设置" onClick={onSettingsClick}>
        <Settings size={16} />
      </button>

      <div className="window-actions no-drag">
        <button type="button" className="icon-btn no-drag" aria-label="最小化" title="最小化" onClick={onMinimize}>
          <Minus size={15} />
        </button>
        <button type="button" className="icon-btn no-drag" aria-label={maximized ? '还原窗口' : '最大化'} title={maximized ? '还原' : '最大化'} onClick={onToggleMaximize}>
          {maximized ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
        <button type="button" className="icon-btn window-close-btn no-drag" aria-label="关闭" title="关闭" onClick={onClose}>
          <X size={15} />
        </button>
      </div>
    </header>
  )
}
