import type { ParticleQuality, ReactiveVisualsConfig } from '../../../shared/ipcTypes'
import type { AudioMotionFrame } from './audioAnalyzer'

export const STAR_BUCKETS = 24
export const MAX_AMBIENT_STARS = 6400

export interface AmbientStar {
  x: number
  y: number
  z: number
  bucket: number
  velocityX: number
  velocityY: number
  velocityZ: number
}

export interface StageCamera {
  scale: number
  pitch: number
  yaw: number
}

export interface LyricRotation {
  pitch: number
  yaw: number
}

export interface LyricSpin {
  rotation: LyricRotation
  pitchSpeed: number
  yawSpeed: number
}

const xian_zhi_fan_wei = (shu_zhi: number, zui_xiao_zhi: number, zui_da_zhi: number) =>
  Math.max(zui_xiao_zhi, Math.min(zui_da_zhi, shu_zhi))

const sheng_cheng_wei_sui_ji_shu = (zhong_zi: number) => {
  let nei_bu_zhuang_tai = zhong_zi >>> 0
  return () => {
    nei_bu_zhuang_tai |= 0
    nei_bu_zhuang_tai = (nei_bu_zhuang_tai + 0x6d2b79f5) | 0
    let hun_he_zhi = Math.imul(nei_bu_zhuang_tai ^ (nei_bu_zhuang_tai >>> 15), 1 | nei_bu_zhuang_tai)
    hun_he_zhi = (hun_he_zhi + Math.imul(hun_he_zhi ^ (hun_he_zhi >>> 7), 61 | hun_he_zhi)) ^ hun_he_zhi
    return ((hun_he_zhi ^ (hun_he_zhi >>> 14)) >>> 0) / 4294967296
  }
}

export const hashSeed = (wen_ben: string) => {
  let ha_xi_zhi = 2166136261
  for (let suo_yin = 0; suo_yin < wen_ben.length; suo_yin += 1) {
    ha_xi_zhi ^= wen_ben.charCodeAt(suo_yin)
    ha_xi_zhi = Math.imul(ha_xi_zhi, 16777619)
  }
  return ha_xi_zhi >>> 0
}

export const starCountForQuality = (hua_zhi_deng_ji: ParticleQuality) => {
  if (hua_zhi_deng_ji === 'off') return 0
  if (hua_zhi_deng_ji === 'low') return 1200
  if (hua_zhi_deng_ji === 'high') return MAX_AMBIENT_STARS
  return 3600
}

export const createAmbientStars = (zhong_zi: number, shu_liang: number): AmbientStar[] => {
  const sui_ji_han_shu = sheng_cheng_wei_sui_ji_shu(zhong_zi)
  const an_quan_shu_liang = xian_zhi_fan_wei(Math.floor(shu_liang), 0, MAX_AMBIENT_STARS)
  const xing_chen_lie_biao = new Array<AmbientStar>(an_quan_shu_liang)
  for (let suo_yin = 0; suo_yin < an_quan_shu_liang; suo_yin += 1) {
    const sui_ji_heng_xiang = sui_ji_han_shu() * 2 - 1
    const sui_ji_zong_xiang = sui_ji_han_shu()
    const sui_ji_shen_du = sui_ji_han_shu()
    const kuo_san_pian_yi = sui_ji_han_shu() + sui_ji_han_shu() + sui_ji_han_shu() - 1.5
    const shi_fou_xing_dai = suo_yin % 10 < 7
    const xuan_bi_bian_hao = suo_yin % 2
    const heng_zuo_biao = sui_ji_heng_xiang * 1.65
    const zong_zuo_biao = shi_fou_xing_dai
      ? -0.4 * sui_ji_heng_xiang +
        Math.sin(sui_ji_heng_xiang * 3.1 + xuan_bi_bian_hao * 0.9) * 0.22 +
        (xuan_bi_bian_hao - 0.5) * 0.1 +
        kuo_san_pian_yi * (0.025 + sui_ji_zong_xiang * 0.1)
      : (sui_ji_zong_xiang - 0.5) * 2.3
    const shen_du_zuo_biao = shi_fou_xing_dai
      ? Math.cos(sui_ji_heng_xiang * 2.7 + xuan_bi_bian_hao) * 0.34 +
        (xuan_bi_bian_hao - 0.5) * 0.35 +
        (sui_ji_shen_du - 0.5) * 0.16
      : (sui_ji_shen_du - 0.5) * 1.7
    const xing_deng_sui_ji = sui_ji_han_shu()
    const chi_cun_dang_wei = xing_deng_sui_ji < 0.74 ? 0 : xing_deng_sui_ji < 0.96 ? 1 : 2
    const se_diao_suo_yin = Math.floor(sui_ji_han_shu() * 4)
    const liang_du_dang_wei = sui_ji_han_shu() < 0.66 ? 0 : 1
    const yun_dong_fang_xiang = sui_ji_han_shu() * Math.PI * 2
    const yun_dong_su_lv = 0.012 + sui_ji_han_shu() * 0.025
    xing_chen_lie_biao[suo_yin] = {
      x: heng_zuo_biao,
      y: zong_zuo_biao,
      z: shen_du_zuo_biao,
      bucket: chi_cun_dang_wei * 8 + se_diao_suo_yin * 2 + liang_du_dang_wei,
      velocityX: Math.cos(yun_dong_fang_xiang) * yun_dong_su_lv,
      velocityY: Math.sin(yun_dong_fang_xiang) * yun_dong_su_lv,
      velocityZ: (sui_ji_han_shu() - 0.5) * 0.018,
    }
  }
  return xing_chen_lie_biao
}

export const ambientStarBuffers = (xing_chen_lie_biao: AmbientStar[]) => {
  const fen_tong_rong_liang = new Int32Array(STAR_BUCKETS)
  for (const xing_chen of xing_chen_lie_biao) fen_tong_rong_liang[xing_chen.bucket] += 2
  return Array.from({ length: STAR_BUCKETS }, (_zhan_wei, suo_yin) => new Float32Array(fen_tong_rong_liang[suo_yin]))
}

export const projectAmbientStars = (
  xing_chen_lie_biao: AmbientStar[],
  hua_bu_kuan_du: number,
  hua_bu_gao_du: number,
  pian_hang_hu_du: number,
  fu_yang_hu_du: number,
  tou_ying_dian_huan_cun: Float32Array[],
  yi_yong_ji_shu: Int32Array | number[],
  yi_shi_miao_shu: number,
  shi_jue_pei_zhi: ReactiveVisualsConfig,
  yin_pin_zhen: AudioMotionFrame,
) => {
  for (let suo_yin = 0; suo_yin < STAR_BUCKETS; suo_yin += 1) yi_yong_ji_shu[suo_yin] = 0
  if (
    hua_bu_kuan_du <= 0 ||
    hua_bu_gao_du <= 0 ||
    !Number.isFinite(pian_hang_hu_du) ||
    !Number.isFinite(fu_yang_hu_du)
  ) {
    return
  }
  const pian_hang_yu_xian = Math.cos(pian_hang_hu_du)
  const pian_hang_zheng_xian = Math.sin(pian_hang_hu_du)
  const fu_yang_yu_xian = Math.cos(fu_yang_hu_du)
  const fu_yang_zheng_xian = Math.sin(fu_yang_hu_du)
  const ji_zhun_chi_cun = Math.min(hua_bu_kuan_du, hua_bu_gao_du)
  const jiao_ju = ji_zhun_chi_cun * (3.2 - shi_jue_pei_zhi.depth * 2)
  const an_quan_shi_jian = Number.isFinite(yi_shi_miao_shu) ? yi_shi_miao_shu : 0
  const yao_bai_liang = Math.sin(an_quan_shi_jian * 0.45) * 0.65
  const niu_zhuan_liang = shi_jue_pei_zhi.twist * (0.25 + Math.sin(an_quan_shi_jian * 0.07) * 0.15)
  const kuo_zhang_xi_shu =
    1 +
    shi_jue_pei_zhi.scatter * 0.85 +
    yin_pin_zhen.beatImpulse * shi_jue_pei_zhi.intensity * shi_jue_pei_zhi.bassWeight * 0.045
  for (let suo_yin = 0; suo_yin < xing_chen_lie_biao.length; suo_yin += 1) {
    const xing_chen = xing_chen_lie_biao[suo_yin]
    const pian_yi_x = (((xing_chen.x + xing_chen.velocityX * an_quan_shi_jian + 1.8) % 3.6 + 3.6) % 3.6 - 1.8)
    const pian_yi_y = (((xing_chen.y + xing_chen.velocityY * an_quan_shi_jian + 1.3) % 2.6 + 2.6) % 2.6 - 1.3)
    const pian_yi_z = (((xing_chen.z + xing_chen.velocityZ * an_quan_shi_jian + 1) % 2 + 2) % 2 - 1)
    const kong_jian_x =
      (pian_yi_x + xing_chen.velocityY * yao_bai_liang + xing_chen.z * niu_zhuan_liang) *
      hua_bu_kuan_du *
      0.38 *
      kuo_zhang_xi_shu
    const kong_jian_y =
      (pian_yi_y +
        xing_chen.velocityX * yao_bai_liang +
        xing_chen.x * niu_zhuan_liang * 0.3 +
        xing_chen.velocityY * shi_jue_pei_zhi.scatter * 12) *
      hua_bu_gao_du *
      0.68 *
      kuo_zhang_xi_shu
    const kong_jian_z = pian_yi_z * ji_zhun_chi_cun * (0.5 + shi_jue_pei_zhi.depth * 1.5)
    const xuan_zhuan_x = kong_jian_x * pian_hang_yu_xian + kong_jian_z * pian_hang_zheng_xian
    const xuan_zhuan_z = kong_jian_z * pian_hang_yu_xian - kong_jian_x * pian_hang_zheng_xian
    const xuan_zhuan_y = kong_jian_y * fu_yang_yu_xian - xuan_zhuan_z * fu_yang_zheng_xian
    const jing_shen_ju_li = kong_jian_y * fu_yang_zheng_xian + xuan_zhuan_z * fu_yang_yu_xian
    if (jiao_ju + jing_shen_ju_li < jiao_ju * 0.25) continue
    const tou_shi_bi_li = jiao_ju / (jiao_ju + jing_shen_ju_li)
    const ping_mu_x = hua_bu_kuan_du * 0.5 + xuan_zhuan_x * tou_shi_bi_li
    const ping_mu_y = hua_bu_gao_du * 0.48 + xuan_zhuan_y * tou_shi_bi_li
    if (ping_mu_x < -4 || ping_mu_x > hua_bu_kuan_du + 4 || ping_mu_y < -4 || ping_mu_y > hua_bu_gao_du + 4) continue
    const fen_tong_suo_yin = xing_chen.bucket
    const xie_ru_pian_yi = yi_yong_ji_shu[fen_tong_suo_yin] as number
    const mu_biao_huan_cun = tou_ying_dian_huan_cun[fen_tong_suo_yin]
    if (xie_ru_pian_yi + 1 >= mu_biao_huan_cun.length) continue
    mu_biao_huan_cun[xie_ru_pian_yi] = ping_mu_x
    mu_biao_huan_cun[xie_ru_pian_yi + 1] = ping_mu_y
    yi_yong_ji_shu[fen_tong_suo_yin] = xie_ru_pian_yi + 2
  }
}

export const weightedAudioEnergy = (yin_pin_zhen: AudioMotionFrame, shi_jue_pei_zhi: ReactiveVisualsConfig) =>
  xian_zhi_fan_wei(
    (yin_pin_zhen.bass * shi_jue_pei_zhi.bassWeight +
      yin_pin_zhen.mid * shi_jue_pei_zhi.midWeight +
      yin_pin_zhen.treble * shi_jue_pei_zhi.trebleWeight) /
      2.1,
    0,
    1,
  )

export const computeStageCamera = (
  yin_pin_zhen: AudioMotionFrame,
  shi_jue_pei_zhi: ReactiveVisualsConfig,
  shi_fou_xiang_ying: boolean,
): StageCamera => {
  if (!shi_fou_xiang_ying || !shi_jue_pei_zhi.cinemaEnabled || shi_jue_pei_zhi.intensity <= 0 || shi_jue_pei_zhi.cinema <= 0) {
    return { scale: 1, pitch: 0, yaw: 0 }
  }
  const yun_jing_qiang_du = shi_jue_pei_zhi.intensity * shi_jue_pei_zhi.cinema
  const zong_he_neng_liang = weightedAudioEnergy(yin_pin_zhen, shi_jue_pei_zhi)
  const gu_dian_fen_liang = yin_pin_zhen.beatImpulse * shi_jue_pei_zhi.bassWeight
  const gui_dao_fu_yang = yin_pin_zhen.bass - yin_pin_zhen.treble
  const gui_dao_pian_hang = yin_pin_zhen.mid - yin_pin_zhen.bass * 0.5
  const fu_yang_jiao =
    (gui_dao_fu_yang * zong_he_neng_liang * 2 -
      gu_dian_fen_liang * 1.6 -
      yin_pin_zhen.bass * shi_jue_pei_zhi.bassWeight * 0.35) *
    yun_jing_qiang_du
  return {
    scale: 1 + (gu_dian_fen_liang * 0.018 + zong_he_neng_liang * 0.006) * yun_jing_qiang_du,
    pitch: fu_yang_jiao,
    yaw:
      (gui_dao_pian_hang * zong_he_neng_liang * 3.8 +
        yin_pin_zhen.mid * shi_jue_pei_zhi.midWeight -
        yin_pin_zhen.treble * shi_jue_pei_zhi.trebleWeight) *
      yun_jing_qiang_du *
      1.3,
  }
}

export const rotateLyric = (
  dang_qian_xuan_zhuan: LyricRotation,
  shui_ping_wei_yi: number,
  chui_zhi_wei_yi: number,
): LyricRotation => ({
  yaw: xian_zhi_fan_wei(dang_qian_xuan_zhuan.yaw + shui_ping_wei_yi * 0.32, -68, 68),
  pitch: xian_zhi_fan_wei(dang_qian_xuan_zhuan.pitch - chui_zhi_wei_yi * 0.32, -42, 42),
})

export const lyricReleaseSpin = (
  dang_qian_xuan_zhuan: LyricRotation,
  shui_ping_su_du: number,
  chui_zhi_su_du: number,
): LyricSpin => ({
  rotation: { ...dang_qian_xuan_zhuan },
  yawSpeed: xian_zhi_fan_wei(shui_ping_su_du * 0.018, -1.2, 1.2),
  pitchSpeed: xian_zhi_fan_wei(-chui_zhi_su_du * 0.018, -1.2, 1.2),
})

export const advanceLyricSpin = (guan_xing_zhuang_tai: LyricSpin, jian_ge_miao_shu: number): LyricSpin => {
  const bu_chang = xian_zhi_fan_wei(jian_ge_miao_shu, 0, 0.05)
  const zu_ni_xi_shu = Math.pow(0.08, bu_chang)
  const xia_yi_pian_hang_su_du = guan_xing_zhuang_tai.yawSpeed * zu_ni_xi_shu
  const xia_yi_fu_yang_su_du = guan_xing_zhuang_tai.pitchSpeed * zu_ni_xi_shu
  const xia_yi_xuan_zhuan = rotateLyric(
    guan_xing_zhuang_tai.rotation,
    (xia_yi_pian_hang_su_du * bu_chang * 60) / 0.32,
    (-xia_yi_fu_yang_su_du * bu_chang * 60) / 0.32,
  )
  return {
    rotation: {
      yaw: Math.abs(xia_yi_pian_hang_su_du) < 0.001 ? xia_yi_xuan_zhuan.yaw * 0.92 : xia_yi_xuan_zhuan.yaw,
      pitch: Math.abs(xia_yi_fu_yang_su_du) < 0.001 ? xia_yi_xuan_zhuan.pitch * 0.92 : xia_yi_xuan_zhuan.pitch,
    },
    yawSpeed: Math.abs(xia_yi_pian_hang_su_du) < 0.0015 ? 0 : xia_yi_pian_hang_su_du,
    pitchSpeed: Math.abs(xia_yi_fu_yang_su_du) < 0.0015 ? 0 : xia_yi_fu_yang_su_du,
  }
}

export const extractDominantHue = async (tu_pian_di_zhi: string, mo_ren_yan_se = '#A8F6FF'): Promise<string> => {
  if (!tu_pian_di_zhi || typeof Image === 'undefined') return mo_ren_yan_se
  try {
    const tu_pian_dui_xiang = new Image()
    tu_pian_dui_xiang.crossOrigin = 'anonymous'
    tu_pian_dui_xiang.src = tu_pian_di_zhi
    await new Promise<void>((wan_cheng, ju_jue) => {
      tu_pian_dui_xiang.onload = () => wan_cheng()
      tu_pian_dui_xiang.onerror = () => ju_jue(new Error('image load failed'))
    })
    const hua_bu = document.createElement('canvas')
    hua_bu.width = 24
    hua_bu.height = 24
    const hui_tu_shang_xia_wen = hua_bu.getContext('2d')
    if (!hui_tu_shang_xia_wen) return mo_ren_yan_se
    hui_tu_shang_xia_wen.drawImage(tu_pian_dui_xiang, 0, 0, 24, 24)
    const xiang_su_shu_ju = hui_tu_shang_xia_wen.getImageData(0, 0, 24, 24).data
    let hong_se_lei_ji = 0
    let lv_se_lei_ji = 0
    let lan_se_lei_ji = 0
    let quan_zhong_zong_he = 0
    for (let suo_yin = 0; suo_yin < xiang_su_shu_ju.length; suo_yin += 4) {
      const tou_ming_du = xiang_su_shu_ju[suo_yin + 3] / 255
      const ming_liang_du = (xiang_su_shu_ju[suo_yin] + xiang_su_shu_ju[suo_yin + 1] + xiang_su_shu_ju[suo_yin + 2]) / 765
      const gong_xian_quan_zhong = tou_ming_du * (0.35 + ming_liang_du)
      hong_se_lei_ji += xiang_su_shu_ju[suo_yin] * gong_xian_quan_zhong
      lv_se_lei_ji += xiang_su_shu_ju[suo_yin + 1] * gong_xian_quan_zhong
      lan_se_lei_ji += xiang_su_shu_ju[suo_yin + 2] * gong_xian_quan_zhong
      quan_zhong_zong_he += gong_xian_quan_zhong
    }
    if (!quan_zhong_zong_he) return mo_ren_yan_se
    return `#${[hong_se_lei_ji, lv_se_lei_ji, lan_se_lei_ji]
      .map((tong_dao_zhi) => Math.round(tong_dao_zhi / quan_zhong_zong_he).toString(16).padStart(2, '0'))
      .join('')}`
  } catch {
    return mo_ren_yan_se
  }
}
