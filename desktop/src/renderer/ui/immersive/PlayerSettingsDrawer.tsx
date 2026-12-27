import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Clock3, Download, FolderPlus, Heart, Headphones, ListMusic, MessageCircle, Pencil, RotateCcw, Share2, SlidersHorizontal, Sparkles, Timer, X } from 'lucide-react'
import type { AudioQuality, ImmersiveConfig, PlayMode, Track, TrackListeningSummary } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'

type Mian_ban_lei_xing = 'main' | 'appearance' | 'typography' | 'sleep' | 'audio' | 'quality' | 'lyricEditor'

export interface PlayerSettingsDrawerProps {
  open: boolean
  initialPanel?: Mian_ban_lei_xing
  track: Track | null
  favorite: boolean
  playMode: PlayMode
  quality: AudioQuality
  volume: number
  playbackRate: number
  immersive: ImmersiveConfig
  customLyric?: string
  lyric?: { lyric?: string; tlyric?: string; rlyric?: string } | null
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
  onExportCustomLyric?: (content: string) => void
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

const mian_ban_biao_ti_ying_she: Record<Mian_ban_lei_xing, string> = {
  main: '播放设置',
  appearance: '歌词与星空粒子特效',
  typography: '歌词排版与翻译',
  sleep: '睡眠定时',
  audio: '音量与倍速播放',
  quality: '切换音质',
  lyricEditor: '编辑歌词',
}
const yu_she_yan_se_lie_biao = ['#A8F6FF', '#FFFFFF', '#FFE7A6', '#FF9FCF', '#9CFFDF']
const ge_shi_hua_ri_qi = (shi_jian_chuo: number | null | undefined) =>
  shi_jian_chuo ? new Date(shi_jian_chuo).toLocaleDateString('zh-CN') : '暂无记录'
const ge_shi_hua_dao_ji_shi = (sheng_yu_miao_shu: number | null) =>
  sheng_yu_miao_shu == null
    ? '未开启'
    : `${Math.max(0, Math.floor(sheng_yu_miao_shu / 60))}:${String(Math.max(0, Math.floor(sheng_yu_miao_shu % 60))).padStart(2, '0')}`

export default function PlayerSettingsDrawer(shu_xing: PlayerSettingsDrawerProps) {
  const [dang_qian_mian_ban, she_zhi_dang_qian_mian_ban] = useState<Mian_ban_lei_xing>('main')
  const [shi_fou_ke_jian, she_zhi_shi_fou_ke_jian] = useState(shu_xing.open)
  const [ge_ci_bian_ji_nei_rong, she_zhi_ge_ci_bian_ji_nei_rong] = useState(shu_xing.customLyric || '')
  const [zhan_kai_fen_zu, she_zhi_zhan_kai_fen_zu] = useState<Record<string, boolean>>({
    basic: true,
    particles: false,
    terrain: false,
    spectrum: false,
  })
  useEffect(() => {
    if (shu_xing.open) {
      she_zhi_dang_qian_mian_ban(shu_xing.initialPanel ?? 'main')
      she_zhi_shi_fou_ke_jian(true)
    } else {
      she_zhi_shi_fou_ke_jian(false)
    }
  }, [shu_xing.open, shu_xing.initialPanel])
  useEffect(() => she_zhi_ge_ci_bian_ji_nei_rong(shu_xing.customLyric || ''), [shu_xing.customLyric])
  if (!shi_fou_ke_jian) return null
  const shi_jue_can_shu = shu_xing.immersive.reactiveVisuals
  const geng_xin_shi_jue_can_shu = (bu_ding: Partial<ImmersiveConfig['reactiveVisuals']>) =>
    shu_xing.onUpdateImmersive({ reactiveVisuals: { ...shi_jue_can_shu, ...bu_ding } })
  const guan_bi_bing_zhi_xing = (dong_zuo: () => void) => () => {
    shu_xing.onClose()
    dong_zuo()
  }
  const xuan_ran_she_zhi_hang = (
    tu_biao_jie_dian: ReactNode,
    biao_qian_wen_ben: string,
    dian_ji_hui_diao: () => void,
    fu_jia_zhi?: string,
    shi_fou_jin_yong = false,
  ) => (
    <button type="button" className="settings-row" disabled={shi_fou_jin_yong} onClick={dian_ji_hui_diao}>
      <span className="settings-row-icon">{tu_biao_jie_dian}</span>
      <span>{biao_qian_wen_ben}</span>
      {fu_jia_zhi && <small>{fu_jia_zhi}</small>}
      <ChevronRight size={15} />
    </button>
  )
  const xuan_ran_hua_kuai = (
    biao_qian_wen_ben: string,
    can_shu_jian: keyof typeof shi_jue_can_shu,
    zui_xiao_zhi: number,
    zui_da_zhi: number,
    bu_jin = 0.01,
  ) => (
    <label className="settings-slider">
      <span>
        {biao_qian_wen_ben}
        <output>{String(shi_jue_can_shu[can_shu_jian])}</output>
      </span>
      <input
        type="range"
        min={zui_xiao_zhi}
        max={zui_da_zhi}
        step={bu_jin}
        value={Number(shi_jue_can_shu[can_shu_jian])}
        onChange={(shi_jian) => geng_xin_shi_jue_can_shu({ [can_shu_jian]: Number(shi_jian.target.value) })}
      />
    </label>
  )
  return (
    <div
      className="settings-drawer-backdrop"
      onMouseDown={(shi_jian) => {
        if (shi_jian.target === shi_jian.currentTarget) shu_xing.onClose()
      }}
    >
      <aside className="player-settings-drawer" aria-label="播放设置">
        <header className="settings-drawer-header">
          {dang_qian_mian_ban !== 'main' && (
            <button
              type="button"
              className="icon-btn settings-drawer-back"
              aria-label="返回"
              title="返回播放设置"
              onClick={() => she_zhi_dang_qian_mian_ban('main')}
            >
              <ChevronLeft />
            </button>
          )}
          <h2>{mian_ban_biao_ti_ying_she[dang_qian_mian_ban]}</h2>
          <button type="button" className="icon-btn" aria-label="关闭" onClick={shu_xing.onClose}>
            <X />
          </button>
        </header>
        {dang_qian_mian_ban === 'main' && (
          <div className="settings-main">
            <div className="settings-song-head">
              <div className="settings-cover">
                <CoverImage src={shu_xing.track?.img} alt="" proxyImage={shu_xing.proxyImage} />
              </div>
              <div>
                <strong>{shu_xing.track?.name || '还没有播放的歌曲'}</strong>
                <span>{shu_xing.track?.singer || '选择歌曲后开始聆听'}</span>
              </div>
              <button
                type="button"
                className={`favorite-pill ${shu_xing.favorite ? 'is-favorite' : ''}`}
                disabled={!shu_xing.track}
                onClick={shu_xing.onToggleFavorite}
              >
                <Heart size={16} fill={shu_xing.favorite ? 'currentColor' : 'none'} />
                {shu_xing.favorite ? '已喜欢' : '喜欢'}
              </button>
            </div>
            {shu_xing.track && (
              <div className="settings-stats">
                <span>
                  首次听歌<strong>{ge_shi_hua_ri_qi(shu_xing.trackSummary?.firstPlayedAt || null)}</strong>
                </span>
                <span>
                  已听次数<strong>{shu_xing.trackSummary?.playCount || 0} 遍</strong>
                </span>
              </div>
            )}
            <div className="settings-quick-actions">
              <button type="button" onClick={guan_bi_bing_zhi_xing(shu_xing.onAddToPlaylist)}>
                <FolderPlus />
                <span>收藏到歌单</span>
              </button>
              <button type="button" onClick={guan_bi_bing_zhi_xing(shu_xing.onDownload)}>
                <Download />
                <span>下载歌曲</span>
              </button>
              <button type="button" onClick={guan_bi_bing_zhi_xing(shu_xing.onShare)}>
                <Share2 />
                <span>分享链接</span>
              </button>
              <button type="button" onClick={() => she_zhi_dang_qian_mian_ban('sleep')}>
                <Timer />
                <span>睡眠定时</span>
              </button>
            </div>
            <div className="settings-section">
              {xuan_ran_she_zhi_hang(
                <Headphones />,
                '专辑与歌手百科',
                guan_bi_bing_zhi_xing(shu_xing.onOpenSongInfo),
                shu_xing.track?.albumName || '暂无专辑信息',
                !shu_xing.track,
              )}
              {xuan_ran_she_zhi_hang(
                <Sparkles />,
                '歌手主页',
                guan_bi_bing_zhi_xing(() => shu_xing.onOpenArtist(shu_xing.track?.singer || '')),
                shu_xing.track?.singer,
                !shu_xing.track,
              )}
              {xuan_ran_she_zhi_hang(<ListMusic />, '播放队列', guan_bi_bing_zhi_xing(shu_xing.onOpenQueue))}
              {xuan_ran_she_zhi_hang(<MessageCircle />, '评论', guan_bi_bing_zhi_xing(shu_xing.onOpenComments))}
              {xuan_ran_she_zhi_hang(<Headphones />, '切换音质', () => she_zhi_dang_qian_mian_ban('quality'), shu_xing.quality)}
              {xuan_ran_she_zhi_hang(<RotateCcw />, '手动换源', shu_xing.onSwitchSource, undefined, !shu_xing.track)}
              {xuan_ran_she_zhi_hang(
                <SlidersHorizontal />,
                '音量与倍速播放',
                () => she_zhi_dang_qian_mian_ban('audio'),
                `${Math.round(shu_xing.volume * 100)}% · ${shu_xing.playbackRate.toFixed(2)}x`,
              )}
              {xuan_ran_she_zhi_hang(
                <Sparkles />,
                '歌词显示',
                () =>
                  shu_xing.onUpdateImmersive({
                    lyricDisplayMode: shu_xing.immersive.lyricDisplayMode === 'single' ? 'multiple' : 'single',
                  }),
                shu_xing.immersive.lyricDisplayMode === 'single' ? '单句歌词' : '多排歌词',
              )}
              {xuan_ran_she_zhi_hang(
                <Sparkles />,
                '歌词与星空粒子特效',
                () => she_zhi_dang_qian_mian_ban('appearance'),
                shu_xing.immersive.lyricColor,
              )}
              {xuan_ran_she_zhi_hang(<Pencil />, '歌词排版与翻译', () => she_zhi_dang_qian_mian_ban('typography'))}
              {xuan_ran_she_zhi_hang(<Pencil />, '编辑歌词', () => she_zhi_dang_qian_mian_ban('lyricEditor'), undefined, !shu_xing.track)}
              {xuan_ran_she_zhi_hang(
                <Clock3 />,
                '睡眠定时',
                () => she_zhi_dang_qian_mian_ban('sleep'),
                shu_xing.sleepTimerLabel || ge_shi_hua_dao_ji_shi(shu_xing.sleepTimerRemainingSec),
              )}
            </div>
          </div>
        )}
        {dang_qian_mian_ban === 'appearance' && (
          <div className="settings-panel-body">
            <div className="color-presets">
              {yu_she_yan_se_lie_biao.map((yan_se) => (
                <button
                  type="button"
                  key={yan_se}
                  aria-label={`使用颜色 ${yan_se}`}
                  className="color-swatch"
                  style={{ background: yan_se }}
                  onClick={() => shu_xing.onUpdateImmersive({ lyricColor: yan_se })}
                />
              ))}
              <label className="color-picker">
                <input
                  type="color"
                  value={shu_xing.immersive.lyricColor}
                  onChange={(shi_jian) => shu_xing.onUpdateImmersive({ lyricColor: shi_jian.target.value })}
                />
              </label>
            </div>
            <Kai_guan_hang
              biao_qian="总特效开关"
              dang_qian_zhi={shu_xing.immersive.visualEffectsEnabled}
              bian_geng_hui_diao={(xin_zhi) => shu_xing.onUpdateImmersive({ visualEffectsEnabled: xin_zhi })}
            />
            <Kai_guan_hang
              biao_qian="歌词空间旋转"
              dang_qian_zhi={shu_xing.immersive.lyricMotionEnabled}
              bian_geng_hui_diao={(xin_zhi) => shu_xing.onUpdateImmersive({ lyricMotionEnabled: xin_zhi })}
            />
            <Kai_guan_hang
              biao_qian="歌词律动"
              dang_qian_zhi={shu_xing.immersive.lyricPulseEnabled}
              bian_geng_hui_diao={(xin_zhi) => shu_xing.onUpdateImmersive({ lyricPulseEnabled: xin_zhi })}
            />
            <Kai_guan_hang
              biao_qian="星空律动"
              dang_qian_zhi={shu_xing.immersive.starPulseEnabled}
              bian_geng_hui_diao={(xin_zhi) => shu_xing.onUpdateImmersive({ starPulseEnabled: xin_zhi })}
            />
            <Kai_guan_hang
              biao_qian="动态背景"
              dang_qian_zhi={shu_xing.immersive.backgroundMotion}
              bian_geng_hui_diao={(xin_zhi) => shu_xing.onUpdateImmersive({ backgroundMotion: xin_zhi })}
            />
            <Kai_guan_hang
              biao_qian="跟随系统减少动画"
              dang_qian_zhi={shu_xing.immersive.respectReducedMotion}
              bian_geng_hui_diao={(xin_zhi) => shu_xing.onUpdateImmersive({ respectReducedMotion: xin_zhi })}
            />
            <label className="settings-select-row">
              <span>粒子画质</span>
              <select
                value={shu_xing.immersive.particleQuality}
                onChange={(shi_jian) =>
                  shu_xing.onUpdateImmersive({ particleQuality: shi_jian.target.value as ImmersiveConfig['particleQuality'] })
                }
              >
                <option value="auto">自动 · 18000 (推荐)</option>
                <option value="low">低 · 6000</option>
                <option value="high">高 · 48000</option>
                <option value="off">关闭</option>
              </select>
            </label>
            {(['basic', 'particles', 'terrain', 'spectrum'] as const).map((fen_zu_jian) => (
              <div className="settings-accordion" key={fen_zu_jian}>
                <button
                  type="button"
                  onClick={() => she_zhi_zhan_kai_fen_zu((yuan_zhuang_tai) => ({ ...yuan_zhuang_tai, [fen_zu_jian]: !yuan_zhuang_tai[fen_zu_jian] }))}
                >
                  {fen_zu_jian === 'basic'
                    ? '基础画面'
                    : fen_zu_jian === 'particles'
                      ? '粒子与光影'
                      : fen_zu_jian === 'terrain'
                        ? '音域地形'
                        : '频谱响应'}
                  <ChevronRight className={zhan_kai_fen_zu[fen_zu_jian] ? 'expanded' : ''} size={15} />
                </button>
                {zhan_kai_fen_zu[fen_zu_jian] && (
                  <div className="settings-accordion-body">
                    {fen_zu_jian === 'basic' && (
                      <>
                        {xuan_ran_hua_kuai('强度', 'intensity', 0, 1)}
                        {xuan_ran_hua_kuai('景深', 'depth', 0, 1)}
                        {xuan_ran_hua_kuai('背景压暗', 'backgroundDim', 0, 1)}
                      </>
                    )}
                    {fen_zu_jian === 'particles' && (
                      <>
                        <Kai_guan_hang
                          biao_qian="星河与银河盘"
                          dang_qian_zhi={shi_jue_can_shu.starRiver}
                          bian_geng_hui_diao={(xin_zhi) => geng_xin_shi_jue_can_shu({ starRiver: xin_zhi })}
                        />
                        <Kai_guan_hang
                          biao_qian="物理星晕与溢光"
                          dang_qian_zhi={shi_jue_can_shu.particleGlow}
                          bian_geng_hui_diao={(xin_zhi) => geng_xin_shi_jue_can_shu({ particleGlow: xin_zhi })}
                        />
                        <Kai_guan_hang
                          biao_qian="偶发流星"
                          dang_qian_zhi={shi_jue_can_shu.meteorsEnabled ?? true}
                          bian_geng_hui_diao={(xin_zhi) => geng_xin_shi_jue_can_shu({ meteorsEnabled: xin_zhi })}
                        />
                        {xuan_ran_hua_kuai('粒子大小', 'particleSize', 0.5, 2)}
                        {xuan_ran_hua_kuai('速度', 'speed', 0, 2)}
                        {xuan_ran_hua_kuai('扭转', 'twist', -1, 1)}
                        {xuan_ran_hua_kuai('溢光', 'bloom', 0, 1.5)}
                        {xuan_ran_hua_kuai('离散', 'scatter', 0, 1)}
                        {xuan_ran_hua_kuai('色彩张力', 'colorTension', 0, 2)}
                      </>
                    )}
                    {fen_zu_jian === 'terrain' && (
                      <>
                        <Kai_guan_hang
                          biao_qian="启用音域地形"
                          dang_qian_zhi={shi_jue_can_shu.terrainEnabled}
                          bian_geng_hui_diao={(xin_zhi) => geng_xin_shi_jue_can_shu({ terrainEnabled: xin_zhi })}
                        />
                        {xuan_ran_hua_kuai('地形高度', 'terrainHeight', 0, 1)}
                        {xuan_ran_hua_kuai('地形深度', 'terrainDepth', 0, 1)}
                        {xuan_ran_hua_kuai('地平线', 'terrainOffset', 0.5, 1)}
                      </>
                    )}
                    {fen_zu_jian === 'spectrum' && (
                      <>
                        <Kai_guan_hang
                          biao_qian="启用频谱柱"
                          dang_qian_zhi={shi_jue_can_shu.spectrumEnabled}
                          bian_geng_hui_diao={(xin_zhi) => geng_xin_shi_jue_can_shu({ spectrumEnabled: xin_zhi })}
                        />
                        {xuan_ran_hua_kuai('Kick 灵敏度', 'kickSensitivity', 0.25, 3)}
                        {xuan_ran_hua_kuai('低频范围', 'kickLowHz', 20, 120, 1)}
                        {xuan_ran_hua_kuai('高频范围', 'kickHighHz', 80, 320, 1)}
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
            <button
              type="button"
              className="settings-reset"
              onClick={() =>
                shu_xing.onUpdateImmersive({
                  reactiveVisuals: {
                    ...shi_jue_can_shu,
                    intensity: 0.85,
                    depth: 0.2,
                    backgroundDim: 0.2,
                    starRiver: true,
                    particleGlow: true,
                    meteorsEnabled: true,
                    particleSize: 1,
                    speed: 1,
                    twist: 0,
                    scatter: 0,
                    colorTension: 1.1,
                    bloom: 0.62,
                    terrainHeight: 0.55,
                    terrainDepth: 0.6,
                    terrainOffset: 0.78,
                    kickSensitivity: 1,
                    kickLowHz: 45,
                    kickHighHz: 170,
                  },
                })
              }
            >
              <RotateCcw size={14} /> 恢复默认参数
            </button>
          </div>
        )}
        {dang_qian_mian_ban === 'typography' && (
          <div className="settings-panel-body">
            <label className="settings-select-row">
              <span>显示模式</span>
              <select
                value={shu_xing.immersive.lyricDisplayMode}
                onChange={(shi_jian) =>
                  shu_xing.onUpdateImmersive({ lyricDisplayMode: shi_jian.target.value as ImmersiveConfig['lyricDisplayMode'] })
                }
              >
                <option value="multiple">多排歌词</option>
                <option value="single">单句歌词</option>
              </select>
            </label>
            <label className="settings-slider">
              <span>
                字号<output>{shu_xing.immersive.lyricFontSize}px</output>
              </span>
              <input
                type="range"
                min="18"
                max="44"
                value={shu_xing.immersive.lyricFontSize}
                onChange={(shi_jian) => shu_xing.onUpdateImmersive({ lyricFontSize: Number(shi_jian.target.value) })}
              />
            </label>
            <label className="settings-select-row">
              <span>字体</span>
              <select
                value={shu_xing.immersive.lyricFontFamily}
                onChange={(shi_jian) =>
                  shu_xing.onUpdateImmersive({ lyricFontFamily: shi_jian.target.value as ImmersiveConfig['lyricFontFamily'] })
                }
              >
                <option value="default">系统默认</option>
                <option value="serif">衬线</option>
                <option value="mono">等宽</option>
                <option value="rounded">圆体</option>
              </select>
            </label>
            <div className="segmented-control">
              {(['left', 'center', 'right'] as const).map((dui_qi_fang_shi) => (
                <button
                  type="button"
                  key={dui_qi_fang_shi}
                  className={shu_xing.immersive.lyricAlign === dui_qi_fang_shi ? 'active' : ''}
                  onClick={() => shu_xing.onUpdateImmersive({ lyricAlign: dui_qi_fang_shi })}
                >
                  {dui_qi_fang_shi === 'left' ? '左' : dui_qi_fang_shi === 'center' ? '中' : '右'}
                </button>
              ))}
            </div>
            <p className="settings-hint">全屏纯歌词生效；唱片分栏默认左对齐</p>
            <Kai_guan_hang
              biao_qian="显示译文"
              dang_qian_zhi={shu_xing.immersive.showTranslation}
              bian_geng_hui_diao={(xin_zhi) => shu_xing.onUpdateImmersive({ showTranslation: xin_zhi })}
            />
            <Kai_guan_hang
              biao_qian="显示罗马音"
              dang_qian_zhi={shu_xing.immersive.showRoma}
              bian_geng_hui_diao={(xin_zhi) => shu_xing.onUpdateImmersive({ showRoma: xin_zhi })}
            />
            <Kai_guan_hang
              biao_qian="简繁转换"
              dang_qian_zhi={shu_xing.immersive.s2t}
              bian_geng_hui_diao={(xin_zhi) => shu_xing.onUpdateImmersive({ s2t: xin_zhi })}
            />
            <button type="button" className="settings-row" onClick={guan_bi_bing_zhi_xing(shu_xing.onPickWallpaper)}>
              <span>自定义壁纸</span>
              <span>{shu_xing.immersive.customWallpaper ? '已设置' : '选择壁纸'}</span>
              <ChevronRight size={15} />
            </button>
            {shu_xing.immersive.customWallpaper && (
              <button type="button" className="settings-reset" onClick={() => shu_xing.onUpdateImmersive({ customWallpaper: null })}>
                清除壁纸
              </button>
            )}
          </div>
        )}
        {dang_qian_mian_ban === 'sleep' && (
          <div className="settings-panel-body sleep-options">
            {[
              [null, '关闭'],
              [15, '15 分钟'],
              [30, '30 分钟'],
              [45, '45 分钟'],
              [60, '60 分钟'],
            ].map(([fen_zhong_shu, xuan_xiang_wen_ben]) => (
              <button
                type="button"
                key={String(fen_zhong_shu)}
                className={
                  !shu_xing.sleepAfterCurrent &&
                  ((fen_zhong_shu == null && shu_xing.sleepTimerRemainingSec == null) ||
                    shu_xing.sleepTimerRemainingSec === Number(fen_zhong_shu) * 60)
                    ? 'active'
                    : ''
                }
                onClick={() => shu_xing.onSetSleepTimer(fen_zhong_shu as number | null, false)}
              >
                <span>{xuan_xiang_wen_ben}</span>
                <small>{fen_zhong_shu == null ? '' : '定时停止'}</small>
              </button>
            ))}
            <button
              type="button"
              className={shu_xing.sleepAfterCurrent ? 'active' : ''}
              onClick={() => shu_xing.onSetSleepTimer(null, true)}
            >
              <span>播完当前歌曲停止</span>
              <small>{shu_xing.sleepAfterCurrent ? '已开启' : ''}</small>
            </button>
            <div className="sleep-countdown">剩余 {ge_shi_hua_dao_ji_shi(shu_xing.sleepTimerRemainingSec)}</div>
          </div>
        )}
        {dang_qian_mian_ban === 'audio' && (
          <div className="settings-panel-body">
            <label className="settings-slider">
              <span>
                音量<output>{Math.round(shu_xing.volume * 100)}%</output>
              </span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={shu_xing.volume}
                onChange={(shi_jian) => shu_xing.onChangeVolume(Number(shi_jian.target.value))}
              />
            </label>
            <div className="rate-grid">
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((bei_su_zhi) => (
                <button
                  type="button"
                  key={bei_su_zhi}
                  className={shu_xing.playbackRate === bei_su_zhi ? 'active' : ''}
                  onClick={() => shu_xing.onChangePlaybackRate(bei_su_zhi)}
                >
                  {bei_su_zhi.toFixed(2)}x
                </button>
              ))}
            </div>
          </div>
        )}
        {dang_qian_mian_ban === 'quality' && (
          <div className="settings-panel-body quality-options">
            {(['128k', '320k', 'flac', 'flac24bit'] as const).map((yin_zhi_zhi) => (
              <button
                type="button"
                key={yin_zhi_zhi}
                className={shu_xing.quality === yin_zhi_zhi ? 'active' : ''}
                onClick={() => shu_xing.onChangeQuality(yin_zhi_zhi)}
              >
                <Headphones size={16} />
                <span>{yin_zhi_zhi}</span>
              </button>
            ))}
          </div>
        )}
        {dang_qian_mian_ban === 'lyricEditor' && (
          <div className="settings-panel-body">
            <textarea
              className="lyric-editor"
              value={ge_ci_bian_ji_nei_rong}
              onChange={(shi_jian) => she_zhi_ge_ci_bian_ji_nei_rong(shi_jian.target.value)}
              placeholder="在这里编辑 LRC 歌词"
            />
            <div className="editor-actions">
              <button
                type="button"
                className="settings-primary"
                disabled={!shu_xing.track}
                onClick={() => shu_xing.track && shu_xing.onSaveCustomLyric(shu_xing.track.id, ge_ci_bian_ji_nei_rong)}
              >
                保存本地覆盖
              </button>
              <button
                type="button"
                className="settings-reset"
                disabled={!shu_xing.track}
                onClick={() => {
                  she_zhi_ge_ci_bian_ji_nei_rong('')
                  if (shu_xing.track) shu_xing.onSaveCustomLyric(shu_xing.track.id, null)
                }}
              >
                恢复在线原歌词
              </button>
              <button
                type="button"
                className="settings-reset"
                disabled={!shu_xing.onExportCustomLyric || !(ge_ci_bian_ji_nei_rong.trim() || shu_xing.lyric?.lyric?.trim())}
                onClick={() => shu_xing.onExportCustomLyric?.(ge_ci_bian_ji_nei_rong.trim() ? ge_ci_bian_ji_nei_rong : shu_xing.lyric?.lyric ?? '')}
              >
                导出 .lrc
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}

function Kai_guan_hang({
  biao_qian,
  dang_qian_zhi,
  bian_geng_hui_diao,
}: {
  biao_qian: string
  dang_qian_zhi: boolean
  bian_geng_hui_diao: (xin_zhi: boolean) => void
}) {
  return (
    <label className="settings-toggle">
      <span>{biao_qian}</span>
      <input
        type="checkbox"
        checked={dang_qian_zhi}
        onChange={(shi_jian) => bian_geng_hui_diao(shi_jian.target.checked)}
      />
      <i />
    </label>
  )
}
