import { Pause, Play, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { LyricResult, Track } from '../../../shared/ipcTypes'
import { activeLyricIndex, mergeLyrics } from '../utils'
import CoverImage from './CoverImage'

interface LyricsOverlayProps {
  track: Track | null
  lyric: LyricResult | null
  time: number
  playing: boolean
  onClose: () => void
  onSeek: (time: number) => void
  proxyImage?: (url: string) => Promise<string>
}

export default function LyricsOverlay({
  track: dang_qian_qu_mu,
  lyric: ge_ci_jie_guo,
  time: bo_fang_shi_jian,
  playing: zheng_zai_bo_fang,
  onClose: guan_bi_fu_ceng,
  onSeek: tiao_zhuan_shi_jian,
  proxyImage: dai_li_tu_pian,
}: LyricsOverlayProps) {
  const ge_ci_hang_lie_biao = useMemo(() => mergeLyrics(ge_ci_jie_guo), [ge_ci_jie_guo])
  const ji_huo_hang_suo_yin = activeLyricIndex(ge_ci_hang_lie_biao, bo_fang_shi_jian)
  const lie_biao_rong_qi_yin_yong = useRef<HTMLDivElement>(null)
  const [zi_dong_gun_dong, she_zhi_zi_dong_gun_dong] = useState(true)
  const hui_fu_gun_dong_ding_shi_qi = useRef<number | undefined>()

  useEffect(() => {
    if (!zi_dong_gun_dong || ji_huo_hang_suo_yin < 0) return
    const mu_biao_jie_dian = lie_biao_rong_qi_yin_yong.current?.querySelector<HTMLElement>(
      `[data-line-index="${ji_huo_hang_suo_yin}"]`,
    )
    mu_biao_jie_dian?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [ji_huo_hang_suo_yin, zi_dong_gun_dong])

  useEffect(
    () => () => {
      if (hui_fu_gun_dong_ding_shi_qi.current) window.clearTimeout(hui_fu_gun_dong_ding_shi_qi.current)
    },
    [],
  )

  const zan_ting_zi_dong_gun_dong = () => {
    she_zhi_zi_dong_gun_dong(false)
    if (hui_fu_gun_dong_ding_shi_qi.current) window.clearTimeout(hui_fu_gun_dong_ding_shi_qi.current)
    hui_fu_gun_dong_ding_shi_qi.current = window.setTimeout(() => she_zhi_zi_dong_gun_dong(true), 4000)
  }

  return (
    <div
      className="lyrics-screen"
      style={{ '--lyric-bg': dang_qian_qu_mu?.img ? `url(${dang_qian_qu_mu.img})` : 'none' } as CSSProperties}
    >
      <button className="lyrics-close icon-btn" aria-label="关闭歌词" onClick={guan_bi_fu_ceng}>
        <X />
      </button>
      <div className="lyric-art">
        <div className={`record ${zheng_zai_bo_fang ? 'record-spinning' : ''}`}>
          <CoverImage src={dang_qian_qu_mu?.img} alt={`${dang_qian_qu_mu?.name ?? '歌曲'}封面`} proxyImage={dai_li_tu_pian} />
        </div>
        <span>NOW PLAYING</span>
        <h2>{dang_qian_qu_mu?.name ?? '未选择歌曲'}</h2>
        <p>{dang_qian_qu_mu?.singer ?? '选择歌曲后这里会显示歌词'}</p>
        <div className="lyric-state">
          {zheng_zai_bo_fang ? <Play size={12} /> : <Pause size={12} />} {zheng_zai_bo_fang ? '正在播放' : '已暂停'}
        </div>
      </div>
      <div ref={lie_biao_rong_qi_yin_yong} className="lyric-lines" onWheel={zan_ting_zi_dong_gun_dong}>
        {ge_ci_hang_lie_biao.length ? (
          ge_ci_hang_lie_biao.map((ge_ci_hang, hang_suo_yin) => (
            <button
              data-line-index={hang_suo_yin}
              className={ji_huo_hang_suo_yin === hang_suo_yin ? 'lyric-active' : ''}
              key={`${ge_ci_hang.time}-${hang_suo_yin}`}
              onClick={() => tiao_zhuan_shi_jian(ge_ci_hang.time)}
            >
              <span>{ge_ci_hang.text}</span>
              {ge_ci_hang.translation && <small>{ge_ci_hang.translation}</small>}
            </button>
          ))
        ) : (
          <div className="empty">暂无歌词，试试切换到其他音源或稍后重试。</div>
        )}
      </div>
    </div>
  )
}
