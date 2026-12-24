import { useEffect, useMemo, useRef } from 'react'
import type { ImmersiveConfig, Track } from '../../../shared/ipcTypes'
import { DesktopAudioAnalyzer } from './audioAnalyzer'
import {
  ambientStarBuffers,
  computeStageCamera,
  createAmbientStars,
  hashSeed,
  projectAmbientStars,
  starCountForQuality,
} from './starfieldEngine'

export interface StarfieldCanvasProps {
  track: Track | null
  immersive: ImmersiveConfig
  analyzer: DesktopAudioAnalyzer
  playing: boolean
  audioElements?: Array<HTMLAudioElement | null>
  dominantHue?: string
  dragRotation?: { pitch: number; yaw: number }
}

const xian_zhi_ling_dao_yi = (shu_zhi: number) => Math.max(0, Math.min(1, shu_zhi))
const kong_yin_pin_yuan_su_lie_biao: Array<HTMLAudioElement | null> = []

const shi_liu_jin_zhi_zhuan_rgb = (yan_se_wen_ben: string) => {
  const qu_jing_hao = yan_se_wen_ben.replace('#', '')
  const biao_zhun_hua =
    qu_jing_hao.length === 3
      ? qu_jing_hao
          .split('')
          .map((zi_fu) => zi_fu + zi_fu)
          .join('')
      : qu_jing_hao
  const jie_xi_shu_zhi = Number.parseInt(biao_zhun_hua, 16)
  if (!Number.isFinite(jie_xi_shu_zhi)) return [168, 246, 255]
  return [(jie_xi_shu_zhi >> 16) & 255, (jie_xi_shu_zhi >> 8) & 255, jie_xi_shu_zhi & 255]
}

export default function StarfieldCanvas({
  track: dang_qian_qu_mu,
  immersive: chen_jin_pei_zhi,
  analyzer: yin_pin_fen_xi_qi,
  playing: zheng_zai_bo_fang,
  audioElements: yin_pin_yuan_su_lie_biao = kong_yin_pin_yuan_su_lie_biao,
  dominantHue: zhu_se_diao,
  dragRotation: tuo_zhuai_xuan_zhuan,
}: StarfieldCanvasProps) {
  const hua_bu_yin_yong = useRef<HTMLCanvasElement>(null)
  const dong_hua_zhen_yin_yong = useRef<number | undefined>()
  const bi_zhi_tu_pian_yin_yong = useRef<HTMLImageElement | null>(null)
  const ke_jian_yin_yong = useRef(true)
  const chen_jin_pei_zhi_yin_yong = useRef(chen_jin_pei_zhi)
  const bo_fang_zhuang_tai_yin_yong = useRef(zheng_zai_bo_fang)
  const se_diao_yin_yong = useRef(zhu_se_diao || chen_jin_pei_zhi.lyricColor || '#A8F6FF')
  const yin_pin_yuan_su_yin_yong = useRef(yin_pin_yuan_su_lie_biao)
  const tuo_zhuai_xuan_zhuan_yin_yong = useRef(tuo_zhuai_xuan_zhuan ?? { pitch: 0, yaw: 0 })
  const xiang_wei_yin_yong = useRef(0)
  const shang_ci_shi_ke_yin_yong = useRef<number | null>(null)
  const ping_hua_qiang_diao_yin_yong = useRef(0)

  chen_jin_pei_zhi_yin_yong.current = chen_jin_pei_zhi
  bo_fang_zhuang_tai_yin_yong.current = zheng_zai_bo_fang
  se_diao_yin_yong.current = zhu_se_diao || chen_jin_pei_zhi.lyricColor || '#A8F6FF'
  yin_pin_yuan_su_yin_yong.current = yin_pin_yuan_su_lie_biao
  tuo_zhuai_xuan_zhuan_yin_yong.current = tuo_zhuai_xuan_zhuan ?? { pitch: 0, yaw: 0 }

  const xing_chen_lie_biao = useMemo(() => {
    const li_zi_shu_liang = starCountForQuality(chen_jin_pei_zhi.particleQuality)
    return li_zi_shu_liang ? createAmbientStars(hashSeed(dang_qian_qu_mu?.id || 'music-plus'), li_zi_shu_liang) : []
  }, [chen_jin_pei_zhi.particleQuality, dang_qian_qu_mu?.id])
  const tou_ying_huan_cun = useMemo(() => ambientStarBuffers(xing_chen_lie_biao), [xing_chen_lie_biao])
  const yi_yong_ji_shu = useMemo(() => new Int32Array(24), [xing_chen_lie_biao])
  const xing_chen_yin_yong = useRef(xing_chen_lie_biao)
  const tou_ying_huan_cun_yin_yong = useRef(tou_ying_huan_cun)
  const yi_yong_ji_shu_yin_yong = useRef(yi_yong_ji_shu)
  xing_chen_yin_yong.current = xing_chen_lie_biao
  tou_ying_huan_cun_yin_yong.current = tou_ying_huan_cun
  yi_yong_ji_shu_yin_yong.current = yi_yong_ji_shu

  useEffect(() => {
    for (const yin_pin_yuan_su of yin_pin_yuan_su_yin_yong.current) {
      if (yin_pin_yuan_su) yin_pin_fen_xi_qi.attachAudioElement(yin_pin_yuan_su)
    }
  }, [yin_pin_fen_xi_qi])

  useEffect(() => {
    const zi_ding_yi_bi_zhi = chen_jin_pei_zhi.customWallpaper
    bi_zhi_tu_pian_yin_yong.current = null
    if (!zi_ding_yi_bi_zhi) return
    const tu_pian_shi_li = new Image()
    tu_pian_shi_li.onload = () => {
      bi_zhi_tu_pian_yin_yong.current = tu_pian_shi_li
    }
    tu_pian_shi_li.src = zi_ding_yi_bi_zhi
    return () => {
      tu_pian_shi_li.onload = null
    }
  }, [chen_jin_pei_zhi.customWallpaper])

  useEffect(() => {
    const hua_bu_yuan_su = hua_bu_yin_yong.current
    if (!hua_bu_yuan_su) return
    const hui_tu_shang_xia_wen = hua_bu_yuan_su.getContext('2d')
    if (!hui_tu_shang_xia_wen) return
    let hua_bu_kuan_du = 0
    let hua_bu_gao_du = 0
    const chong_suan_chi_cun = () => {
      const bian_jie_ju_xing = hua_bu_yuan_su.getBoundingClientRect()
      const xiang_su_bi = Math.min(2, window.devicePixelRatio || 1)
      hua_bu_kuan_du = Math.max(1, bian_jie_ju_xing.width)
      hua_bu_gao_du = Math.max(1, bian_jie_ju_xing.height)
      const mu_biao_kuan_du = Math.round(hua_bu_kuan_du * xiang_su_bi)
      const mu_biao_gao_du = Math.round(hua_bu_gao_du * xiang_su_bi)
      if (mu_biao_kuan_du !== hua_bu_yuan_su.width || mu_biao_gao_du !== hua_bu_yuan_su.height) {
        hua_bu_yuan_su.width = mu_biao_kuan_du
        hua_bu_yuan_su.height = mu_biao_gao_du
        hui_tu_shang_xia_wen.setTransform(xiang_su_bi, 0, 0, xiang_su_bi, 0, 0)
      }
    }
    chong_suan_chi_cun()
    const chi_cun_jian_ting_qi = new ResizeObserver(chong_suan_chi_cun)
    chi_cun_jian_ting_qi.observe(hua_bu_yuan_su)
    const ke_jian_jian_ting_qi = new IntersectionObserver(
      ([jiao_cha_xiang]) => {
        ke_jian_yin_yong.current = Boolean(jiao_cha_xiang?.isIntersecting)
      },
      { threshold: 0.01 },
    )
    ke_jian_jian_ting_qi.observe(hua_bu_yuan_su)
    const hui_zhi_zhen = (dang_qian_shi_ke: number) => {
      dong_hua_zhen_yin_yong.current = window.requestAnimationFrame(hui_zhi_zhen)
      const shang_ci_shi_ke = shang_ci_shi_ke_yin_yong.current ?? dang_qian_shi_ke
      const zhen_shi_cha = Math.min(0.05, Math.max(0, (dang_qian_shi_ke - shang_ci_shi_ke) / 1000))
      shang_ci_shi_ke_yin_yong.current = dang_qian_shi_ke
      const dang_qian_pei_zhi = chen_jin_pei_zhi_yin_yong.current
      const jian_shao_dong_hua =
        dang_qian_pei_zhi.respectReducedMotion && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      const te_xiao_yi_qi_yong = dang_qian_pei_zhi.visualEffectsEnabled && !jian_shao_dong_hua
      if (bo_fang_zhuang_tai_yin_yong.current && dang_qian_pei_zhi.backgroundMotion && !jian_shao_dong_hua) {
        xiang_wei_yin_yong.current += zhen_shi_cha * dang_qian_pei_zhi.reactiveVisuals.speed
      }
      if (!ke_jian_yin_yong.current || document.visibilityState === 'hidden') return
      if (hua_bu_kuan_du <= 0 || hua_bu_gao_du <= 0) return
      const lei_ji_shi_jian = xiang_wei_yin_yong.current
      const shi_jue_can_shu = dang_qian_pei_zhi.reactiveVisuals
      const yin_pin_zhen = yin_pin_fen_xi_qi.sample(
        shi_jue_can_shu,
        bo_fang_zhuang_tai_yin_yong.current && te_xiao_yi_qi_yong,
      )
      const qiang_diao_mu_biao = te_xiao_yi_qi_yong
        ? yin_pin_zhen.treble * shi_jue_can_shu.trebleWeight * 0.15 +
          yin_pin_zhen.beat * shi_jue_can_shu.bassWeight * 0.35 +
          yin_pin_zhen.beatImpulse * 0.25
        : 0
      ping_hua_qiang_diao_yin_yong.current +=
        (qiang_diao_mu_biao - ping_hua_qiang_diao_yin_yong.current) * Math.min(1, zhen_shi_cha * 10)
      const zhu_se_rgb = shi_liu_jin_zhi_zhuan_rgb(se_diao_yin_yong.current)
      hui_tu_shang_xia_wen.clearRect(0, 0, hua_bu_kuan_du, hua_bu_gao_du)
      if (bi_zhi_tu_pian_yin_yong.current) {
        const bi_zhi_tu_pian = bi_zhi_tu_pian_yin_yong.current
        const suo_fang_bi_li = Math.max(hua_bu_kuan_du / bi_zhi_tu_pian.width, hua_bu_gao_du / bi_zhi_tu_pian.height)
        const hui_zhi_kuan_du = bi_zhi_tu_pian.width * suo_fang_bi_li
        const hui_zhi_gao_du = bi_zhi_tu_pian.height * suo_fang_bi_li
        hui_tu_shang_xia_wen.globalAlpha = 0.76
        hui_tu_shang_xia_wen.drawImage(
          bi_zhi_tu_pian,
          (hua_bu_kuan_du - hui_zhi_kuan_du) / 2,
          (hua_bu_gao_du - hui_zhi_gao_du) / 2,
          hui_zhi_kuan_du,
          hui_zhi_gao_du,
        )
        hui_tu_shang_xia_wen.globalAlpha = 1
      } else {
        const bei_jing_jian_bian = hui_tu_shang_xia_wen.createLinearGradient(0, 0, hua_bu_kuan_du, hua_bu_gao_du)
        bei_jing_jian_bian.addColorStop(0, '#02050c')
        bei_jing_jian_bian.addColorStop(0.52, '#050a15')
        bei_jing_jian_bian.addColorStop(1, '#010207')
        hui_tu_shang_xia_wen.fillStyle = bei_jing_jian_bian
        hui_tu_shang_xia_wen.fillRect(0, 0, hua_bu_kuan_du, hua_bu_gao_du)
        const guang_yun_jian_bian = hui_tu_shang_xia_wen.createRadialGradient(
          hua_bu_kuan_du * 0.52,
          hua_bu_gao_du * 0.42,
          0,
          hua_bu_kuan_du * 0.52,
          hua_bu_gao_du * 0.42,
          Math.max(hua_bu_kuan_du, hua_bu_gao_du) * 0.75,
        )
        const guang_yun_mai_dong =
          0.15 +
          (te_xiao_yi_qi_yong ? yin_pin_zhen.beatImpulse * 0.12 : 0) +
          (te_xiao_yi_qi_yong && dang_qian_pei_zhi.backgroundMotion ? Math.sin(lei_ji_shi_jian * 0.35) * 0.025 : 0)
        guang_yun_jian_bian.addColorStop(0, `rgba(${zhu_se_rgb[0]},${zhu_se_rgb[1]},${zhu_se_rgb[2]},${guang_yun_mai_dong})`)
        guang_yun_jian_bian.addColorStop(1, 'rgba(0,0,0,0)')
        hui_tu_shang_xia_wen.fillStyle = guang_yun_jian_bian
        hui_tu_shang_xia_wen.fillRect(0, 0, hua_bu_kuan_du, hua_bu_gao_du)
      }

      const dang_qian_xing_chen = xing_chen_yin_yong.current
      const dang_qian_tou_ying_dian = tou_ying_huan_cun_yin_yong.current
      const dang_qian_yi_yong = yi_yong_ji_shu_yin_yong.current
      if (!bi_zhi_tu_pian_yin_yong.current && dang_qian_xing_chen.length) {
        const wu_tai_xiang_ji = computeStageCamera(
          yin_pin_zhen,
          shi_jue_can_shu,
          te_xiao_yi_qi_yong && bo_fang_zhuang_tai_yin_yong.current && dang_qian_pei_zhi.starPulseEnabled,
        )
        const tuo_zhuai_zi_tai = tuo_zhuai_xuan_zhuan_yin_yong.current
        const pian_hang_hu_du =
          ((tuo_zhuai_zi_tai.yaw + wu_tai_xiang_ji.yaw) * Math.PI) / 180 +
          (te_xiao_yi_qi_yong ? Math.sin(lei_ji_shi_jian * 0.025) * 0.045 : 0)
        const fu_yang_hu_du =
          ((tuo_zhuai_zi_tai.pitch + wu_tai_xiang_ji.pitch) * Math.PI) / 180 +
          (te_xiao_yi_qi_yong ? Math.sin(lei_ji_shi_jian * 0.019) * 0.025 : 0)
        projectAmbientStars(
          dang_qian_xing_chen,
          hua_bu_kuan_du,
          hua_bu_gao_du,
          pian_hang_hu_du,
          fu_yang_hu_du,
          dang_qian_tou_ying_dian,
          dang_qian_yi_yong,
          lei_ji_shi_jian,
          shi_jue_can_shu,
          yin_pin_zhen,
        )
        const xing_chen_se_ban = [
          [111, 136, 159],
          [146, 164, 187],
          [159, 186, 200],
          [188, 208, 221],
        ]
        for (let fen_tong_suo_yin = 0; fen_tong_suo_yin < 24; fen_tong_suo_yin += 1) {
          const zuo_biao_shu_liang = dang_qian_yi_yong[fen_tong_suo_yin]
          if (!zuo_biao_shu_liang) continue
          const shan_shuo_xi_shu =
            0.96 + (te_xiao_yi_qi_yong ? Math.sin(lei_ji_shi_jian * 0.19 + fen_tong_suo_yin * 1.7) * 0.035 : 0)
          const zeng_yi_xi_shu = 1 + ping_hua_qiang_diao_yin_yong.current * shi_jue_can_shu.intensity
          const ji_chu_tou_ming_du = fen_tong_suo_yin % 2 ? 0.72 : 0.42
          const liang_du = xian_zhi_ling_dao_yi(
            ji_chu_tou_ming_du * shan_shuo_xi_shu * zeng_yi_xi_shu * (1 - shi_jue_can_shu.backgroundDim * 0.65),
          )
          const ji_chu_se_diao = xing_chen_se_ban[Math.floor((fen_tong_suo_yin % 8) / 2)]
          const hun_se_bi_li = xian_zhi_ling_dao_yi((shi_jue_can_shu.colorTension - 0.6) * 0.35)
          const hong_zhi = Math.round(ji_chu_se_diao[0] * (1 - hun_se_bi_li) + zhu_se_rgb[0] * hun_se_bi_li)
          const lv_zhi = Math.round(ji_chu_se_diao[1] * (1 - hun_se_bi_li) + zhu_se_rgb[1] * hun_se_bi_li)
          const lan_zhi = Math.round(ji_chu_se_diao[2] * (1 - hun_se_bi_li) + zhu_se_rgb[2] * hun_se_bi_li)
          const fen_tong_zuo_biao = dang_qian_tou_ying_dian[fen_tong_suo_yin]
          const li_zi_ban_jing =
            (fen_tong_suo_yin < 8 ? 0.65 : fen_tong_suo_yin < 16 ? 0.95 : 1.3) * shi_jue_can_shu.particleSize
          if (shi_jue_can_shu.particleGlow && shi_jue_can_shu.bloom > 0) {
            const hui_guang_ban_jing = li_zi_ban_jing * 3.8
            hui_tu_shang_xia_wen.fillStyle = `rgba(${hong_zhi},${lv_zhi},${lan_zhi},${xian_zhi_ling_dao_yi(liang_du * 0.16 * shi_jue_can_shu.bloom)})`
            hui_tu_shang_xia_wen.beginPath()
            for (let zuo_biao_suo_yin = 0; zuo_biao_suo_yin < zuo_biao_shu_liang; zuo_biao_suo_yin += 2) {
              const dian_x = fen_tong_zuo_biao[zuo_biao_suo_yin]
              const dian_y = fen_tong_zuo_biao[zuo_biao_suo_yin + 1]
              hui_tu_shang_xia_wen.moveTo(dian_x + hui_guang_ban_jing, dian_y)
              hui_tu_shang_xia_wen.arc(dian_x, dian_y, hui_guang_ban_jing, 0, Math.PI * 2)
            }
            hui_tu_shang_xia_wen.fill()
          }
          hui_tu_shang_xia_wen.fillStyle = `rgba(${hong_zhi},${lv_zhi},${lan_zhi},${liang_du})`
          hui_tu_shang_xia_wen.beginPath()
          for (let zuo_biao_suo_yin = 0; zuo_biao_suo_yin < zuo_biao_shu_liang; zuo_biao_suo_yin += 2) {
            const dian_x = fen_tong_zuo_biao[zuo_biao_suo_yin]
            const dian_y = fen_tong_zuo_biao[zuo_biao_suo_yin + 1]
            hui_tu_shang_xia_wen.moveTo(dian_x + li_zi_ban_jing, dian_y)
            hui_tu_shang_xia_wen.arc(dian_x, dian_y, li_zi_ban_jing, 0, Math.PI * 2)
          }
          hui_tu_shang_xia_wen.fill()
        }
      }

      const ya_an_cheng_du = xian_zhi_ling_dao_yi(shi_jue_can_shu.backgroundDim * 0.5)
      if (ya_an_cheng_du > 0) {
        hui_tu_shang_xia_wen.fillStyle = `rgba(0,0,0,${ya_an_cheng_du})`
        hui_tu_shang_xia_wen.fillRect(0, 0, hua_bu_kuan_du, hua_bu_gao_du)
      }

      const huo_qu_pin_duan_qiang_du = (pin_duan_suo_yin: number) => {
        const quan_zhong =
          pin_duan_suo_yin < 11
            ? shi_jue_can_shu.bassWeight
            : pin_duan_suo_yin < 25
              ? shi_jue_can_shu.midWeight
              : shi_jue_can_shu.trebleWeight
        return Math.min(1.5, yin_pin_zhen.spectrum[pin_duan_suo_yin] * quan_zhong)
      }
      const zhu_se_zi_fu_chuan = `rgb(${zhu_se_rgb[0]},${zhu_se_rgb[1]},${zhu_se_rgb[2]})`
      if (te_xiao_yi_qi_yong && shi_jue_can_shu.terrainEnabled) {
        const di_ping_xian_y = hua_bu_gao_du * shi_jue_can_shu.terrainOffset
        const di_xing_shen_du = hua_bu_gao_du * (0.08 + shi_jue_can_shu.terrainDepth * 0.26)
        const qian_jin_pian_yi = (lei_ji_shi_jian * 0.25) % 1
        hui_tu_shang_xia_wen.lineJoin = 'round'
        for (let hang_hao = 0; hang_hao <= 12; hang_hao += 1) {
          const tou_shi_jin_du = Math.min(1, (hang_hao + qian_jin_pian_yi) / 13)
          const di_xing_kuan_du = hua_bu_kuan_du * (0.25 + tou_shi_jin_du * 1.1)
          const hang_ji_zhun_y = di_ping_xian_y - di_xing_shen_du + di_xing_shen_du * tou_shi_jin_du * tou_shi_jin_du
          hui_tu_shang_xia_wen.beginPath()
          for (let pin_duan_suo_yin = 0; pin_duan_suo_yin < 32; pin_duan_suo_yin += 1) {
            const dian_x = hua_bu_kuan_du * 0.5 + (pin_duan_suo_yin / 31 - 0.5) * di_xing_kuan_du
            const bo_feng_gao_du =
              huo_qu_pin_duan_qiang_du(pin_duan_suo_yin) *
              hua_bu_gao_du *
              0.1 *
              shi_jue_can_shu.terrainHeight *
              (0.25 + tou_shi_jin_du * 0.75)
            if (pin_duan_suo_yin === 0) hui_tu_shang_xia_wen.moveTo(dian_x, hang_ji_zhun_y - bo_feng_gao_du)
            else hui_tu_shang_xia_wen.lineTo(dian_x, hang_ji_zhun_y - bo_feng_gao_du)
          }
          hui_tu_shang_xia_wen.strokeStyle = zhu_se_zi_fu_chuan
          hui_tu_shang_xia_wen.globalAlpha =
            (0.08 + tou_shi_jin_du * 0.32) * (1 - shi_jue_can_shu.backgroundDim * 0.85)
          hui_tu_shang_xia_wen.lineWidth = 0.5 + tou_shi_jin_du * 0.7
          hui_tu_shang_xia_wen.stroke()
          if (shi_jue_can_shu.particleGlow && shi_jue_can_shu.bloom > 0) {
            hui_tu_shang_xia_wen.globalAlpha = 0.07 * shi_jue_can_shu.bloom
            hui_tu_shang_xia_wen.lineWidth = 5
            hui_tu_shang_xia_wen.stroke()
          }
        }
      }
      if (te_xiao_yi_qi_yong && shi_jue_can_shu.spectrumEnabled) {
        const pin_pu_zong_kuan = hua_bu_kuan_du * 0.68
        const di_bu_y = hua_bu_gao_du * 0.78
        const zhu_jian_ju = pin_pu_zong_kuan / 32
        hui_tu_shang_xia_wen.strokeStyle = zhu_se_zi_fu_chuan
        hui_tu_shang_xia_wen.lineCap = 'round'
        hui_tu_shang_xia_wen.globalAlpha = 0.48 * (1 - shi_jue_can_shu.backgroundDim * 0.85)
        hui_tu_shang_xia_wen.lineWidth = Math.max(2, zhu_jian_ju * 0.36)
        for (let pin_duan_suo_yin = 0; pin_duan_suo_yin < 32; pin_duan_suo_yin += 1) {
          const zhu_x = (hua_bu_kuan_du - pin_pu_zong_kuan) * 0.5 + zhu_jian_ju * (pin_duan_suo_yin + 0.5)
          const zhu_gao = huo_qu_pin_duan_qiang_du(pin_duan_suo_yin) * hua_bu_gao_du * 0.047
          if (zhu_gao > 0.1) {
            hui_tu_shang_xia_wen.beginPath()
            hui_tu_shang_xia_wen.moveTo(zhu_x, di_bu_y)
            hui_tu_shang_xia_wen.lineTo(zhu_x, di_bu_y - zhu_gao)
            hui_tu_shang_xia_wen.stroke()
          }
        }
      }
      hui_tu_shang_xia_wen.globalAlpha = 1
    }
    dong_hua_zhen_yin_yong.current = window.requestAnimationFrame(hui_zhi_zhen)
    return () => {
      if (dong_hua_zhen_yin_yong.current) window.cancelAnimationFrame(dong_hua_zhen_yin_yong.current)
      chi_cun_jian_ting_qi.disconnect()
      ke_jian_jian_ting_qi.disconnect()
    }
  }, [yin_pin_fen_xi_qi])

  return <canvas ref={hua_bu_yin_yong} className="immersive-starfield" aria-hidden="true" />
}
