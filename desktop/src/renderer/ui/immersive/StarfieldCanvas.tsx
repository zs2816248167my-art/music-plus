import { useEffect, useMemo, useRef, useState } from 'react'
import type { ImmersiveConfig, Track } from '../../../shared/ipcTypes'
import { DesktopAudioAnalyzer } from './audioAnalyzer'
import { huan_xing_shi_jue_zhen, zhu_ce_shi_jue_zhen, type Shi_jue_zhen_xin_xi } from '../motion/yin_pin_lv_dong'
import {
  AdaptiveQualityGuard,
  CosmicMotionController,
  computeEffectiveDpr,
  createCosmicGalaxyData,
  gpuStarCountForQuality,
  hashSeed,
  normalizeCosmicAccentRgb,
  STAR_VERTEX_STRIDE,
} from './starfieldEngine'
import { CosmicWebGLRenderer, type WebGLBackendMode } from './starfieldWebGL'

export interface StarfieldCanvasProps {
  track: Track | null
  immersive: ImmersiveConfig
  analyzer: DesktopAudioAnalyzer
  playing: boolean
  audioElements?: Array<HTMLAudioElement | null>
  dominantHue?: string
  dragRotation?: { pitch: number; yaw: number }
  viewMode?: 'disc' | 'lyrics'
}

export interface StarfieldDiagnostics {
  backend: WebGLBackendMode | 'canvas2d-fallback' | 'wallpaper'
  starCount: number
  quality: ImmersiveConfig['particleQuality']
  adaptiveLevel: number
  effectiveDpr: number
  avgFrameMs: number
  p95FrameMs: number
  avgJsMs: number
  settled: boolean
  drawCalls: number
  isSoftwareRenderer: boolean
}

const kong_yin_pin_yuan_su_lie_biao: Array<HTMLAudioElement | null> = []

/** 极轻量 Canvas 2D 兜底预烘焙：用离屏深空银河底图 + 恒星精灵贴图彻底告别 6400 次 arc()。 */
const chuang_jian_2d_jing_ling = (yan_se: string, chi_cun = 24) => {
  const xiang_2 = document.createElement('canvas')
  xiang_2.width = chi_cun
  xiang_2.height = chi_cun
  const zu_2 = xiang_2.getContext('2d')
  if (!zu_2) return xiang_2
  const zhong = chi_cun * 0.5
  const bian_liang_grad = zu_2.createRadialGradient(zhong, zhong, 0, zhong, zhong, zhong)
  bian_liang_grad.addColorStop(0, '#ffffff')
  bian_liang_grad.addColorStop(0.24, yan_se)
  bian_liang_grad.addColorStop(0.6, 'rgba(130, 175, 230, 0.16)')
  bian_liang_grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  zu_2.fillStyle = bian_liang_grad
  zu_2.fillRect(0, 0, chi_cun, chi_cun)
  return xiang_2
}

const hong_bei_2d_bei_jing = (kuan: number, gao: number, bian_liang_accent_bian_liang_rgb: readonly [number, number, number]) => {
  const xiang = document.createElement('canvas')
  xiang.width = Math.max(128, Math.round(kuan * 0.5))
  xiang.height = Math.max(128, Math.round(gao * 0.5))
  const zu = xiang.getContext('2d')
  if (!zu) return xiang
  const kuan_du = xiang.width
  const gao_du = xiang.height
  const bei_jing = zu.createLinearGradient(0, 0, kuan_du, gao_du)
  bei_jing.addColorStop(0, '#02040a')
  bei_jing.addColorStop(0.5, '#040914')
  bei_jing.addColorStop(1, '#010207')
  zu.fillStyle = bei_jing
  zu.fillRect(0, 0, kuan_du, gao_du)

  zu.save()
  zu.translate(kuan_du * 0.5, gao_du * 0.48)
  zu.rotate(-0.49)
  const jie_guo = Math.round(bian_liang_accent_bian_liang_rgb[0] * 255)
  const bian_liang_gr = Math.round(bian_liang_accent_bian_liang_rgb[1] * 255)
  const yi_2 = Math.round(bian_liang_accent_bian_liang_rgb[2] * 255)
  const bian_liang_band = zu.createLinearGradient(0, -gao_du * 0.22, 0, gao_du * 0.22)
  bian_liang_band.addColorStop(0, 'rgba(0,0,0,0)')
  bian_liang_band.addColorStop(0.35, `rgba(${Math.round(jie_guo * 0.5)},${Math.round(bian_liang_gr * 0.6)},${Math.round(yi_2 * 0.85)},0.16)`)
  bian_liang_band.addColorStop(0.5, 'rgba(3,5,12,0.52)')
  bian_liang_band.addColorStop(0.68, `rgba(${Math.round(jie_guo * 0.65)},${Math.round(bian_liang_gr * 0.6)},${Math.round(yi_2 * 0.72)},0.18)`)
  bian_liang_band.addColorStop(1, 'rgba(0,0,0,0)')
  zu.fillStyle = bian_liang_band
  zu.fillRect(-kuan_du, -gao_du * 0.24, kuan_du * 2, gao_du * 0.48)
  zu.restore()
  return xiang
}

export default function StarfieldCanvas({
  track: dang_qian_qu_mu,
  immersive: chen_jin_pei_zhi,
  analyzer: yin_pin_fen_xi_qi,
  playing: zheng_zai_bo_fang,
  audioElements: yin_pin_yuan_su_lie_biao = kong_yin_pin_yuan_su_lie_biao,
  dominantHue: zhu_se_diao,
  dragRotation: tuo_zhuai_xuan_zhuan,
  viewMode: shi_tu_mo_shi,
}: StarfieldCanvasProps) {
  // WebGL 与 2D 降级使用不同 key 更换 Canvas 节点，遵循 HTML Canvas 单一上下文规范。
  const [shi_yong_2d_dou_di, she_zhi_shi_yong_2d_dou_di] = useState(false)
  const hua_bu_yin_yong = useRef<HTMLCanvasElement>(null)
  const ke_jian_yin_yong = useRef(true)
  const qiang_zhi_zhong_hui_yin_yong = useRef(true)
  const chen_jin_pei_zhi_yin_yong = useRef(chen_jin_pei_zhi)
  const bo_fang_zhuang_tai_yin_yong = useRef(zheng_zai_bo_fang)
  const se_diao_yin_yong = useRef(zhu_se_diao || chen_jin_pei_zhi.lyricColor || '#A8F6FF')
  const yin_pin_yuan_su_yin_yong = useRef(yin_pin_yuan_su_lie_biao)
  const tuo_zhuai_xuan_zhuan_yin_yong = useRef(tuo_zhuai_xuan_zhuan ?? { pitch: 0, yaw: 0 })
  const shi_tu_mo_shi_yin_yong = useRef(shi_tu_mo_shi)
  const kong_zhi_qi_yin_yong = useRef<CosmicMotionController | null>(null)
  if (!kong_zhi_qi_yin_yong.current) kong_zhi_qi_yin_yong.current = new CosmicMotionController()
  const zhen_shi_shou_hu_yin_yong = useRef<AdaptiveQualityGuard | null>(null)
  if (!zhen_shi_shou_hu_yin_yong.current) zhen_shi_shou_hu_yin_yong.current = new AdaptiveQualityGuard()

  chen_jin_pei_zhi_yin_yong.current = chen_jin_pei_zhi
  bo_fang_zhuang_tai_yin_yong.current = zheng_zai_bo_fang
  se_diao_yin_yong.current = zhu_se_diao || chen_jin_pei_zhi.lyricColor || '#A8F6FF'
  yin_pin_yuan_su_yin_yong.current = yin_pin_yuan_su_lie_biao
  tuo_zhuai_xuan_zhuan_yin_yong.current = tuo_zhuai_xuan_zhuan ?? { pitch: 0, yaw: 0 }
  shi_tu_mo_shi_yin_yong.current = shi_tu_mo_shi

  const qu_mu_zhong_zi = useMemo(() => hashSeed(dang_qian_qu_mu?.id || 'music-plus-cosmos'), [dang_qian_qu_mu?.id])
  const xing_xi_shu_ju = useMemo(() => createCosmicGalaxyData(qu_mu_zhong_zi), [qu_mu_zhong_zi])
  const xing_xi_yin_yong = useRef(xing_xi_shu_ju)
  xing_xi_yin_yong.current = xing_xi_shu_ju

  useEffect(() => {
    for (const yin_pin_yuan_su of yin_pin_yuan_su_yin_yong.current) {
      if (yin_pin_yuan_su) yin_pin_fen_xi_qi.attachAudioElement(yin_pin_yuan_su)
    }
  }, [yin_pin_fen_xi_qi])

  // 切歌时重置星空相位与地形历史，避免新星系继承旧相位，并触发唤醒重绘。
  useEffect(() => {
    kong_zhi_qi_yin_yong.current?.setSeed(qu_mu_zhong_zi)
    kong_zhi_qi_yin_yong.current?.setTargetAccent(se_diao_yin_yong.current, false)
    qiang_zhi_zhong_hui_yin_yong.current = true
    huan_xing_shi_jue_zhen()
  }, [qu_mu_zhong_zi])

  // 封面主色变化平滑过渡（1.8 秒渐变）
  useEffect(() => {
    kong_zhi_qi_yin_yong.current?.setTargetAccent(se_diao_yin_yong.current, false)
    qiang_zhi_zhong_hui_yin_yong.current = true
    huan_xing_shi_jue_zhen()
  }, [zhu_se_diao, chen_jin_pei_zhi.lyricColor])

  // 配置、播放状态或壁纸变化时唤醒渲染循环（支持暂停静止后按需重绘）
  useEffect(() => {
    qiang_zhi_zhong_hui_yin_yong.current = true
    huan_xing_shi_jue_zhen()
  }, [chen_jin_pei_zhi, zheng_zai_bo_fang, shi_tu_mo_shi])

  const you_zi_ding_yi_bi_zhi = Boolean(chen_jin_pei_zhi.customWallpaper)

  useEffect(() => {
    if (you_zi_ding_yi_bi_zhi) {
      ;(window as unknown as { __musicPlusStarfieldStats?: StarfieldDiagnostics }).__musicPlusStarfieldStats = {
        backend: 'wallpaper',
        starCount: 0,
        quality: chen_jin_pei_zhi_yin_yong.current.particleQuality,
        adaptiveLevel: 0,
        effectiveDpr: 1,
        avgFrameMs: 0,
        p95FrameMs: 0,
        avgJsMs: 0,
        settled: true,
        drawCalls: 0,
        isSoftwareRenderer: false,
      }
      return
    }

    const hua_bu = hua_bu_yin_yong.current
    if (!hua_bu) return

    let webgl_xuan_ran_qi: CosmicWebGLRenderer | null = null
    let hui_tu_2d: CanvasRenderingContext2D | null = null
    let jing_ling_se_ban: HTMLCanvasElement[] = []
    let bei_jing_2d_huan_cun: HTMLCanvasElement | null = null
    let shang_ci_2d_se = ''
    let shang_xia_wen_diu_shi = false
    let diu_shi_ci_shu = 0
    let shang_ci_shang_chuan_zhong_zi = -1

    if (!shi_yong_2d_dou_di) {
      webgl_xuan_ran_qi = CosmicWebGLRenderer.create(hua_bu)
      if (!webgl_xuan_ran_qi) {
        she_zhi_shi_yong_2d_dou_di(true)
        return
      }
      webgl_xuan_ran_qi.uploadGalaxy(xing_xi_yin_yong.current)
      shang_ci_shang_chuan_zhong_zi = xing_xi_yin_yong.current.seed
    } else {
      hui_tu_2d = hua_bu.getContext('2d')
      if (!hui_tu_2d) return
      jing_ling_se_ban = [
        chuang_jian_2d_jing_ling('#9bbcff'),
        chuang_jian_2d_jing_ling('#eef4ff'),
        chuang_jian_2d_jing_ling('#fff0d2'),
        chuang_jian_2d_jing_ling('#ffd09e'),
      ]
    }

    let css_kuan_du = Math.max(1, hua_bu.clientWidth || window.innerWidth)
    let css_gao_du = Math.max(1, hua_bu.clientHeight || window.innerHeight)
    let shang_ci_yaw = 0
    let shang_ci_pitch = 0
    let js_hao_shi_ping_jun = 0

    const geng_xin_chi_cun = () => {
      const ju_xing = hua_bu.getBoundingClientRect()
      css_kuan_du = Math.max(1, ju_xing.width || hua_bu.clientWidth || 1)
      css_gao_du = Math.max(1, ju_xing.height || hua_bu.clientHeight || 1)
      bei_jing_2d_huan_cun = null
      qiang_zhi_zhong_hui_yin_yong.current = true
      huan_xing_shi_jue_zhen()
    }
    geng_xin_chi_cun()

    const chi_cun_jian_ting_qi = new ResizeObserver(geng_xin_chi_cun)
    chi_cun_jian_ting_qi.observe(hua_bu)
    const ke_jian_jian_ting_qi = new IntersectionObserver(
      ([jiao_cha_xiang]) => {
        ke_jian_yin_yong.current = Boolean(jiao_cha_xiang?.isIntersecting)
        if (ke_jian_yin_yong.current) {
          qiang_zhi_zhong_hui_yin_yong.current = true
          huan_xing_shi_jue_zhen()
        }
      },
      { threshold: 0.01 },
    )
    ke_jian_jian_ting_qi.observe(hua_bu)

    const chu_li_diu_shi = (shi_jian: Event) => {
      shi_jian.preventDefault()
      shang_xia_wen_diu_shi = true
      diu_shi_ci_shu += 1
      if (diu_shi_ci_shu > 2) {
        webgl_xuan_ran_qi?.dispose()
        webgl_xuan_ran_qi = null
        she_zhi_shi_yong_2d_dou_di(true)
      }
    }
    const chu_li_hui_fu = () => {
      if (diu_shi_ci_shu > 2) return
      webgl_xuan_ran_qi?.dispose()
      webgl_xuan_ran_qi = CosmicWebGLRenderer.create(hua_bu)
      if (!webgl_xuan_ran_qi) {
        she_zhi_shi_yong_2d_dou_di(true)
        return
      }
      webgl_xuan_ran_qi.uploadGalaxy(xing_xi_yin_yong.current)
      shang_ci_shang_chuan_zhong_zi = xing_xi_yin_yong.current.seed
      shang_xia_wen_diu_shi = false
      qiang_zhi_zhong_hui_yin_yong.current = true
      huan_xing_shi_jue_zhen()
    }
    hua_bu.addEventListener('webglcontextlost', chu_li_diu_shi)
    hua_bu.addEventListener('webglcontextrestored', chu_li_hui_fu)

    const chu_li_ke_jian = () => {
      if (document.visibilityState === 'visible') {
        qiang_zhi_zhong_hui_yin_yong.current = true
        huan_xing_shi_jue_zhen()
      }
    }
    document.addEventListener('visibilitychange', chu_li_ke_jian)
    const jian_shao_dong_hua_mei_ti = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    jian_shao_dong_hua_mei_ti?.addEventListener?.('change', chu_li_ke_jian)

    const kong_zhi_qi = kong_zhi_qi_yin_yong.current!
    const zhen_shi_shou_hu = zhen_shi_shou_hu_yin_yong.current!
    kong_zhi_qi.setTargetAccent(se_diao_yin_yong.current, true)

    const hui_zhi_zhen = (zhen: Shi_jue_zhen_xin_xi): boolean => {
      if (!ke_jian_yin_yong.current || document.visibilityState === 'hidden' || shang_xia_wen_diu_shi) {
        return false
      }
      if (css_kuan_du <= 1 || css_gao_du <= 1) return false

      const kai_shi_js = performance.now()
      const pei_zhi = chen_jin_pei_zhi_yin_yong.current
      const bo_fang_zhong = bo_fang_zhuang_tai_yin_yong.current
      const jian_shao_dong_hua = Boolean(pei_zhi.respectReducedMotion && jian_shao_dong_hua_mei_ti?.matches)
      const te_xiao_qi_yong = pei_zhi.visualEffectsEnabled && !jian_shao_dong_hua
      const shi_jue_can_shu = pei_zhi.reactiveVisuals

      // 从最近沉浸式容器读取阅读模式（零耦合兼容唱片/纯歌词切换）
      const rong_qi = hua_bu.closest('.immersive-player') as HTMLElement | null
      const shi_tu: 'disc' | 'lyrics' =
        shi_tu_mo_shi_yin_yong.current ?? (rong_qi?.dataset.viewMode === 'lyrics' ? 'lyrics' : 'disc')

      // 读取音频快照（单帧权威采样，零重复衰减）
      const yin_pin_zhen =
        typeof (yin_pin_fen_xi_qi as unknown as { sampleForFrame?: unknown }).sampleForFrame === 'function'
          ? yin_pin_fen_xi_qi.sampleForFrame(zhen.frameId, zhen.nowMs, shi_jue_can_shu, bo_fang_zhong && te_xiao_qi_yong)
          : yin_pin_fen_xi_qi.sample(shi_jue_can_shu, bo_fang_zhong && te_xiao_qi_yong)

      const tuo_zhuai = tuo_zhuai_xuan_zhuan_yin_yong.current
      const tuo_zhuai_bian_hua =
        Math.abs(tuo_zhuai.yaw - shang_ci_yaw) > 0.005 || Math.abs(tuo_zhuai.pitch - shang_ci_pitch) > 0.005
      shang_ci_yaw = tuo_zhuai.yaw
      shang_ci_pitch = tuo_zhuai.pitch

      const dong_tai_zhuang_tai = kong_zhi_qi.step(zhen.deltaSec, yin_pin_zhen, shi_jue_can_shu, {
        playing: bo_fang_zhong,
        backgroundMotion: pei_zhi.backgroundMotion,
        visualEffectsEnabled: te_xiao_qi_yong,
        starPulseEnabled: pei_zhi.starPulseEnabled,
        viewMode: shi_tu,
      })

      // 自适应帧时统计（仅持续播放动画时统计，避免静止休眠唤醒首帧误判）
      const tong_ji =
        bo_fang_zhong && te_xiao_qi_yong && pei_zhi.backgroundMotion
          ? zhen_shi_shou_hu.recordFrame(zhen.deltaSec * 1000, zhen.nowMs)
          : { avgMs: 16.6, p95Ms: 16.6, level: zhen_shi_shou_hu.level }

      const you_xiao_dpr = computeEffectiveDpr(
        window.devicePixelRatio || 1,
        css_kuan_du,
        css_gao_du,
        pei_zhi.particleQuality,
        webgl_xuan_ran_qi?.isSoftwareRenderer ? Math.min(0.8, zhen_shi_shou_hu.dprScale) : zhen_shi_shou_hu.dprScale,
      )
      const mu_biao_kuan = Math.max(2, Math.round(css_kuan_du * you_xiao_dpr))
      const mu_biao_gao = Math.max(2, Math.round(css_gao_du * you_xiao_dpr))
      if (hua_bu.width !== mu_biao_kuan || hua_bu.height !== mu_biao_gao) {
        hua_bu.width = mu_biao_kuan
        hua_bu.height = mu_biao_gao
        qiang_zhi_zhong_hui_yin_yong.current = true
      }

      const ji_chu_xing_shu = gpuStarCountForQuality(pei_zhi.particleQuality)
      const shi_ji_xing_shu = Math.round(ji_chu_xing_shu * zhen_shi_shou_hu.starFraction)

      const pian_hang_hu_du =
        ((tuo_zhuai.yaw + dong_tai_zhuang_tai.cameraYaw) * Math.PI) / 180 +
        (te_xiao_qi_yong && pei_zhi.backgroundMotion ? Math.sin(dong_tai_zhuang_tai.phase * 0.028) * 0.045 : 0)
      const fu_yang_hu_du =
        ((tuo_zhuai.pitch + dong_tai_zhuang_tai.cameraPitch) * Math.PI) / 180 +
        (te_xiao_qi_yong && pei_zhi.backgroundMotion ? Math.sin(dong_tai_zhuang_tai.phase * 0.021) * 0.026 : 0)

      if (webgl_xuan_ran_qi) {
        if (xing_xi_yin_yong.current.seed !== shang_ci_shang_chuan_zhong_zi) {
          webgl_xuan_ran_qi.uploadGalaxy(xing_xi_yin_yong.current)
          shang_ci_shang_chuan_zhong_zi = xing_xi_yin_yong.current.seed
          qiang_zhi_zhong_hui_yin_yong.current = true
        }
        webgl_xuan_ran_qi.render({
          width: mu_biao_kuan,
          height: mu_biao_gao,
          dpr: you_xiao_dpr,
          nowMs: zhen.nowMs,
          quality: pei_zhi.particleQuality,
          starCount: shi_ji_xing_shu,
          bloomPasses: zhen_shi_shou_hu.bloomPasses,
          nebulaHzScale: zhen_shi_shou_hu.nebulaHzScale,
          adaptiveLevel: tong_ji.level,
          visualEffectsEnabled: te_xiao_qi_yong,
          starPulseEnabled: pei_zhi.starPulseEnabled,
          yawRad: pian_hang_hu_du,
          pitchRad: fu_yang_hu_du,
          dragActive: tuo_zhuai_bian_hua,
          viewMode: shi_tu,
          lyricDisplayMode: pei_zhi.lyricDisplayMode,
          reactiveVisuals: shi_jue_can_shu,
          motion: dong_tai_zhuang_tai,
          audio: yin_pin_zhen,
          terrainHistory: kong_zhi_qi.di_xing_li_shi,
          terrainWriteRow: kong_zhi_qi.di_xing_xie_ru_hang,
          forceNebulaRefresh: qiang_zhi_zhong_hui_yin_yong.current,
        })
      } else if (hui_tu_2d) {
        // 轻量化 Canvas 2D 兜底：预烘焙背景 + 预烘焙精灵贴图，绝不用 6400 次 arc()
        const se_biao_shi = dong_tai_zhuang_tai.accentRgb.map((shu_zhi) => Math.round(shu_zhi * 30)).join(',')
        if (!bei_jing_2d_huan_cun || se_biao_shi !== shang_ci_2d_se) {
          bei_jing_2d_huan_cun = hong_bei_2d_bei_jing(mu_biao_kuan, mu_biao_gao, dong_tai_zhuang_tai.accentRgb)
          shang_ci_2d_se = se_biao_shi
        }
        hui_tu_2d.setTransform(1, 0, 0, 1, 0, 0)
        hui_tu_2d.drawImage(bei_jing_2d_huan_cun, 0, 0, mu_biao_kuan, mu_biao_gao)
        if (shi_jue_can_shu.starRiver && shi_ji_xing_shu > 0) {
          const dou_di_shu = Math.min(1200, Math.round(shi_ji_xing_shu / 8))
          const xing_shu_zu = xing_xi_yin_yong.current.stars
          const bian_liang_cy = Math.cos(pian_hang_hu_du)
          const bian_liang_sy = Math.sin(pian_hang_hu_du)
          const bian_liang_cp = Math.cos(fu_yang_hu_du)
          const bian_liang_sp = Math.sin(fu_yang_hu_du)
          const bian_liang_spin = dong_tai_zhuang_tai.phase * 0.011
          const bian_liang_cs = Math.cos(bian_liang_spin)
          const bian_liang_sn = Math.sin(bian_liang_spin)
          const bian_liang_focal = 1.52 - shi_jue_can_shu.depth * 0.22
          hui_tu_2d.globalCompositeOperation = 'lighter'
          for (let suo_yin = 0; suo_yin < dou_di_shu; suo_yin += 1) {
            const yi = suo_yin * STAR_VERTEX_STRIDE
            const bian_liang_rx = xing_shu_zu[yi] * bian_liang_cs - xing_shu_zu[yi + 2] * bian_liang_sn
            const bian_liang_ry = xing_shu_zu[yi + 1]
            const bian_liang_rz = xing_shu_zu[yi] * bian_liang_sn + xing_shu_zu[yi + 2] * bian_liang_cs
            const bian_liang_r1x = bian_liang_rx * bian_liang_cy + bian_liang_rz * bian_liang_sy
            const bian_liang_r1z = bian_liang_rz * bian_liang_cy - bian_liang_rx * bian_liang_sy
            const bian_liang_cmy = bian_liang_ry * bian_liang_cp - bian_liang_r1z * bian_liang_sp
            const bian_liang_cmz = bian_liang_ry * bian_liang_sp + bian_liang_r1z * bian_liang_cp
            if (bian_liang_cmz < 0.28) continue
            const bian_liang_persp = bian_liang_focal / bian_liang_cmz
            const xiang_su = mu_biao_kuan * 0.5 + bian_liang_r1x * bian_liang_persp * mu_biao_gao * 0.5
            const bian_liang_py = mu_biao_gao * 0.5 - bian_liang_cmy * bian_liang_persp * mu_biao_gao * 0.5
            if (xiang_su < -12 || xiang_su > mu_biao_kuan + 12 || bian_liang_py < -12 || bian_liang_py > mu_biao_gao + 12) continue
            const bian_liang_mag = xing_shu_zu[yi + 6]
            const bian_liang_sz = (3.2 + bian_liang_mag * 5.2) * shi_jue_can_shu.particleSize * you_xiao_dpr
            hui_tu_2d.globalAlpha = Math.min(0.95, (0.35 + bian_liang_mag * 0.65) * (1 - shi_jue_can_shu.backgroundDim * 0.5))
            const bian_liang_sprite = jing_ling_se_ban[suo_yin % jing_ling_se_ban.length]
            hui_tu_2d.drawImage(bian_liang_sprite, xiang_su - bian_liang_sz * 0.5, bian_liang_py - bian_liang_sz * 0.5, bian_liang_sz, bian_liang_sz)
          }
          hui_tu_2d.globalCompositeOperation = 'source-over'
          hui_tu_2d.globalAlpha = 1
        }
      }

      qiang_zhi_zhong_hui_yin_yong.current = false
      const js_hao_shi = performance.now() - kai_shi_js
      js_hao_shi_ping_jun = js_hao_shi_ping_jun ? js_hao_shi_ping_jun * 0.9 + js_hao_shi * 0.1 : js_hao_shi

      // 判断是否持续运转还是彻底进入 0fps 静止休眠
      const yi_jing_zhi =
        (!bo_fang_zhong || !pei_zhi.backgroundMotion || !te_xiao_qi_yong) &&
        !tuo_zhuai_bian_hua &&
        kong_zhi_qi.isSettled()

      ;(window as unknown as { __musicPlusStarfieldStats?: StarfieldDiagnostics }).__musicPlusStarfieldStats = {
        backend: webgl_xuan_ran_qi ? webgl_xuan_ran_qi.backendMode : 'canvas2d-fallback',
        starCount: shi_ji_xing_shu,
        quality: pei_zhi.particleQuality,
        adaptiveLevel: tong_ji.level,
        effectiveDpr: Number(you_xiao_dpr.toFixed(2)),
        avgFrameMs: Number(tong_ji.avgMs.toFixed(2)),
        p95FrameMs: Number(tong_ji.p95Ms.toFixed(2)),
        avgJsMs: Number(js_hao_shi_ping_jun.toFixed(3)),
        settled: yi_jing_zhi,
        drawCalls: webgl_xuan_ran_qi?.lastDrawCalls ?? 1,
        isSoftwareRenderer: Boolean(webgl_xuan_ran_qi?.isSoftwareRenderer),
      }

      return !yi_jing_zhi
    }

    const qu_xiao_zhen = zhu_ce_shi_jue_zhen(hui_zhi_zhen)
    return () => {
      qu_xiao_zhen()
      chi_cun_jian_ting_qi.disconnect()
      ke_jian_jian_ting_qi.disconnect()
      hua_bu.removeEventListener('webglcontextlost', chu_li_diu_shi)
      hua_bu.removeEventListener('webglcontextrestored', chu_li_hui_fu)
      document.removeEventListener('visibilitychange', chu_li_ke_jian)
      jian_shao_dong_hua_mei_ti?.removeEventListener?.('change', chu_li_ke_jian)
      webgl_xuan_ran_qi?.dispose()
    }
  }, [yin_pin_fen_xi_qi, shi_yong_2d_dou_di, you_zi_ding_yi_bi_zhi])

  // 同步通知封面归一主色预计算（防止某些封面缺省色跳变）
  useMemo(() => normalizeCosmicAccentRgb(zhu_se_diao || chen_jin_pei_zhi.lyricColor || '#A8F6FF'), [
    zhu_se_diao,
    chen_jin_pei_zhi.lyricColor,
  ])

  if (you_zi_ding_yi_bi_zhi && chen_jin_pei_zhi.customWallpaper) {
    const ya_an = Math.max(0, Math.min(0.65, chen_jin_pei_zhi.reactiveVisuals.backgroundDim * 0.5))
    return (
      <>
        <img
          src={chen_jin_pei_zhi.customWallpaper}
          alt=""
          className="immersive-wallpaper"
          aria-hidden="true"
          draggable={false}
        />
        {ya_an > 0 && (
          <div
            className="immersive-starfield"
            aria-hidden="true"
            style={{ background: `rgba(0, 0, 0, ${ya_an})` }}
          />
        )}
      </>
    )
  }

  return (
    <canvas
      key={shi_yong_2d_dou_di ? 'starfield-2d' : 'starfield-webgl2'}
      ref={hua_bu_yin_yong}
      className="immersive-starfield"
      aria-hidden="true"
    />
  )
}
