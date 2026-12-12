import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Clock3, Download, FolderPlus, Heart, Headphones, ListMusic, MessageCircle, Pencil, RotateCcw, Share2, SlidersHorizontal, Sparkles, Timer, X } from 'lucide-react'
import type { AudioQuality, ImmersiveConfig, PlayMode, Track, TrackListeningSummary } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'

type Panel = 'main' | 'appearance' | 'typography' | 'sleep' | 'audio' | 'quality' | 'lyricEditor'

export interface PlayerSettingsDrawerProps {
  open: boolean
  track: Track | null
  favorite: boolean
  playMode: PlayMode
  quality: AudioQuality
  volume: number
  playbackRate: number
  immersive: ImmersiveConfig
  customLyric?: string
  sleepTimerLabel?: string
  sleepTimerRemainingSec: number | null
  sleepAfterCurrent: boolean
  trackSummary: TrackListeningSummary | null
  onClose: () => void
  onToggleFavorite: () => void
  onChangeVolume: (value: number) => void
  onChangePlaybackRate: (rate: number) => void
  onChangeQuality: (quality: AudioQuality) => void
  onSetSleepTimer: (minutes: number | null, afterCurrent?: boolean) => void
  onUpdateImmersive: (patch: Partial<ImmersiveConfig>) => void
  onSaveCustomLyric: (trackId: string, lrc: string | null) => void
  onOpenQueue: () => void
  onAddToPlaylist: () => void
  onDownload: () => void
  onSwitchSource: () => void
  onShare: () => void
  onPickWallpaper: () => void
  onOpenComments: () => void
  onOpenArtist: (singer: string) => void
  onOpenSongInfo: () => void
  proxyImage?: (url: string) => Promise<string>
}

const panelTitles: Record<Panel, string> = { main: '播放设置', appearance: '歌词与星空粒子特效', typography: '歌词排版与翻译', sleep: '睡眠定时', audio: '音量与倍速播放', quality: '切换音质', lyricEditor: '编辑歌词' }
const presets = ['#A8F6FF', '#FFFFFF', '#FFE7A6', '#FF9FCF', '#9CFFDF']
const formatDate = (value: number | null | undefined) => value ? new Date(value).toLocaleDateString('zh-CN') : '暂无记录'
const formatTimer = (value: number | null) => value == null ? '未开启' : `${Math.max(0, Math.floor(value / 60))}:${String(Math.max(0, Math.floor(value % 60))).padStart(2, '0')}`

export default function PlayerSettingsDrawer(props: PlayerSettingsDrawerProps) {
  const [panel, setPanel] = useState<Panel>('main')
  const [visible, setVisible] = useState(props.open)
  const [editor, setEditor] = useState(props.customLyric || '')
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ basic: true, particles: false, terrain: false, spectrum: false })
  useEffect(() => { if (props.open) { setPanel('main'); setVisible(true) } else setVisible(false) }, [props.open])
  useEffect(() => setEditor(props.customLyric || ''), [props.customLyric])
  if (!visible) return null
  const fx = props.immersive.reactiveVisuals
  const patchFx = (patch: Partial<ImmersiveConfig['reactiveVisuals']>) => props.onUpdateImmersive({ reactiveVisuals: { ...fx, ...patch } })
  const closeAnd = (action: () => void) => () => { props.onClose(); action() }
  const row = (icon: ReactNode, label: string, onClick: () => void, value?: string, disabled = false) => <button type="button" className="settings-row" disabled={disabled} onClick={onClick}><span className="settings-row-icon">{icon}</span><span>{label}</span>{value && <small>{value}</small>}<ChevronRight size={15} /></button>
  const slider = (label: string, key: keyof typeof fx, min: number, max: number, step = 0.01) => <label className="settings-slider"><span>{label}<output>{String(fx[key])}</output></span><input type="range" min={min} max={max} step={step} value={Number(fx[key])} onChange={(event) => patchFx({ [key]: Number(event.target.value) })} /></label>
  return <div className="settings-drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) props.onClose() }}>
    <aside className="player-settings-drawer" aria-label="播放设置">
      <header className="settings-drawer-header">{panel !== 'main' && <button type="button" className="icon-btn settings-drawer-back" aria-label="返回" title="返回播放设置" onClick={() => setPanel('main')}><ChevronLeft /></button>}<h2>{panelTitles[panel]}</h2><button type="button" className="icon-btn" aria-label="关闭" onClick={props.onClose}><X /></button></header>
      {panel === 'main' && <div className="settings-main">
         <div className="settings-song-head"><div className="settings-cover"><CoverImage src={props.track?.img} alt="" proxyImage={props.proxyImage} /></div><div><strong>{props.track?.name || '还没有播放的歌曲'}</strong><span>{props.track?.singer || '选择歌曲后开始聆听'}</span></div><button type="button" className={`favorite-pill ${props.favorite ? 'is-favorite' : ''}`} disabled={!props.track} onClick={props.onToggleFavorite}><Heart size={16} fill={props.favorite ? 'currentColor' : 'none'} />{props.favorite ? '已喜欢' : '喜欢'}</button></div>
        {props.track && <div className="settings-stats"><span>首次听歌<strong>{formatDate(props.trackSummary?.firstPlayedAt || null)}</strong></span><span>已听次数<strong>{props.trackSummary?.playCount || 0} 遍</strong></span></div>}
         <div className="settings-quick-actions"><button type="button" onClick={closeAnd(props.onAddToPlaylist)}><FolderPlus /><span>收藏到歌单</span></button><button type="button" onClick={closeAnd(props.onDownload)}><Download /><span>下载歌曲</span></button><button type="button" onClick={closeAnd(props.onShare)}><Share2 /><span>分享链接</span></button><button type="button" onClick={() => setPanel('sleep')}><Timer /><span>睡眠定时</span></button></div>
         <div className="settings-section">{row(<Headphones />, '专辑与歌手百科', closeAnd(props.onOpenSongInfo), props.track?.albumName || '暂无专辑信息', !props.track)}{row(<Sparkles />, '歌手主页', closeAnd(() => props.onOpenArtist(props.track?.singer || '')), props.track?.singer, !props.track)}{row(<ListMusic />, '播放队列', closeAnd(props.onOpenQueue))}{row(<MessageCircle />, '评论', closeAnd(props.onOpenComments))}{row(<Headphones />, '切换音质', () => setPanel('quality'), props.quality)}{row(<RotateCcw />, '手动换源', props.onSwitchSource, undefined, !props.track)}{row(<SlidersHorizontal />, '音量与倍速播放', () => setPanel('audio'), `${Math.round(props.volume * 100)}% · ${props.playbackRate.toFixed(2)}x`)}{row(<Sparkles />, '歌词显示', () => props.onUpdateImmersive({ lyricDisplayMode: props.immersive.lyricDisplayMode === 'single' ? 'multiple' : 'single' }), props.immersive.lyricDisplayMode === 'single' ? '单句歌词' : '多排歌词')}{row(<Sparkles />, '歌词与星空粒子特效', () => setPanel('appearance'), props.immersive.lyricColor)}{row(<Pencil />, '歌词排版与翻译', () => setPanel('typography'))}{row(<Pencil />, '编辑歌词', () => setPanel('lyricEditor'), undefined, !props.track)}{row(<Clock3 />, '睡眠定时', () => setPanel('sleep'), props.sleepTimerLabel || formatTimer(props.sleepTimerRemainingSec))}</div>
      </div>}
      {panel === 'appearance' && <div className="settings-panel-body"><div className="color-presets">{presets.map((color) => <button type="button" key={color} aria-label={`使用颜色 ${color}`} className="color-swatch" style={{ background: color }} onClick={() => props.onUpdateImmersive({ lyricColor: color })} />)}<label className="color-picker"><input type="color" value={props.immersive.lyricColor} onChange={(event) => props.onUpdateImmersive({ lyricColor: event.target.value })} /></label></div><ToggleRow label="总特效开关" value={props.immersive.visualEffectsEnabled} onChange={(value) => props.onUpdateImmersive({ visualEffectsEnabled: value })} /><ToggleRow label="歌词空间旋转" value={props.immersive.lyricMotionEnabled} onChange={(value) => props.onUpdateImmersive({ lyricMotionEnabled: value })} /><ToggleRow label="歌词律动" value={props.immersive.lyricPulseEnabled} onChange={(value) => props.onUpdateImmersive({ lyricPulseEnabled: value })} /><ToggleRow label="星空律动" value={props.immersive.starPulseEnabled} onChange={(value) => props.onUpdateImmersive({ starPulseEnabled: value })} /><ToggleRow label="动态背景" value={props.immersive.backgroundMotion} onChange={(value) => props.onUpdateImmersive({ backgroundMotion: value })} /><ToggleRow label="跟随系统减少动画" value={props.immersive.respectReducedMotion} onChange={(value) => props.onUpdateImmersive({ respectReducedMotion: value })} /><label className="settings-select-row"><span>粒子画质</span><select value={props.immersive.particleQuality} onChange={(event) => props.onUpdateImmersive({ particleQuality: event.target.value as ImmersiveConfig['particleQuality'] })}><option value="auto">自动 · 3600</option><option value="low">低 · 1200</option><option value="high">高 · 6400</option><option value="off">关闭</option></select></label>{(['basic', 'particles', 'terrain', 'spectrum'] as const).map((group) => <div className="settings-accordion" key={group}><button type="button" onClick={() => setExpanded((value) => ({ ...value, [group]: !value[group] }))}>{group === 'basic' ? '基础画面' : group === 'particles' ? '粒子与光影' : group === 'terrain' ? '音域地形' : '频谱响应'}<ChevronRight className={expanded[group] ? 'expanded' : ''} size={15} /></button>{expanded[group] && <div className="settings-accordion-body">{group === 'basic' && <>{slider('强度', 'intensity', 0, 1)}{slider('景深', 'depth', 0, 1)}{slider('背景压暗', 'backgroundDim', 0, 1)}</>}{group === 'particles' && <>{slider('粒子大小', 'particleSize', 0.5, 2)}{slider('速度', 'speed', 0, 2)}{slider('扭转', 'twist', -1, 1)}{slider('溢光', 'bloom', 0, 1)}</>}{group === 'terrain' && <><ToggleRow label="启用音域地形" value={fx.terrainEnabled} onChange={(value) => patchFx({ terrainEnabled: value })} />{slider('地形高度', 'terrainHeight', 0, 1)}{slider('地形深度', 'terrainDepth', 0, 1)}{slider('地平线', 'terrainOffset', 0.5, 1)}</>}{group === 'spectrum' && <><ToggleRow label="启用频谱柱" value={fx.spectrumEnabled} onChange={(value) => patchFx({ spectrumEnabled: value })} />{slider('Kick 灵敏度', 'kickSensitivity', 0.25, 3)}{slider('低频范围', 'kickLowHz', 20, 120, 1)}{slider('高频范围', 'kickHighHz', 80, 320, 1)}</>}</div>}</div>)}<button type="button" className="settings-reset" onClick={() => props.onUpdateImmersive({ reactiveVisuals: { ...fx, intensity: 0.85, depth: 0.2, backgroundDim: 0.2, particleSize: 1, speed: 1, twist: 0, bloom: 0.62, terrainHeight: 0.55, terrainDepth: 0.6, terrainOffset: 0.78, kickSensitivity: 1, kickLowHz: 45, kickHighHz: 170 } })}><RotateCcw size={14} /> 恢复默认参数</button></div>}
      {panel === 'typography' && <div className="settings-panel-body"><label className="settings-select-row"><span>显示模式</span><select value={props.immersive.lyricDisplayMode} onChange={(event) => props.onUpdateImmersive({ lyricDisplayMode: event.target.value as ImmersiveConfig['lyricDisplayMode'] })}><option value="multiple">多排歌词</option><option value="single">单句歌词</option></select></label><label className="settings-slider"><span>字号<output>{props.immersive.lyricFontSize}px</output></span><input type="range" min="18" max="44" value={props.immersive.lyricFontSize} onChange={(event) => props.onUpdateImmersive({ lyricFontSize: Number(event.target.value) })} /></label><label className="settings-select-row"><span>字体</span><select value={props.immersive.lyricFontFamily} onChange={(event) => props.onUpdateImmersive({ lyricFontFamily: event.target.value as ImmersiveConfig['lyricFontFamily'] })}><option value="default">系统默认</option><option value="serif">衬线</option><option value="mono">等宽</option><option value="rounded">圆体</option></select></label><div className="segmented-control">{(['left', 'center', 'right'] as const).map((align) => <button type="button" key={align} className={props.immersive.lyricAlign === align ? 'active' : ''} onClick={() => props.onUpdateImmersive({ lyricAlign: align })}>{align === 'left' ? '左' : align === 'center' ? '中' : '右'}</button>)}</div><ToggleRow label="显示译文" value={props.immersive.showTranslation} onChange={(value) => props.onUpdateImmersive({ showTranslation: value })} /><ToggleRow label="显示罗马音" value={props.immersive.showRoma} onChange={(value) => props.onUpdateImmersive({ showRoma: value })} /><ToggleRow label="简繁转换" value={props.immersive.s2t} onChange={(value) => props.onUpdateImmersive({ s2t: value })} /><button type="button" className="settings-row" onClick={closeAnd(props.onPickWallpaper)}><span>自定义壁纸</span><span>{props.immersive.customWallpaper ? '已设置' : '选择壁纸'}</span><ChevronRight size={15} /></button>{props.immersive.customWallpaper && <button type="button" className="settings-reset" onClick={() => props.onUpdateImmersive({ customWallpaper: null })}>清除壁纸</button>}</div>}
      {panel === 'sleep' && <div className="settings-panel-body sleep-options">{[[null, '关闭'], [15, '15 分钟'], [30, '30 分钟'], [45, '45 分钟'], [60, '60 分钟']].map(([minutes, label]) => <button type="button" key={String(minutes)} className={!props.sleepAfterCurrent && ((minutes == null && props.sleepTimerRemainingSec == null) || props.sleepTimerRemainingSec === Number(minutes) * 60) ? 'active' : ''} onClick={() => props.onSetSleepTimer(minutes as number | null, false)}><span>{label}</span><small>{minutes == null ? '' : '定时停止'}</small></button>)}<button type="button" className={props.sleepAfterCurrent ? 'active' : ''} onClick={() => props.onSetSleepTimer(null, true)}><span>播完当前歌曲停止</span><small>{props.sleepAfterCurrent ? '已开启' : ''}</small></button><div className="sleep-countdown">剩余 {formatTimer(props.sleepTimerRemainingSec)}</div></div>}
      {panel === 'audio' && <div className="settings-panel-body"><label className="settings-slider"><span>音量<output>{Math.round(props.volume * 100)}%</output></span><input type="range" min="0" max="1" step="0.01" value={props.volume} onChange={(event) => props.onChangeVolume(Number(event.target.value))} /></label><div className="rate-grid">{[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => <button type="button" key={rate} className={props.playbackRate === rate ? 'active' : ''} onClick={() => props.onChangePlaybackRate(rate)}>{rate.toFixed(2)}x</button>)}</div></div>}
      {panel === 'quality' && <div className="settings-panel-body quality-options">{(['128k', '320k', 'flac', 'flac24bit'] as const).map((value) => <button type="button" key={value} className={props.quality === value ? 'active' : ''} onClick={() => props.onChangeQuality(value)}><Headphones size={16} /><span>{value}</span></button>)}</div>}
      {panel === 'lyricEditor' && <div className="settings-panel-body"><textarea className="lyric-editor" value={editor} onChange={(event) => setEditor(event.target.value)} placeholder="在这里编辑 LRC 歌词" /><div className="editor-actions"><button type="button" className="settings-primary" disabled={!props.track} onClick={() => props.track && props.onSaveCustomLyric(props.track.id, editor)}>保存本地覆盖</button><button type="button" className="settings-reset" disabled={!props.track} onClick={() => { setEditor(''); if (props.track) props.onSaveCustomLyric(props.track.id, null) }}>恢复在线原歌词</button></div></div>}
    </aside>
  </div>
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) { return <label className="settings-toggle"><span>{label}</span><input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} /><i /></label> }
