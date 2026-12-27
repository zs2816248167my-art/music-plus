import { useEffect, useState } from 'react'
import { Clock3, FolderPlus, Heart, ListMusic, Maximize2, MessageCircle, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Square, Volume2, VolumeX } from 'lucide-react'
import type { AudioQuality, PlayMode, Track } from '../../../shared/ipcTypes'
import { fmt } from '../utils'
import { desktopAudioAnalyzer, type DesktopAudioAnalyzer } from '../immersive/audioAnalyzer'
import { chuang_jian_ci_xi_shi_jian, chu_fa_bo_fang_chong_ji_bo, chu_fa_xin_xing_li_zi } from '../motion/dian_ji_fan_kui'
import MiniSpectrumCanvas from './MiniSpectrumCanvas'
import CoverImage from './CoverImage'
import { usePlaybackClock } from '../playbackClock'

export interface PlayerBarProps {
  analyzer?: DesktopAudioAnalyzer
  enableAudioReactiveUi?: boolean
  enable3DEffects?: boolean
  track: Track | null
  playing: boolean
  volume: number
  muted: boolean
  playMode: PlayMode
  quality?: AudioQuality
  queueCount?: number
  liked?: boolean
  lyricActive?: boolean
  playbackRate?: number
  sleepRemaining?: number
  sleepAfterCurrent?: boolean
  proxyImage?: (url: string) => Promise<string>
  onToggle?: () => void
  onNext?: () => void
  onPrevious?: () => void
  onSeek?: (time: number) => void
  onVolumeChange?: (volume: number) => void
  onMuteToggle?: () => void
  onModeChange?: (mode: PlayMode) => void
  onQualityClick?: () => void
  onQueueClick?: () => void
  onLyricsClick?: () => void
  onLike?: () => void
  onComments?: () => void
  onAddToPlaylist?: () => void
  onTrackClick?: () => void
  onArtistClick?: () => void
  onSleepClick?: () => void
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

const bo_fang_mo_shi_lie_biao: PlayMode[] = ['list', 'shuffle', 'order', 'single', 'stop']

export default function PlayerBar({
  analyzer: fen_xi_qi = desktopAudioAnalyzer,
  enableAudioReactiveUi: yin_pin_lv_dong = true,
  enable3DEffects: li_ti = true,
  track: dang_qian_qu_mu,
  playing: zheng_zai_bo_fang,
  volume: yin_liang_zhi,
  muted: shi_fou_jing_yin,
  playMode: bo_fang_mo_shi,
  quality: yin_zhi_deng_ji = '320k',
  queueCount: dui_lie_qu_mu_shu = 0,
  liked: shi_fou_xi_huan = false,
  lyricActive: ge_ci_yi_zhan_kai = false,
  playbackRate: bo_fang_bei_su = 1,
  sleepRemaining: shui_mian_sheng_yu_miao_shu,
  sleepAfterCurrent: bo_wan_dang_qian_ting_zhi = false,
  proxyImage: dai_li_tu_pian,
  onToggle: qie_huan_bo_fang_zhuang_tai,
  onNext: xia_yi_shou,
  onPrevious: shang_yi_shou,
  onSeek: tiao_zhuan_jin_du,
  onVolumeChange: bian_geng_yin_liang,
  onMuteToggle: qie_huan_jing_yin,
  onModeChange: bian_geng_bo_fang_mo_shi,
  onQualityClick: dian_ji_yin_zhi,
  onQueueClick: dian_ji_dui_lie,
  onLyricsClick: dian_ji_ge_ci,
  onLike: dian_ji_xi_huan,
  onComments: dian_ji_ping_lun,
  onAddToPlaylist: tian_jia_dao_ge_dan,
  onTrackClick: dian_ji_qu_mu_ming,
  onArtistClick: dian_ji_ge_shou_ming,
  onSleepClick: dian_ji_shui_mian_ding_shi,
}: PlayerBarProps) {
  const {
    currentTime: dang_qian_shi_jian,
    duration: zong_shi_chang,
    buffered: yi_huan_chong_shi_chang,
  } = usePlaybackClock()
  const [tuo_zhuai_shi_jian, she_zhi_tuo_zhuai_shi_jian] = useState<number | null>(null)
  const [xuan_ting_jin_du_tiao, she_zhi_xuan_ting_jin_du_tiao] = useState(false)

  useEffect(() => {
    she_zhi_tuo_zhuai_shi_jian(null)
  }, [dang_qian_qu_mu?.id])

  const xian_shi_shi_jian = tuo_zhuai_shi_jian ?? dang_qian_shi_jian
  const bo_fang_jin_du_bai_fen_bi =
    zong_shi_chang > 0 ? Math.min(100, Math.max(0, (xian_shi_shi_jian / zong_shi_chang) * 100)) : 0
  const huan_chong_jin_du_bai_fen_bi =
    zong_shi_chang > 0 ? Math.min(100, Math.max(0, (yi_huan_chong_shi_chang / zong_shi_chang) * 100)) : 0
  const Mo_shi_tu_biao = mo_shi_tu_biao_ying_she[bo_fang_mo_shi] ?? Repeat

  const xun_huan_qie_huan_mo_shi = () => {
    const xia_yi_mo_shi =
      bo_fang_mo_shi_lie_biao[(bo_fang_mo_shi_lie_biao.indexOf(bo_fang_mo_shi) + 1) % bo_fang_mo_shi_lie_biao.length]
    bian_geng_bo_fang_mo_shi?.(xia_yi_mo_shi)
  }

  return (
    <footer className="app-player" data-3d={li_ti ? 'on' : 'off'}>
      <MiniSpectrumCanvas analyzer={fen_xi_qi} playing={zheng_zai_bo_fang} enabled={yin_pin_lv_dong} paused={ge_ci_yi_zhan_kai} />
      <div
        className={`player-progress ${xuan_ting_jin_du_tiao || tuo_zhuai_shi_jian !== null ? 'is-hover' : ''}`}
        onMouseEnter={() => she_zhi_xuan_ting_jin_du_tiao(true)}
        onMouseLeave={() => she_zhi_xuan_ting_jin_du_tiao(false)}
      >
        <div className="player-progress-buffered" style={{ width: `${huan_chong_jin_du_bai_fen_bi}%` }} />
        <div className="player-progress-fill" style={{ width: `${bo_fang_jin_du_bai_fen_bi}%` }} />
        <input
          type="range"
          min={0}
          max={zong_shi_chang || 1}
          step={0.1}
          value={Math.min(xian_shi_shi_jian, zong_shi_chang || 1)}
          onChange={(shi_jian) => she_zhi_tuo_zhuai_shi_jian(Number(shi_jian.target.value))}
          onPointerUp={(shi_jian) => {
            const mu_biao_shi_jian = Number((shi_jian.currentTarget as HTMLInputElement).value)
            she_zhi_tuo_zhuai_shi_jian(null)
            tiao_zhuan_jin_du?.(mu_biao_shi_jian)
          }}
          onKeyUp={(shi_jian) => {
            const mu_biao_shi_jian = Number((shi_jian.currentTarget as HTMLInputElement).value)
            she_zhi_tuo_zhuai_shi_jian(null)
            tiao_zhuan_jin_du?.(mu_biao_shi_jian)
          }}
          aria-label="播放进度"
        />
      </div>

      <div className="player-now">
        <button
          key={dang_qian_qu_mu?.id}
          className={`player-cover ${dang_qian_qu_mu && li_ti ? 'is-flipping' : ''}`}
          onAnimationEnd={(shi_jian) => shi_jian.currentTarget.classList.remove('is-flipping')}
          onClick={dian_ji_ge_ci}
          title="展开沉浸式星空歌词 (L)"
          aria-label="展开沉浸式星空歌词"
        >
          <CoverImage src={dang_qian_qu_mu?.img} alt="当前播放封面" proxyImage={dai_li_tu_pian} />
          <span className="player-cover-mask">
            <Maximize2 size={16} />
          </span>
        </button>

        <div className="player-title">
          {dang_qian_qu_mu ? (
            <>
              <button
                style={{ padding: 0, maxWidth: '100%', background: 'transparent', textAlign: 'left' }}
                onClick={dian_ji_qu_mu_ming}
              >
                <strong>{dang_qian_qu_mu.name}</strong>
              </button>
              <button
                style={{
                  display: 'block',
                  padding: 0,
                  maxWidth: '100%',
                  color: 'var(--text-secondary)',
                  background: 'transparent',
                  textAlign: 'left',
                }}
                onClick={dian_ji_ge_shou_ming}
              >
                <span>{dang_qian_qu_mu.singer || '未知歌手'}</span>
              </button>
            </>
          ) : (
            <>
              <strong>Auralis · 星聆</strong>
              <span>选择一首歌曲开始聆听</span>
            </>
          )}
        </div>

        {dang_qian_qu_mu && (
          <div className="toolbar" style={{ gap: 2, flexWrap: 'nowrap' }}>
            <button
              className={`icon-btn ${shi_fou_xi_huan ? 'active' : ''}`}
              data-selected={shi_fou_xi_huan}
              aria-label={shi_fou_xi_huan ? '取消喜欢' : '喜欢'}
              title={shi_fou_xi_huan ? '取消喜欢' : '喜欢'}
              onClick={(shi_jian) => {
                if (!shi_fou_xi_huan && dian_ji_xi_huan) chu_fa_xin_xing_li_zi(shi_jian.currentTarget)
                dian_ji_xi_huan?.()
              }}
            >
              <Heart size={16} fill={shi_fou_xi_huan ? 'currentColor' : 'none'} />
            </button>
            <button className="icon-btn" aria-label="歌曲评论" title="歌曲评论" onClick={dian_ji_ping_lun}>
              <MessageCircle size={16} />
            </button>
            <button className="icon-btn" aria-label="收藏到歌单" title="收藏到歌单" onClick={tian_jia_dao_ge_dan}>
              <FolderPlus size={16} />
            </button>
          </div>
        )}
      </div>

      <div className="player-controls">
        <button
          className="icon-btn"
          title={`播放模式：${mo_shi_wen_an_ying_she[bo_fang_mo_shi]}（点击切换）`}
          aria-label={mo_shi_wen_an_ying_she[bo_fang_mo_shi]}
          onClick={xun_huan_qie_huan_mo_shi}
        >
          <Mo_shi_tu_biao size={16} />
        </button>
        <button className="icon-btn" aria-label="上一首" title="上一首 (Ctrl+←)" onClick={shang_yi_shou}>
          <SkipBack size={18} />
        </button>
        <button
          className={`icon-btn play-main fx-magnetic ${zheng_zai_bo_fang && yin_pin_lv_dong ? 'is-playing' : ''}`}
          {...chuang_jian_ci_xi_shi_jian()}
          aria-label={zheng_zai_bo_fang ? '暂停' : '播放'}
          title={zheng_zai_bo_fang ? '暂停 (Space)' : '播放 (Space)'}
          onClick={(shi_jian) => {
            chu_fa_bo_fang_chong_ji_bo(shi_jian.currentTarget)
            qie_huan_bo_fang_zhuang_tai?.()
          }}
        >
          {zheng_zai_bo_fang ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
        </button>
        <button className="icon-btn" aria-label="下一首" title="下一首 (Ctrl+→)" onClick={xia_yi_shou}>
          <SkipForward size={18} />
        </button>
        <button
          className={`lyric-badge-btn ${ge_ci_yi_zhan_kai ? 'active' : ''}`}
          data-selected={ge_ci_yi_zhan_kai}
          aria-label="沉浸式星空歌词"
          title="沉浸式星空歌词 (L)"
          onClick={dian_ji_ge_ci}
        >
          词
        </button>
        <span className="player-time">
          {fmt(xian_shi_shi_jian)} / {fmt(zong_shi_chang)}
        </span>
      </div>

      <div className="player-side">
        <button className="pill-btn" onClick={dian_ji_yin_zhi} title="切换播放音质">
          {yin_zhi_deng_ji === 'flac24bit' ? 'Hi-Res' : yin_zhi_deng_ji.toUpperCase()}
        </button>
        <button className="pill-btn" onClick={dian_ji_shui_mian_ding_shi} title="倍速与睡眠定时">
          <Clock3 size={13} />
          <span>
            {bo_wan_dang_qian_ting_zhi
              ? '播完停'
              : shui_mian_sheng_yu_miao_shu
                ? `${Math.ceil(shui_mian_sheng_yu_miao_shu / 60)}分`
                : `${bo_fang_bei_su.toFixed(bo_fang_bei_su === 1 ? 1 : 2)}x`}
          </span>
        </button>
        <button
          className="icon-btn"
          aria-label={shi_fou_jing_yin ? '取消静音' : '静音'}
          title={shi_fou_jing_yin ? '取消静音 (M)' : '静音 (M)'}
          onClick={qie_huan_jing_yin}
        >
          {shi_fou_jing_yin || yin_liang_zhi === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <input
          className="volume-slider"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={shi_fou_jing_yin ? 0 : yin_liang_zhi}
          onChange={(shi_jian) => bian_geng_yin_liang?.(Number(shi_jian.target.value))}
          aria-label="音量"
        />
        <button className="pill-btn" onClick={dian_ji_dui_lie} title="当前播放队列">
          <ListMusic size={14} />
          <span>{dui_lie_qu_mu_shu}</span>
        </button>
      </div>
    </footer>
  )
}
