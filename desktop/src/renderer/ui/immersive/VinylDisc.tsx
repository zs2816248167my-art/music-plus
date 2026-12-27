import { FlipHorizontal2 } from 'lucide-react'
import { memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { ImmersiveConfig, Track, TrackListeningSummary } from '../../../shared/ipcTypes'
import { fmt, sourceName } from '../utils'
import type { DesktopAudioAnalyzer } from './audioAnalyzer'
import AudioRingCanvas from './AudioRingCanvas'

export interface VinylDiscProps {
  track: Track | null
  playing: boolean
  onToggleMode?: () => void
  proxyImage?: (url: string) => Promise<string>
  analyzer?: DesktopAudioAnalyzer
  immersive?: ImmersiveConfig
  dominantHue?: string
  trackSummary?: TrackListeningSummary | null
  enable3DEffects?: boolean
  onStageTiltChange?: (rotation: { pitch: number; yaw: number }) => void
}

const xian_zhi_jiao_du = (jiao_du: number) => Math.max(-38, Math.min(38, jiao_du))

function VinylDisc({
  track: dang_qian_qu_mu,
  playing: zheng_zai_bo_fang,
  onToggleMode: qie_huan_mo_shi,
  proxyImage: dai_li_tu_pian,
  analyzer: yin_pin_fen_xi_qi,
  immersive: chen_jin_pei_zhi,
  dominantHue: zhu_se_diao = '#a8f6ff',
  trackSummary: shou_ting_tong_ji,
  enable3DEffects: qi_yong_li_ti = true,
  onStageTiltChange: zi_tai_hui_diao,
}: VinylDiscProps) {
  const [xian_shi_bei_mian, she_zhi_bei_mian] = useState(false)
  const [feng_mian_di_zhi, she_zhi_feng_mian_di_zhi] = useState(dang_qian_qu_mu?.img || '')
  const nei_pan = useRef<HTMLDivElement>(null)
  const shi_kou = useRef<HTMLDivElement>(null)
  const wu_tai = useRef<HTMLDivElement>(null)
  const jiao_du_yin_yong = useRef(0)
  const lan_jie_dian_ji = useRef(false)
  const hui_diao_yin_yong = useRef(zi_tai_hui_diao)
  hui_diao_yin_yong.current = zi_tai_hui_diao
  const yun_xu_te_xiao = qi_yong_li_ti && chen_jin_pei_zhi?.visualEffectsEnabled !== false
  const [jian_hua_dong_hua, she_zhi_jian_hua] = useState(false)
  const qi_yong_dong_hua = yun_xu_te_xiao && !jian_hua_dong_hua

  useEffect(() => {
    let reng_ran_you_xiao = true
    const yuan_shi_di_zhi = dang_qian_qu_mu?.img || ''
    she_zhi_feng_mian_di_zhi(yuan_shi_di_zhi)
    if (!yuan_shi_di_zhi || !dai_li_tu_pian) return () => { reng_ran_you_xiao = false }
    void dai_li_tu_pian(yuan_shi_di_zhi)
      .then((dai_li_jie_guo) => {
        if (reng_ran_you_xiao && dai_li_jie_guo) she_zhi_feng_mian_di_zhi(dai_li_jie_guo)
      })
      .catch(() => undefined)
    return () => { reng_ran_you_xiao = false }
  }, [dai_li_tu_pian, dang_qian_qu_mu?.img])

  useEffect(() => {
    const mei_ti = window.matchMedia('(prefers-reduced-motion: reduce)')
    const gen_jie_dian = document.documentElement
    const tong_bu = () => she_zhi_jian_hua(
      mei_ti.matches || gen_jie_dian.dataset.motion === 'minimal' || gen_jie_dian.getAttribute('data-3d') === 'off',
    )
    const jian_ting_qi = new MutationObserver(tong_bu)
    jian_ting_qi.observe(gen_jie_dian, { attributes: true, attributeFilter: ['data-motion', 'data-3d'] })
    mei_ti.addEventListener('change', tong_bu)
    tong_bu()
    return () => {
      mei_ti.removeEventListener('change', tong_bu)
      jian_ting_qi.disconnect()
    }
  }, [])

  useEffect(() => {
    const chang_pian = nei_pan.current
    if (!chang_pian || !zheng_zai_bo_fang || !qi_yong_dong_hua || xian_shi_bei_mian) return
    let shang_ci_shi_ke = performance.now()
    let dong_hua_zhen = 0
    const xuan_zhuan = (shi_ke: number) => {
      const jian_ge = Math.max(0, Math.min(80, shi_ke - shang_ci_shi_ke))
      shang_ci_shi_ke = shi_ke
      jiao_du_yin_yong.current = (jiao_du_yin_yong.current + jian_ge * 0.018) % 360
      chang_pian.style.transform = `rotate(${jiao_du_yin_yong.current}deg)`
      dong_hua_zhen = requestAnimationFrame(xuan_zhuan)
    }
    dong_hua_zhen = requestAnimationFrame(xuan_zhuan)
    return () => cancelAnimationFrame(dong_hua_zhen)
  }, [zheng_zai_bo_fang, qi_yong_dong_hua, xian_shi_bei_mian])

  useEffect(() => {
    const chu_dian = shi_kou.current
    const pan_mian = wu_tai.current
    if (!chu_dian || !pan_mian) return
    let an_xia: { bian_hao: number; heng: number; zong: number; fu_yang: number; pian_hang: number } | null = null
    let fu_yang = 0
    let pian_hang = 0
    let hui_zheng_zhen = 0
    const geng_xin = (xin_fu_yang: number, xin_pian_hang: number) => {
      fu_yang = xin_fu_yang
      pian_hang = xin_pian_hang
      pan_mian.style.transform = `perspective(1100px) rotateX(${fu_yang}deg) rotateY(${pian_hang}deg)`
      pan_mian.style.setProperty('--vinyl-glint', `${pian_hang * 1.8 - fu_yang}deg`)
      pan_mian.style.setProperty('--vinyl-shadow-x', `${-pian_hang * 0.65}px`)
      pan_mian.style.setProperty('--vinyl-shadow-y', `${16 + fu_yang * 0.45}px`)
      hui_diao_yin_yong.current?.({ pitch: fu_yang, yaw: pian_hang })
    }
    const hui_zheng = () => {
      if (hui_zheng_zhen || (!fu_yang && !pian_hang)) return
      const qi_shi_shi_ke = performance.now()
      const chu_shi_fu_yang = fu_yang
      const chu_shi_pian_hang = pian_hang
      const hui_tan = (shi_ke: number) => {
        const jin_du = Math.min(1, Math.max(0, (shi_ke - qi_shi_shi_ke) / 520))
        const xi_shu = (1 - jin_du) ** 3 * Math.cos(jin_du * 5.5)
        geng_xin(chu_shi_fu_yang * xi_shu, chu_shi_pian_hang * xi_shu)
        hui_zheng_zhen = jin_du < 1 ? requestAnimationFrame(hui_tan) : 0
      }
      hui_zheng_zhen = requestAnimationFrame(hui_tan)
    }
    const kai_shi = (shi_jian: PointerEvent) => {
      if (!shi_jian.isPrimary || shi_jian.button !== 0) return
      cancelAnimationFrame(hui_zheng_zhen)
      hui_zheng_zhen = 0
      lan_jie_dian_ji.current = false
      an_xia = { bian_hao: shi_jian.pointerId, heng: shi_jian.clientX, zong: shi_jian.clientY, fu_yang, pian_hang }
      chu_dian.setPointerCapture(shi_jian.pointerId)
    }
    const yi_dong = (shi_jian: PointerEvent) => {
      if (!shi_jian.isPrimary) return
      if (an_xia) {
        if (shi_jian.pointerId !== an_xia.bian_hao) return
        const heng_cha = shi_jian.clientX - an_xia.heng
        const zong_cha = shi_jian.clientY - an_xia.zong
        if (Math.hypot(heng_cha, zong_cha) > 6) lan_jie_dian_ji.current = true
        if (qi_yong_dong_hua && lan_jie_dian_ji.current) {
          geng_xin(xian_zhi_jiao_du(an_xia.fu_yang - zong_cha * 0.24), xian_zhi_jiao_du(an_xia.pian_hang + heng_cha * 0.24))
        }
      } else if (qi_yong_dong_hua && shi_jian.pointerType === 'mouse' && !shi_jian.buttons) {
        cancelAnimationFrame(hui_zheng_zhen)
        hui_zheng_zhen = 0
        const bian_jie = chu_dian.getBoundingClientRect()
        geng_xin((0.5 - (shi_jian.clientY - bian_jie.top) / bian_jie.height) * 16,
          ((shi_jian.clientX - bian_jie.left) / bian_jie.width - 0.5) * 18)
      }
    }
    const jie_shu = (shi_jian: PointerEvent) => {
      if (an_xia?.bian_hao !== shi_jian.pointerId) return
      if (shi_jian.type === 'pointerup') yi_dong(shi_jian)
      else lan_jie_dian_ji.current = true
      an_xia = null
      hui_zheng()
    }
    const li_kai = () => {
      if (!an_xia) hui_zheng()
    }
    chu_dian.addEventListener('pointerdown', kai_shi)
    chu_dian.addEventListener('pointermove', yi_dong)
    chu_dian.addEventListener('pointerup', jie_shu)
    chu_dian.addEventListener('pointercancel', jie_shu)
    chu_dian.addEventListener('lostpointercapture', jie_shu)
    chu_dian.addEventListener('pointerleave', li_kai)
    return () => {
      cancelAnimationFrame(hui_zheng_zhen)
      chu_dian.removeEventListener('pointerdown', kai_shi)
      chu_dian.removeEventListener('pointermove', yi_dong)
      chu_dian.removeEventListener('pointerup', jie_shu)
      chu_dian.removeEventListener('pointercancel', jie_shu)
      chu_dian.removeEventListener('lostpointercapture', jie_shu)
      chu_dian.removeEventListener('pointerleave', li_kai)
      if (an_xia) lan_jie_dian_ji.current = true
      geng_xin(0, 0)
    }
  }, [qi_yong_dong_hua])

  const fan_zhuan_wen_an = xian_shi_bei_mian ? '翻回黑胶唱片' : '翻转 3D 信息卡'
  return (
    <div
      className={`vinyl-stage${xian_shi_bei_mian ? ' is-flipped' : ''}`}
      style={{ '--vinyl-hue': zhu_se_diao } as CSSProperties}
      data-3d={qi_yong_dong_hua ? undefined : 'off'}
    >
      <div
        ref={shi_kou}
        className="vinyl-3d-viewport"
        role={qie_huan_mo_shi ? 'button' : undefined}
        tabIndex={qie_huan_mo_shi ? 0 : undefined}
        aria-label={qie_huan_mo_shi ? '切换至纯歌词，拖动可调整唱片角度' : undefined}
        onClick={(shi_jian) => {
          if (!shi_jian.detail || !lan_jie_dian_ji.current) qie_huan_mo_shi?.()
        }}
        onKeyDown={(shi_jian) => {
          if (shi_jian.key === 'Enter' || shi_jian.key === ' ') {
            shi_jian.preventDefault()
            shi_jian.stopPropagation()
            if (!shi_jian.repeat) qie_huan_mo_shi?.()
          }
        }}
      >
        <div className="vinyl-halo" />
        <div className="vinyl-tilt" ref={wu_tai}>
          <div className="vinyl-shadow" />
          {yin_pin_fen_xi_qi && chen_jin_pei_zhi && (
            <AudioRingCanvas
              analyzer={yin_pin_fen_xi_qi}
              immersive={chen_jin_pei_zhi}
              dominantHue={zhu_se_diao}
              playing={zheng_zai_bo_fang && !xian_shi_bei_mian}
              enabled={qi_yong_dong_hua}
            />
          )}
          <div className="vinyl-3d-card">
            <div className="vinyl-rim" />
            <div className="vinyl-face-front" aria-hidden={xian_shi_bei_mian}>
              <div className="vinyl-disc" ref={nei_pan}>
                <div className="vinyl-grooves" />
                <div className="vinyl-label">
                  {feng_mian_di_zhi ? (
                    <img src={feng_mian_di_zhi} draggable={false} alt={`${dang_qian_qu_mu?.name || '歌曲'}封面`} />
                  ) : <span>Auralis</span>}
                </div>
                <div className="vinyl-spindle"><i /></div>
              </div>
              <div className="vinyl-glint" />
            </div>
            <div className="vinyl-face-back" aria-hidden={!xian_shi_bei_mian}>
              <span className="vinyl-edition">Auralis · 星聆　/　B 面</span>
              <strong>{dang_qian_qu_mu?.name || '未选择歌曲'}</strong>
              <span>{dang_qian_qu_mu?.singer || '未知歌手'}</span>
              <span>专辑 · {dang_qian_qu_mu?.albumName || '未知专辑'}</span>
              <span>来源 · {dang_qian_qu_mu?.source === 'local' ? '本地音乐' : sourceName(dang_qian_qu_mu?.source)}</span>
              <div className="vinyl-stats">
                <span>已听次数<b>{shou_ting_tong_ji ? `${shou_ting_tong_ji.playCount} 次` : '—'}</b></span>
                <span>累计时长<b>{shou_ting_tong_ji ? fmt(shou_ting_tong_ji.listenedSeconds) : '—'}</b></span>
              </div>
            </div>
          </div>
          <div className={`vinyl-tonearm ${zheng_zai_bo_fang && !xian_shi_bei_mian ? 'is-engaged' : ''}`} aria-hidden="true">
            <div className="tonearm-pivot" />
            <div className="tonearm-bar"><div className="tonearm-cartridge" /></div>
          </div>
        </div>
      </div>
      <button
        type="button"
        className="vinyl-flip"
        title={fan_zhuan_wen_an}
        aria-label={fan_zhuan_wen_an}
        aria-pressed={xian_shi_bei_mian}
        onClick={(shi_jian) => {
          shi_jian.stopPropagation()
          she_zhi_bei_mian((yuan_zhuang_tai) => !yuan_zhuang_tai)
        }}
      >
        <FlipHorizontal2 size={17} />
        {xian_shi_bei_mian ? '正面' : '信息卡'}
      </button>
      <div className="vinyl-caption">
        <strong>{dang_qian_qu_mu?.name || '未选择歌曲'}</strong>
        <span>{dang_qian_qu_mu?.singer || '选择歌曲开始播放'}</span>
      </div>
    </div>
  )
}

export default memo(VinylDisc)
