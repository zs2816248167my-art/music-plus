import { ChevronDown, Expand, Heart, ListMusic, Lock, MessageCircle, MoreHorizontal, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Square, Unlock, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { AudioQuality, ImmersiveConfig, LyricResult, PlayMode, Track, TrackListeningSummary } from '../../../shared/ipcTypes'
import CoverImage from '../components/CoverImage'
import type { DesktopAudioAnalyzer } from './audioAnalyzer'
import PlayerSettingsDrawer from './PlayerSettingsDrawer'
import SpatialLyrics from './SpatialLyrics'
import StarfieldCanvas from './StarfieldCanvas'
import VinylDisc from './VinylDisc'
import './immersive.css'
import { extractDominantHue, type LyricRotation } from './starfieldEngine'
import { usePlaybackClock } from '../playbackClock'

export interface ImmersivePlayerProps {
  open: boolean
  track: Track | null
  lyric: LyricResult | null
  customLyric?: string
  playing: boolean
  favorite: boolean
  playMode: PlayMode
  quality: AudioQuality
  volume: number
  muted: boolean
  playbackRate: number
  sleepTimerLabel?: string
  sleepTimerRemainingSec: number | null
  sleepAfterCurrent: boolean
  immersive: ImmersiveConfig
  analyzer: DesktopAudioAnalyzer
  trackSummary: TrackListeningSummary | null
  onClose: () => void
  onTogglePlay: () => void
  onPrev: () => void
  onNext: () => void
  onSeek: (seconds: number) => void
  onToggleFavorite: () => void
  onCyclePlayMode: () => void
  onChangeVolume: (value: number) => void
  onToggleMute: () => void
  onChangePlaybackRate: (rate: number) => void
  onChangeQuality: (quality: AudioQuality) => void
  onSetSleepTimer: (minutes: number | null, afterCurrent?: boolean) => void
  onUpdateImmersive: (patch: Partial<ImmersiveConfig>) => void
  onSaveCustomLyric: (trackId: string, lrc: string | null) => void
  onOpenComments: () => void
  onOpenArtist: (singer: string) => void
  onOpenSongInfo: () => void
  onOpenQueue: () => void
  onAddToPlaylist: () => void
  onDownload: () => void
  onSwitchSource: () => void
  onShare: () => void
  onPickWallpaper: () => void
  proxyImage?: (url: string) => Promise<string>
}

const mo_shi_tu_biao_ying_she: Record<PlayMode, typeof Repeat> = {
  list: Repeat,
  shuffle: Shuffle,
  order: SkipForward,
  single: Repeat1,
  stop: Square,
}

const mo_shi_wen_an_ying_she: Record<PlayMode, string> = {
  list: '列表循环',
  shuffle: '随机播放',
  order: '顺序播放',
  single: '单曲循环',
  stop: '播完停止',
}

export default function ImmersivePlayer(shu_xing: ImmersivePlayerProps) {
  const { currentTime: dang_qian_shi_jian, duration: zong_shi_chang } = usePlaybackClock()
  const [dang_qian_shi_tu, she_zhi_dang_qian_shi_tu] = useState<'disc' | 'lyrics'>('disc')
  const [chou_ti_yi_da_kai, she_zhi_chou_ti_yi_da_kai] = useState(false)
  const [kong_jian_yi_suo_ding, she_zhi_kong_jian_yi_suo_ding] = useState(false)
  const [kong_jian_ke_jian, she_zhi_kong_jian_ke_jian] = useState(true)
  const [tuo_zhuai_shi_jian, she_zhi_tuo_zhuai_shi_jian] = useState<number | null>(null)
  const [zhu_se_diao, she_zhi_zhu_se_diao] = useState(shu_xing.immersive.lyricColor)
  const [tuo_zhuai_xuan_zhuan, she_zhi_tuo_zhuai_xuan_zhuan] = useState<LyricRotation>({ pitch: 0, yaw: 0 })
  const kong_jian_ding_shi_qi_yin_yong = useRef<number | undefined>()
  const kong_jian_xuan_ting_yin_yong = useRef(false)

  useEffect(() => {
    let reng_ran_you_xiao = true
    const ti_qu_se_diao = async () => {
      const yuan_shi_di_zhi = shu_xing.track?.img || ''
      const jie_xi_di_zhi =
        yuan_shi_di_zhi && shu_xing.proxyImage
          ? await shu_xing.proxyImage(yuan_shi_di_zhi).catch(() => yuan_shi_di_zhi)
          : yuan_shi_di_zhi
      const ti_qu_jie_guo = await extractDominantHue(jie_xi_di_zhi, shu_xing.immersive.lyricColor)
      if (reng_ran_you_xiao) she_zhi_zhu_se_diao(ti_qu_jie_guo)
    }
    void ti_qu_se_diao()
    return () => {
      reng_ran_you_xiao = false
    }
  }, [shu_xing.immersive.lyricColor, shu_xing.proxyImage, shu_xing.track?.img])

  useEffect(() => {
    if (!shu_xing.open) return undefined
    const huan_xing_kong_jian = () => {
      she_zhi_kong_jian_ke_jian(true)
      if (kong_jian_ding_shi_qi_yin_yong.current) window.clearTimeout(kong_jian_ding_shi_qi_yin_yong.current)
      kong_jian_ding_shi_qi_yin_yong.current = undefined
      if (!kong_jian_xuan_ting_yin_yong.current && !kong_jian_yi_suo_ding && !chou_ti_yi_da_kai) {
        kong_jian_ding_shi_qi_yin_yong.current = window.setTimeout(() => she_zhi_kong_jian_ke_jian(false), 3000)
      }
    }
    window.addEventListener('mousemove', huan_xing_kong_jian)
    window.addEventListener('pointerdown', huan_xing_kong_jian)
    huan_xing_kong_jian()
    return () => {
      window.removeEventListener('mousemove', huan_xing_kong_jian)
      window.removeEventListener('pointerdown', huan_xing_kong_jian)
      if (kong_jian_ding_shi_qi_yin_yong.current) window.clearTimeout(kong_jian_ding_shi_qi_yin_yong.current)
      kong_jian_ding_shi_qi_yin_yong.current = undefined
    }
  }, [chou_ti_yi_da_kai, kong_jian_yi_suo_ding, shu_xing.open])

  const bao_chi_kong_jian_ke_jian = () => {
    kong_jian_xuan_ting_yin_yong.current = true
    she_zhi_kong_jian_ke_jian(true)
    if (kong_jian_ding_shi_qi_yin_yong.current) window.clearTimeout(kong_jian_ding_shi_qi_yin_yong.current)
    kong_jian_ding_shi_qi_yin_yong.current = undefined
  }
  const shi_fang_kong_jian_xuan_ting = () => {
    kong_jian_xuan_ting_yin_yong.current = false
    she_zhi_kong_jian_ke_jian(true)
    if (!kong_jian_yi_suo_ding && !chou_ti_yi_da_kai) {
      kong_jian_ding_shi_qi_yin_yong.current = window.setTimeout(() => she_zhi_kong_jian_ke_jian(false), 3000)
    }
  }

  if (!shu_xing.open) return null

  const xian_shi_shi_jian = tuo_zhuai_shi_jian ?? dang_qian_shi_jian
  const jin_du_bai_fen_bi = zong_shi_chang > 0 ? Math.min(100, Math.max(0, (xian_shi_shi_jian / zong_shi_chang) * 100)) : 0
  const Mo_shi_tu_biao = mo_shi_tu_biao_ying_she[shu_xing.playMode] ?? Repeat

  const qie_huan_quan_ping = () => {
    if (window.musicPlus?.window?.toggleFullscreen) {
      void window.musicPlus.window.toggleFullscreen()
      return
    }
    if (document.fullscreenElement) void document.exitFullscreen?.()
    else void document.documentElement.requestFullscreen?.()
  }

  return (
    <div
      className={`immersive-player ${kong_jian_ke_jian || chou_ti_yi_da_kai ? 'controls-visible' : 'controls-hidden'} ${dang_qian_shi_tu === 'lyrics' ? 'lyrics-focus' : ''}`}
      onMouseMove={() => she_zhi_kong_jian_ke_jian(true)}
    >
      <StarfieldCanvas
        track={shu_xing.track}
        immersive={shu_xing.immersive}
        analyzer={shu_xing.analyzer}
        playing={shu_xing.playing}
        dominantHue={zhu_se_diao}
        dragRotation={tuo_zhuai_xuan_zhuan}
      />

      <header
        className="immersive-topbar"
        onMouseEnter={bao_chi_kong_jian_ke_jian}
        onMouseLeave={shi_fang_kong_jian_xuan_ting}
      >
        <button
          type="button"
          className="icon-btn"
          aria-label="收起沉浸式播放器"
          title="收起沉浸式播放器 (Esc)"
          onClick={shu_xing.onClose}
        >
          <ChevronDown />
        </button>
        <div className="immersive-title">
          <strong>{shu_xing.track?.name || 'MUSIC++'}</strong>
          <span>{shu_xing.track?.singer || '沉浸式空间播放器'}</span>
        </div>
        <div className="immersive-top-actions">
          <div className="view-switch">
            <button
              type="button"
              className={dang_qian_shi_tu === 'disc' ? 'active' : ''}
              onClick={() => she_zhi_dang_qian_shi_tu('disc')}
            >
              唱片
            </button>
            <button
              type="button"
              className={dang_qian_shi_tu === 'lyrics' ? 'active' : ''}
              onClick={() => she_zhi_dang_qian_shi_tu('lyrics')}
            >
              歌词
            </button>
          </div>
          <button
            type="button"
            className={`icon-btn ${kong_jian_yi_suo_ding ? 'active' : ''}`}
            aria-label={kong_jian_yi_suo_ding ? '解锁控件' : '锁定控件'}
            title={kong_jian_yi_suo_ding ? '已锁定控件常显' : '空闲自动隐藏控件'}
            onClick={() => she_zhi_kong_jian_yi_suo_ding((yuan_zhuang_tai) => !yuan_zhuang_tai)}
          >
            {kong_jian_yi_suo_ding ? <Lock size={17} /> : <Unlock size={17} />}
          </button>
          <button type="button" className="icon-btn" aria-label="全屏切换" title="全屏切换" onClick={qie_huan_quan_ping}>
            <Expand size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="更多设置"
            title="歌词与星空粒子设置"
            onClick={() => she_zhi_chou_ti_yi_da_kai(true)}
          >
            <MoreHorizontal size={18} />
          </button>
        </div>
      </header>

      <main className="immersive-main">
        {dang_qian_shi_tu === 'disc' ? (
          <div className="immersive-split">
            <section className="immersive-vinyl-pane">
              <VinylDisc
                track={shu_xing.track}
                playing={shu_xing.playing}
                onToggleMode={() => she_zhi_dang_qian_shi_tu('lyrics')}
                proxyImage={shu_xing.proxyImage}
              />
            </section>
            <section className="immersive-lyrics-pane">
              <SpatialLyrics
                track={shu_xing.track}
                lyric={shu_xing.lyric}
                customLyric={shu_xing.customLyric}
                time={dang_qian_shi_jian}
                duration={zong_shi_chang}
                playing={shu_xing.playing}
                immersive={shu_xing.immersive}
                onSeek={shu_xing.onSeek}
                onTogglePlay={shu_xing.onTogglePlay}
                onInteraction={() => she_zhi_kong_jian_ke_jian(true)}
                onRotationChange={she_zhi_tuo_zhuai_xuan_zhuan}
              />
            </section>
          </div>
        ) : (
          <SpatialLyrics
            track={shu_xing.track}
            lyric={shu_xing.lyric}
            customLyric={shu_xing.customLyric}
            time={dang_qian_shi_jian}
            duration={zong_shi_chang}
            playing={shu_xing.playing}
            immersive={shu_xing.immersive}
            onSeek={shu_xing.onSeek}
            onTogglePlay={shu_xing.onTogglePlay}
            onInteraction={() => she_zhi_kong_jian_ke_jian(true)}
            onRotationChange={she_zhi_tuo_zhuai_xuan_zhuan}
          />
        )}
      </main>

      <footer
        className="immersive-dock"
        onMouseEnter={bao_chi_kong_jian_ke_jian}
        onMouseLeave={shi_fang_kong_jian_xuan_ting}
      >
        <div className="immersive-progress">
          <input
            aria-label="播放进度"
            type="range"
            min="0"
            max={zong_shi_chang || 0}
            step="0.05"
            value={xian_shi_shi_jian}
            onChange={(shi_jian) => she_zhi_tuo_zhuai_shi_jian(Number(shi_jian.target.value))}
            onPointerUp={(shi_jian) => {
              const mu_biao_shi_jian = Number((shi_jian.currentTarget as HTMLInputElement).value)
              she_zhi_tuo_zhuai_shi_jian(null)
              shu_xing.onSeek(mu_biao_shi_jian)
            }}
            onKeyUp={(shi_jian) => {
              const mu_biao_shi_jian = Number((shi_jian.currentTarget as HTMLInputElement).value)
              she_zhi_tuo_zhuai_shi_jian(null)
              shu_xing.onSeek(mu_biao_shi_jian)
            }}
            style={{ '--progress': `${jin_du_bai_fen_bi}%` } as CSSProperties}
          />
        </div>

        <div className="dock-track">
          <div
            className="dock-cover"
            onClick={() => she_zhi_dang_qian_shi_tu((yuan_shi_tu) => (yuan_shi_tu === 'disc' ? 'lyrics' : 'disc'))}
            role="button"
            tabIndex={0}
          >
            <CoverImage
              src={shu_xing.track?.img}
              alt={`${shu_xing.track?.name || '歌曲'}封面`}
              proxyImage={shu_xing.proxyImage}
            />
          </div>
          <div className="dock-meta">
            <strong>{shu_xing.track?.name || '未选择歌曲'}</strong>
            <span>{shu_xing.track?.singer || '选择歌曲开始播放'}</span>
          </div>
          <span className="dock-time">
            {ge_shi_hua_shi_chang(xian_shi_shi_jian)} / {ge_shi_hua_shi_chang(zong_shi_chang)}
          </span>
        </div>

        <div className="dock-controls">
          <button
            type="button"
            className="icon-btn"
            aria-label={`切换循环模式：${mo_shi_wen_an_ying_she[shu_xing.playMode]}`}
            title={mo_shi_wen_an_ying_she[shu_xing.playMode]}
            onClick={shu_xing.onCyclePlayMode}
          >
            <Mo_shi_tu_biao size={18} />
          </button>
          <button type="button" className="icon-btn" aria-label="上一首" title="上一首" onClick={shu_xing.onPrev}>
            <SkipBack size={19} />
          </button>
          <button
            type="button"
            className="play-button"
            aria-label={shu_xing.playing ? '暂停' : '播放'}
            onClick={shu_xing.onTogglePlay}
          >
            {shu_xing.playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}
          </button>
          <button type="button" className="icon-btn" aria-label="下一首" title="下一首" onClick={shu_xing.onNext}>
            <SkipForward size={19} />
          </button>
          <button type="button" className="icon-btn" aria-label="播放队列" title="播放队列" onClick={shu_xing.onOpenQueue}>
            <ListMusic size={18} />
          </button>
        </div>

        <div className="dock-actions">
          <button
            type="button"
            className={`icon-btn ${shu_xing.favorite ? 'is-favorite' : ''}`}
            aria-label={shu_xing.favorite ? '取消喜欢' : '喜欢'}
            title={shu_xing.favorite ? '取消喜欢' : '喜欢'}
            onClick={shu_xing.onToggleFavorite}
          >
            <Heart size={18} fill={shu_xing.favorite ? 'currentColor' : 'none'} />
          </button>
          <button type="button" className="icon-btn" aria-label="评论" title="歌曲评论" onClick={shu_xing.onOpenComments}>
            <MessageCircle size={18} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={shu_xing.muted ? '取消静音' : '静音'}
            title={shu_xing.muted ? '取消静音' : '静音'}
            onClick={shu_xing.onToggleMute}
          >
            {shu_xing.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="更多设置"
            title="歌词与星空粒子设置"
            onClick={() => she_zhi_chou_ti_yi_da_kai(true)}
          >
            <MoreHorizontal size={18} />
          </button>
        </div>
      </footer>

      <PlayerSettingsDrawer {...shu_xing} open={chou_ti_yi_da_kai} onClose={() => she_zhi_chou_ti_yi_da_kai(false)} />
    </div>
  )
}

const ge_shi_hua_shi_chang = (miao_shu: number) => {
  if (!Number.isFinite(miao_shu) || miao_shu < 0) return '0:00'
  return `${Math.floor(miao_shu / 60)}:${String(Math.floor(miao_shu % 60)).padStart(2, '0')}`
}
