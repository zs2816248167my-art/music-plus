import type { ParticleQuality, ReactiveVisualsConfig } from '../../../shared/ipcTypes'
import type { AudioMotionFrame } from './audioAnalyzer'

export const STAR_BUCKETS = 24
export const MAX_AMBIENT_STARS = 6400

export const GPU_STAR_COUNTS: Record<ParticleQuality, number> = {
  off: 0,
  low: 6000,
  auto: 18000,
  high: 48000,
}

export const HERO_STAR_COUNT = 16
export const NEBULA_CLOUD_COUNT = 120
export const BOKEH_DUST_COUNT = 36
export const MAX_GRAVITY_WAVES = 3
export const MAX_METEORS = 4
export const TERRAIN_HISTORY_ROWS = 48
export const SPECTRUM_BAND_COUNT = 32

/** 主星 VBO 单顶点浮点步长：pos(3) + color(3) + magSize(1) + twinklePhase(1) + orbitParam(1) + groupType(1) */
export const STAR_VERTEX_STRIDE = 10
/** 主恒星（带衍射星芒）单实例步长：pos(3) + color(3) + size(1) + phase(1) */
export const HERO_STAR_STRIDE = 8
/** 3D 体积星云尘埃云团单实例步长：pos(3) + color(3) + radius(1) + density(1) + seed(1) + isDarkDust(1) */
export const NEBULA_CLOUD_STRIDE = 10
/** 前景虚焦散景微尘单实例步长：pos(3) + color(3) + radius(1) + phase(1) */
export const BOKEH_DUST_STRIDE = 8
/** 物理流星单实例步长：headX, headY, dirX, dirY, length, width, alpha, tempMix */
export const METEOR_INSTANCE_STRIDE = 8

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

export interface CosmicGalaxyData {
  seed: number
  maxStars: number
  stars: Float32Array
  heroStars: Float32Array
  heroCount: number
  clouds: Float32Array
  cloudCount: number
  bokeh: Float32Array
  bokehCount: number
}

export interface GravityWaveSlot {
  active: boolean
  originX: number
  originY: number
  age: number
  amplitude: number
  speed: number
  width: number
}

export interface MeteorSlot {
  active: boolean
  startX: number
  startY: number
  vx: number
  vy: number
  age: number
  duration: number
  length: number
  width: number
  tempMix: number
}

export interface CosmicMotionSnapshot {
  phase: number
  nebulaBreath: number
  clusterGlow: number
  sparkleExcite: number
  kickPulse: number
  cameraYaw: number
  cameraPitch: number
  cameraScale: number
  accentRgb: readonly [number, number, number]
  waveUniforms: Float32Array
  meteorInstances: Float32Array
  activeMeteorCount: number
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

const sheng_cheng_gao_si = (sui_ji: () => number) =>
  (sui_ji() + sui_ji() + sui_ji() + sui_ji() - 2) * 0.72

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

export const gpuStarCountForQuality = (hua_zhi_deng_ji: ParticleQuality): number =>
  GPU_STAR_COUNTS[hua_zhi_deng_ji] ?? GPU_STAR_COUNTS.auto

/** 按粒子画质档位与像素预算计算有效 DPR，防止 4K/2x DPR 下片元带宽过载。 */
export const computeEffectiveDpr = (
  she_bei_dpr: number,
  css_kuan_du: number,
  css_gao_du: number,
  hua_zhi_deng_ji: ParticleQuality,
  zi_shi_ying_bi_li = 1,
): number => {
  const an_quan_dpr = Number.isFinite(she_bei_dpr) && she_bei_dpr > 0 ? she_bei_dpr : 1
  const dang_wei_dpr_shang_xian =
    hua_zhi_deng_ji === 'high' ? 1.5 : hua_zhi_deng_ji === 'auto' ? 1.25 : 1.0
  const zui_da_xiang_su =
    hua_zhi_deng_ji === 'high'
      ? 4_200_000
      : hua_zhi_deng_ji === 'auto'
        ? 2_600_000
        : 1_600_000
  const mian_ji = Math.max(1, css_kuan_du * css_gao_du)
  const xiang_su_dpr_shang_xian = Math.sqrt(zui_da_xiang_su / mian_ji)
  const ji_chu_dpr = Math.min(an_quan_dpr, dang_wei_dpr_shang_xian, xiang_su_dpr_shang_xian)
  return xian_zhi_fan_wei(ji_chu_dpr * xian_zhi_fan_wei(zi_shi_ying_bi_li, 0.55, 1), 0.55, 1.5)
}

/** 真实黑体光谱 O/B/A/F/G/K/M 恒星色温映射（返回线性近似 0~1 RGB）。 */
const hei_ti_se_wen_rgb = (wen_du_yin_zi: number): [number, number, number] => {
  const fan_yi_2 = xian_zhi_fan_wei(wen_du_yin_zi, 0, 1)
  if (fan_yi_2 < 0.14) {
    // O / B 型高温蓝白巨星
    const jian_ming_5 = fan_yi_2 / 0.14
    return [0.62 + jian_ming_5 * 0.18, 0.76 + jian_ming_5 * 0.12, 1.0]
  }
  if (fan_yi_2 < 0.44) {
    // A / F 型冰白主序星
    const jian_ming_4 = (fan_yi_2 - 0.14) / 0.3
    return [0.80 + jian_ming_4 * 0.18, 0.88 + jian_ming_4 * 0.09, 1.0 - jian_ming_4 * 0.04]
  }
  if (fan_yi_2 < 0.72) {
    // G 型暖白淡金（太阳型）
    const jian_ming_3 = (fan_yi_2 - 0.44) / 0.28
    return [0.98 + jian_ming_3 * 0.02, 0.97 - jian_ming_3 * 0.06, 0.96 - jian_ming_3 * 0.17]
  }
  if (fan_yi_2 < 0.9) {
    // K 型琥珀暖星
    const jian_ming_2 = (fan_yi_2 - 0.72) / 0.18
    return [1.0, 0.91 - jian_ming_2 * 0.13, 0.79 - jian_ming_2 * 0.23]
  }
  // M 型柔和橙红巨星
  const jian_ming = (fan_yi_2 - 0.9) / 0.1
  return [1.0, 0.78 - jian_ming * 0.16, 0.56 - jian_ming * 0.16]
}

const xuan_zhuan_yin_he_mian = (
  heng_zhi_2: number,
  zong_zhi_3: number,
  shen_du: number,
  qing_jiao_z: number,
  qing_jiao_x: number,
): [number, number, number] => {
  const bian_liang_cz_2 = Math.cos(qing_jiao_z)
  const bian_liang_sz_2 = Math.sin(qing_jiao_z)
  const bian_liang_cx_2 = Math.cos(qing_jiao_x)
  const bian_liang_sx_2 = Math.sin(qing_jiao_x)
  const heng_zhi_1 = heng_zhi_2 * bian_liang_cz_2 - zong_zhi_3 * bian_liang_sz_2
  const zong_zhi_1 = heng_zhi_2 * bian_liang_sz_2 + zong_zhi_3 * bian_liang_cz_2
  const zong_zhi_2 = zong_zhi_1 * bian_liang_cx_2 - shen_du * bian_liang_sx_2
  const shen_du_2 = zong_zhi_1 * bian_liang_sx_2 + shen_du * bian_liang_cx_2
  return [heng_zhi_1, zong_zhi_2, shen_du_2]
}

/**
 * 生成永不消散的深空摄影写实级星系数据（GPU 静态 VBO）：
 * - 前缀切片保结构：前 6000 / 18000 / 48000 颗均保持完全一致的天球、银河旋臂与星团比例；
 * - 3 旋臂对数螺线斜向银河盘 + 12 个疏散星团 + 360° 全天远景微星海；
 * - 独立产出 16 颗超亮衍射主星、120 块 3D 体积星云/暗尘云团、36 颗前景虚焦散景尘埃。
 */
export const createCosmicGalaxyData = (zhong_zi: number, zui_da_xing_shu = GPU_STAR_COUNTS.high): CosmicGalaxyData => {
  const sui_ji = sheng_cheng_wei_sui_ji_shu(zhong_zi ^ 0x5f3759df)
  const an_quan_shu_liang = xian_zhi_fan_wei(Math.floor(zui_da_xing_shu), 0, GPU_STAR_COUNTS.high)
  const xing_chen_huan_cun = new Float32Array(an_quan_shu_liang * STAR_VERTEX_STRIDE)

  // 360° 环绕立体银道面倾角：与 NEBULA_FRAG 精确对齐，零角度漂移。
  const yin_he_qing_jiao_z = -0.46
  const yin_he_qing_jiao_x = 0.24
  const xuan_bi_shu = 3

  // 沿完整 360° 全天球不同方位角与纵深锚定 12 个三维疏散星协（前/左/后/右及银道上下方均有分布）。
  const xing_tuan_zhong_xin: Array<{ x: number; y: number; z: number; ban_jing: number; wen_du_pian_yi: number }> = []
  for (let tuan_suo_yin = 0; tuan_suo_yin < 12; tuan_suo_yin += 1) {
    const jing_du = (tuan_suo_yin / 12) * Math.PI * 2 + (sui_ji() - 0.5) * 0.32
    const wei_du = (sui_ji() - 0.5) * 0.85
    const ban_jing_shen_du = 2.0 + sui_ji() * 2.2
    const cos_w = Math.cos(wei_du)
    const [bian_liang_tx, bian_liang_ty, bian_liang_tz] = xuan_zhuan_yin_he_mian(
      Math.cos(jing_du) * cos_w * ban_jing_shen_du,
      Math.sin(wei_du) * ban_jing_shen_du,
      Math.sin(jing_du) * cos_w * ban_jing_shen_du,
      yin_he_qing_jiao_z,
      yin_he_qing_jiao_x,
    )
    xing_tuan_zhong_xin.push({
      x: bian_liang_tx,
      y: bian_liang_ty,
      z: bian_liang_tz,
      ban_jing: 0.34 + sui_ji() * 0.32,
      wen_du_pian_yi: tuan_suo_yin % 3 === 0 ? 0.14 : tuan_suo_yin % 3 === 1 ? 0.48 : 0.72,
    })
  }

  for (let suo_yin = 0; suo_yin < an_quan_shu_liang; suo_yin += 1) {
    const lei_bie_roll = sui_ji()
    let bian_liang_sx = 0
    let bian_liang_sy = 0
    let bian_liang_sz = 0
    let wen_du = 0.42
    let qun_zu = 0 // 0=全天立体星海, 1=360°环绕立体银河大圆, 2=全天3D疏散星团
    let gui_dao_can_shu = 0

    if (lei_bie_roll < 0.46) {
      // L1 全天 360° 多层立体球体星海（覆盖 4π 球面立体角与多层纵深，转向任意角度绝无空白与平面感）
      qun_zu = 0
      const yong_hu_2 = sui_ji() * 2 - 1
      const bian_liang_phi_2 = sui_ji() * Math.PI * 2
      const sin_theta = Math.sqrt(Math.max(0, 1 - yong_hu_2 * yong_hu_2))
      // 立方根倾向混合多层径向深度，近中远星体产生真实 3D 视差
      const qiu_ban_jing = 1.45 + Math.pow(sui_ji(), 0.62) * 4.35
      bian_liang_sx = sin_theta * Math.cos(bian_liang_phi_2) * qiu_ban_jing
      bian_liang_sy = yong_hu_2 * qiu_ban_jing
      bian_liang_sz = sin_theta * Math.sin(bian_liang_phi_2) * qiu_ban_jing
      wen_du = Math.pow(sui_ji(), 0.9)
      gui_dao_can_shu = 0.16 + sui_ji() * 0.28
    } else if (lei_bie_roll < 0.93) {
      // L3 360° 完整环绕天球的立体银河大圆带（多层纵深旋臂波 + 立体银晕厚度，拒绝单面扁平薄饼）
      qun_zu = 1
      const bi_hao = suo_yin % xuan_bi_shu
      const jing_du = sui_ji() * Math.PI * 2
      const bo_dong = Math.sin(jing_du * xuan_bi_shu + bi_hao * 2.094) * 0.11
      const shi_yin_ji = sui_ji() < 0.72
      const wei_du_kuan = shi_yin_ji ? 0.17 : 0.44
      const wei_du = xian_zhi_fan_wei(sheng_cheng_gao_si(sui_ji) * wei_du_kuan + bo_dong, -1.35, 1.35)
      // 立体径向纵深：近臂 1.75 ~ 远臂 5.05，旋转时呈现极具沉浸感的 3D 银河纵深错动
      const ceng_shen_du = 1.75 + Math.pow(sui_ji(), 0.78) * 3.3 + Math.cos(jing_du * 2 + bi_hao) * 0.24
      const cos_w = Math.cos(wei_du)
      const ben_di_x = Math.cos(jing_du) * cos_w * ceng_shen_du
      const ben_di_y = Math.sin(wei_du) * ceng_shen_du
      const ben_di_z = Math.sin(jing_du) * cos_w * ceng_shen_du
      ;[bian_liang_sx, bian_liang_sy, bian_liang_sz] = xuan_zhuan_yin_he_mian(ben_di_x, ben_di_y, ben_di_z, yin_he_qing_jiao_z, yin_he_qing_jiao_x)
      // 正面银核方向（+Z 附近）偏暖金，两侧与反银心富集清冽蓝白/冰白星辰
      const he_xin_quan_zhong = Math.max(0, Math.sin(jing_du)) * Math.exp(-wei_du * wei_du * 4.5)
      wen_du = xian_zhi_fan_wei(sui_ji() * 0.74 + he_xin_quan_zhong * 0.3, 0.02, 0.98)
      gui_dao_can_shu = 0.42 + (1 - Math.abs(wei_du) / 1.4) * 0.58
    } else {
      // L3+ 全天 3D 疏散星协（7% 占比，360° 处处有立体星团景观）
      qun_zu = 2
      const bian_liang_tuan = xing_tuan_zhong_xin[Math.floor(sui_ji() * xing_tuan_zhong_xin.length)]
      bian_liang_sx = bian_liang_tuan.x + sheng_cheng_gao_si(sui_ji) * bian_liang_tuan.ban_jing
      bian_liang_sy = bian_liang_tuan.y + sheng_cheng_gao_si(sui_ji) * bian_liang_tuan.ban_jing * 0.85
      bian_liang_sz = bian_liang_tuan.z + sheng_cheng_gao_si(sui_ji) * bian_liang_tuan.ban_jing
      wen_du = xian_zhi_fan_wei(bian_liang_tuan.wen_du_pian_yi + (sui_ji() - 0.45) * 0.45, 0.01, 0.95)
      gui_dao_can_shu = 0.68 + sui_ji() * 0.32
    }

    // 截断幂律星等分布：大量针尖微星汇成银河星沙，少数宝石级中亮星点亮层次。
    const mi_lv_u = sui_ji()
    const xing_deng_qiang_du =
      qun_zu === 0
        ? 0.2 + Math.pow(mi_lv_u, 3.85) * 1.12
        : qun_zu === 2
          ? 0.26 + Math.pow(mi_lv_u, 3.2) * 1.28
          : 0.2 + Math.pow(mi_lv_u, 3.55) * 1.22
    const [r_se, g_se, b_se] = hei_ti_se_wen_rgb(wen_du)
    const shan_shuo_xiang_wei = sui_ji() * Math.PI * 2

    const ji_zhi = suo_yin * STAR_VERTEX_STRIDE
    xing_chen_huan_cun[ji_zhi] = bian_liang_sx
    xing_chen_huan_cun[ji_zhi + 1] = bian_liang_sy
    xing_chen_huan_cun[ji_zhi + 2] = bian_liang_sz
    xing_chen_huan_cun[ji_zhi + 3] = r_se
    xing_chen_huan_cun[ji_zhi + 4] = g_se
    xing_chen_huan_cun[ji_zhi + 5] = b_se
    xing_chen_huan_cun[ji_zhi + 6] = xing_deng_qiang_du
    xing_chen_huan_cun[ji_zhi + 7] = shan_shuo_xiang_wei
    xing_chen_huan_cun[ji_zhi + 8] = gui_dao_can_shu
    xing_chen_huan_cun[ji_zhi + 9] = qun_zu
  }

  // L4 16 颗全天球 Fibonacci 黄金螺旋分布光学衍射主星（360° 任意朝向皆有璀璨星芒）
  const zhu_xing_huan_cun = new Float32Array(HERO_STAR_COUNT * HERO_STAR_STRIDE)
  const huang_jin_jiao = Math.PI * (3 - Math.sqrt(5))
  for (let suo_yin = 0; suo_yin < HERO_STAR_COUNT; suo_yin += 1) {
    const y_gui = 1 - ((suo_yin + 0.5) / HERO_STAR_COUNT) * 2
    const ban_jing_xz = Math.sqrt(Math.max(0, 1 - y_gui * y_gui))
    const fang_wei = suo_yin * huang_jin_jiao + (sui_ji() - 0.5) * 0.28
    const ju_li = 2.35 + sui_ji() * 1.75
    const bian_liang_hx = Math.cos(fang_wei) * ban_jing_xz * ju_li
    const bian_liang_hy = y_gui * ju_li
    const bian_liang_hz = Math.sin(fang_wei) * ban_jing_xz * ju_li
    const wen_du = suo_yin % 4 === 0 ? 0.08 + sui_ji() * 0.14 : suo_yin % 4 === 1 ? 0.28 + sui_ji() * 0.18 : 0.62 + sui_ji() * 0.24
    const [r_se, g_se, b_se] = hei_ti_se_wen_rgb(wen_du)
    const ji_zhi = suo_yin * HERO_STAR_STRIDE
    zhu_xing_huan_cun[ji_zhi] = bian_liang_hx
    zhu_xing_huan_cun[ji_zhi + 1] = bian_liang_hy
    zhu_xing_huan_cun[ji_zhi + 2] = bian_liang_hz
    zhu_xing_huan_cun[ji_zhi + 3] = r_se
    zhu_xing_huan_cun[ji_zhi + 4] = g_se
    zhu_xing_huan_cun[ji_zhi + 5] = b_se
    zhu_xing_huan_cun[ji_zhi + 6] = 0.72 + Math.pow(sui_ji(), 1.4) * 0.68
    zhu_xing_huan_cun[ji_zhi + 7] = sui_ji() * Math.PI * 2
  }

  // L2+ 120 块 360° 环绕 3D 体积星云与暗尘云团（沿完整全天银道与侧翼纵深分布，真立体三维视差）
  const xing_yun_huan_cun = new Float32Array(NEBULA_CLOUD_COUNT * NEBULA_CLOUD_STRIDE)
  for (let suo_yin = 0; suo_yin < NEBULA_CLOUD_COUNT; suo_yin += 1) {
    const jing_du = (suo_yin / NEBULA_CLOUD_COUNT) * Math.PI * 2 + (sui_ji() - 0.5) * 0.18
    const shi_an_chen = suo_yin % 10 < 3
    const wei_du = sheng_cheng_gao_si(sui_ji) * (shi_an_chen ? 0.11 : 0.26)
    const ju_li = 2.15 + sui_ji() * 2.45
    const cos_w = Math.cos(wei_du)
    const [bian_liang_cx, bian_liang_cy, bian_liang_cz] = xuan_zhuan_yin_he_mian(
      Math.cos(jing_du) * cos_w * ju_li,
      Math.sin(wei_du) * ju_li,
      Math.sin(jing_du) * cos_w * ju_li,
      yin_he_qing_jiao_z,
      yin_he_qing_jiao_x,
    )
    const yin_he_zheng_mian = Math.max(0, Math.sin(jing_du))
    let bian_liang_cr = 0.18
    let bian_liang_cg = 0.34
    let hui_diao = 0.56
    if (shi_an_chen) {
      bian_liang_cr = 0.015
      bian_liang_cg = 0.02
      hui_diao = 0.04
    } else if (yin_he_zheng_mian > 0.55) {
      bian_liang_cr = 0.44 + sui_ji() * 0.14
      bian_liang_cg = 0.38 + sui_ji() * 0.12
      hui_diao = 0.34 + sui_ji() * 0.12
    } else if (suo_yin % 5 === 0) {
      bian_liang_cr = 0.36 + sui_ji() * 0.14
      bian_liang_cg = 0.22 + sui_ji() * 0.1
      hui_diao = 0.52 + sui_ji() * 0.16
    } else {
      bian_liang_cr = 0.16 + sui_ji() * 0.1
      bian_liang_cg = 0.31 + sui_ji() * 0.14
      hui_diao = 0.56 + sui_ji() * 0.18
    }
    const ji_zhi = suo_yin * NEBULA_CLOUD_STRIDE
    xing_yun_huan_cun[ji_zhi] = bian_liang_cx
    xing_yun_huan_cun[ji_zhi + 1] = bian_liang_cy
    xing_yun_huan_cun[ji_zhi + 2] = bian_liang_cz
    xing_yun_huan_cun[ji_zhi + 3] = bian_liang_cr
    xing_yun_huan_cun[ji_zhi + 4] = bian_liang_cg
    xing_yun_huan_cun[ji_zhi + 5] = hui_diao
    xing_yun_huan_cun[ji_zhi + 6] = shi_an_chen ? 0.52 + sui_ji() * 0.42 : 0.58 + sui_ji() * 0.56
    xing_yun_huan_cun[ji_zhi + 7] = shi_an_chen ? 0.25 + sui_ji() * 0.2 : 0.055 + sui_ji() * 0.075
    xing_yun_huan_cun[ji_zhi + 8] = sui_ji()
    xing_yun_huan_cun[ji_zhi + 9] = shi_an_chen ? 1 : 0
  }

  // L5 36 颗全空间 360° 近景立体散景微尘（包围在相机周围球壳中，旋转时从四周掠过）
  const san_jing_huan_cun = new Float32Array(BOKEH_DUST_COUNT * BOKEH_DUST_STRIDE)
  for (let suo_yin = 0; suo_yin < BOKEH_DUST_COUNT; suo_yin += 1) {
    const yong_hu = sui_ji() * 2 - 1
    const bian_liang_phi = sui_ji() * Math.PI * 2
    const sin_t = Math.sqrt(Math.max(0, 1 - yong_hu * yong_hu))
    const bian_liang_rad = 0.95 + sui_ji() * 1.45
    const bian_liang_bx = sin_t * Math.cos(bian_liang_phi) * bian_liang_rad
    const bian_liang_by = yong_hu * bian_liang_rad
    const bian_liang_bz = sin_t * Math.sin(bian_liang_phi) * bian_liang_rad
    const [r_se, g_se, b_se] = hei_ti_se_wen_rgb(0.15 + sui_ji() * 0.65)
    const ji_zhi = suo_yin * BOKEH_DUST_STRIDE
    san_jing_huan_cun[ji_zhi] = bian_liang_bx
    san_jing_huan_cun[ji_zhi + 1] = bian_liang_by
    san_jing_huan_cun[ji_zhi + 2] = bian_liang_bz
    san_jing_huan_cun[ji_zhi + 3] = r_se
    san_jing_huan_cun[ji_zhi + 4] = g_se
    san_jing_huan_cun[ji_zhi + 5] = b_se
    san_jing_huan_cun[ji_zhi + 6] = 0.55 + sui_ji() * 0.95
    san_jing_huan_cun[ji_zhi + 7] = sui_ji() * Math.PI * 2
  }

  return {
    seed: zhong_zi >>> 0,
    maxStars: an_quan_shu_liang,
    stars: xing_chen_huan_cun,
    heroStars: zhu_xing_huan_cun,
    heroCount: HERO_STAR_COUNT,
    clouds: xing_yun_huan_cun,
    cloudCount: NEBULA_CLOUD_COUNT,
    bokeh: san_jing_huan_cun,
    bokehCount: BOKEH_DUST_COUNT,
  }
}

/** 将封面提取主色归一化到深空摄影高级色域（防纯黑、纯白或过曝荧光脏色）。 */
export const normalizeCosmicAccentRgb = (yan_se_wen_ben: string): [number, number, number] => {
  const qu_jing = (yan_se_wen_ben || '').replace('#', '').trim()
  const wan_zheng = qu_jing.length === 3 ? qu_jing.split('').map((zi) => zi + zi).join('') : qu_jing
  const jie_xi = Number.parseInt(wan_zheng, 16)
  if (!Number.isFinite(jie_xi)) return [0.36, 0.58, 0.78]
  const jie_guo_2 = ((jie_xi >> 16) & 255) / 255
  const zu = ((jie_xi >> 8) & 255) / 255
  const yi_3 = (jie_xi & 255) / 255

  const zui_da = Math.max(jie_guo_2, zu, yi_3)
  const zui_xiao = Math.min(jie_guo_2, zu, yi_3)
  let gao_du = 0
  let wen_ben_2 = 0
  const chang_du = (zui_da + zui_xiao) * 0.5
  const shu_ju = zui_da - zui_xiao
  if (shu_ju > 1e-4) {
    wen_ben_2 = chang_du > 0.5 ? shu_ju / (2 - zui_da - zui_xiao) : shu_ju / (zui_da + zui_xiao)
    if (zui_da === jie_guo_2) gao_du = (zu - yi_3) / shu_ju + (zu < yi_3 ? 6 : 0)
    else if (zui_da === zu) gao_du = (yi_3 - jie_guo_2) / shu_ju + 2
    else gao_du = (jie_guo_2 - zu) / shu_ju + 4
    gao_du /= 6
  } else {
    // 无彩色封面默认赋予极克制的深空冷青蓝。
    return [0.35, 0.54, 0.76]
  }

  const gui_yi_s = xian_zhi_fan_wei(wen_ben_2, 0.28, 0.68)
  const gui_yi_l = xian_zhi_fan_wei(chang_du, 0.36, 0.64)
  const cha_xun = gui_yi_l < 0.5 ? gui_yi_l * (1 + gui_yi_s) : gui_yi_l + gui_yi_s - gui_yi_l * gui_yi_s
  const can_shu_2 = 2 * gui_yi_l - cha_xun
  const bian_liang_hue2rgb = (t_in: number) => {
    let fan_yi = t_in
    if (fan_yi < 0) fan_yi += 1
    if (fan_yi > 1) fan_yi -= 1
    if (fan_yi < 1 / 6) return can_shu_2 + (cha_xun - can_shu_2) * 6 * fan_yi
    if (fan_yi < 0.5) return cha_xun
    if (fan_yi < 2 / 3) return can_shu_2 + (cha_xun - can_shu_2) * (2 / 3 - fan_yi) * 6
    return can_shu_2
  }
  return [bian_liang_hue2rgb(gao_du + 1 / 3), bian_liang_hue2rgb(gao_du), bian_liang_hue2rgb(gao_du - 1 / 3)]
}

const zhi_shu_ping_hua = (dang_qian: number, mu_biao: number, jian_ge_miao: number, shi_jian_chang_shu: number) => {
  const xi_shu = 1 - Math.exp(-Math.max(0, jian_ge_miao) / Math.max(0.005, shi_jian_chang_shu))
  return dang_qian + (mu_biao - dang_qian) * xi_shu
}

/** 帧率无关的宇宙音乐运动、引力波涟漪与物理流星控制器。 */
export class CosmicMotionController {
  private xiang_wei = 0
  private xing_yun_hu_xi = 0
  private xing_tuan_hui_guang = 0
  private wei_chen_ji_fa = 0
  private gu_dian_mai_chong = 0
  private xiang_ji_yaw = 0
  private xiang_ji_pitch = 0
  private xiang_ji_scale = 1
  private mu_biao_se_rgb: [number, number, number] = [0.36, 0.58, 0.78]
  private dang_qian_se_rgb: [number, number, number] = [0.36, 0.58, 0.78]
  private shang_ci_bo_wen_shi_ke = -10
  private shang_ci_liu_xing_shi_ke = 0
  private xia_ci_liu_xing_jian_ge = 16
  private sui_ji = sheng_cheng_wei_sui_ji_shu(0x20261227)

  readonly bo_wen_chi: GravityWaveSlot[] = Array.from({ length: MAX_GRAVITY_WAVES }, () => ({
    active: false,
    originX: 0,
    originY: 0,
    age: 0,
    amplitude: 0,
    speed: 0.75,
    width: 0.22,
  }))
  readonly liu_xing_chi: MeteorSlot[] = Array.from({ length: MAX_METEORS }, () => ({
    active: false,
    startX: 0,
    startY: 0,
    vx: 0,
    vy: 0,
    age: 0,
    duration: 0.85,
    length: 0.2,
    width: 2.2,
    tempMix: 0.2,
  }))

  private readonly bo_wen_uniforms = new Float32Array(MAX_GRAVITY_WAVES * 4)
  private readonly liu_xing_shili = new Float32Array(MAX_METEORS * METEOR_INSTANCE_STRIDE)

  /** 48 帧 × 32 频段环形历史音频缓冲，供 GPU 音域地形使用。 */
  readonly di_xing_li_shi = new Uint8Array(SPECTRUM_BAND_COUNT * TERRAIN_HISTORY_ROWS)
  di_xing_xie_ru_hang = 0
  private di_xing_cai_yang_lei_ji = 0

  setSeed(zhong_zi: number) {
    this.sui_ji = sheng_cheng_wei_sui_ji_shu((zhong_zi ^ 0x9e3779b9) >>> 0)
    this.xiang_wei = 0
    this.shang_ci_bo_wen_shi_ke = -10
    this.shang_ci_liu_xing_shi_ke = 0
    this.xia_ci_liu_xing_jian_ge = 12 + this.sui_ji() * 14
    for (const bo_wen of this.bo_wen_chi) bo_wen.active = false
    for (const liu_xing of this.liu_xing_chi) liu_xing.active = false
    this.di_xing_li_shi.fill(0)
    this.di_xing_xie_ru_hang = 0
    this.di_xing_cai_yang_lei_ji = 0
  }

  setTargetAccent(yan_se_wen_ben: string, li_ji_sheng_xiao = false) {
    const gui_yi = normalizeCosmicAccentRgb(yan_se_wen_ben)
    this.mu_biao_se_rgb = gui_yi
    if (li_ji_sheng_xiao) {
      this.dang_qian_se_rgb = [gui_yi[0], gui_yi[1], gui_yi[2]]
    }
  }

  private chu_fa_yin_li_bo(qiang_du: number) {
    const kong_cao = this.bo_wen_chi.find((cao) => !cao.active) ?? this.bo_wen_chi[0]
    kong_cao.active = true
    kong_cao.originX = (this.sui_ji() - 0.5) * 0.55
    kong_cao.originY = (this.sui_ji() - 0.5) * 0.35
    kong_cao.age = 0
    kong_cao.amplitude = xian_zhi_fan_wei(qiang_du, 0.25, 1)
    kong_cao.speed = 0.68 + this.sui_ji() * 0.28
    kong_cao.width = 0.16 + this.sui_ji() * 0.08
  }

  private chu_fa_liu_xing(shi_tu_mo_shi: 'disc' | 'lyrics') {
    const kong_cao = this.liu_xing_chi.find((cao) => !cao.active)
    if (!kong_cao) return
    // 流星优先从画面上缘或侧上方优雅斜掠，尽量避开正中歌词阅读核心区。
    const zuo_xiang_you = this.sui_ji() > 0.35
    const qi_x =
      shi_tu_mo_shi === 'disc'
        ? (zuo_xiang_you ? -0.92 + this.sui_ji() * 0.8 : 0.45 + this.sui_ji() * 0.55)
        : (zuo_xiang_you ? -0.95 + this.sui_ji() * 1.15 : -0.2 + this.sui_ji() * 1.15)
    const qi_y = 0.42 + this.sui_ji() * 0.52
    const jiao_du = zuo_xiang_you
      ? -0.38 - this.sui_ji() * 0.34
      : Math.PI + 0.38 + this.sui_ji() * 0.34
    const su_lv = 1.05 + this.sui_ji() * 0.65
    kong_cao.active = true
    kong_cao.startX = qi_x
    kong_cao.startY = qi_y
    kong_cao.vx = Math.cos(jiao_du) * su_lv
    kong_cao.vy = Math.sin(jiao_du) * su_lv
    kong_cao.age = 0
    kong_cao.duration = 0.58 + this.sui_ji() * 0.52
    kong_cao.length = 0.16 + this.sui_ji() * 0.18
    kong_cao.width = 1.6 + this.sui_ji() * 1.1
    kong_cao.tempMix = this.sui_ji() * 0.55
  }

  step(
    jian_ge_miao: number,
    yin_pin_zhen: AudioMotionFrame,
    shi_jue_pei_zhi: ReactiveVisualsConfig,
    can_shu: {
      playing: boolean
      backgroundMotion: boolean
      visualEffectsEnabled: boolean
      starPulseEnabled: boolean
      viewMode: 'disc' | 'lyrics'
    },
  ): CosmicMotionSnapshot {
    const bian_liang_dt = xian_zhi_fan_wei(Number.isFinite(jian_ge_miao) ? jian_ge_miao : 0, 0, 0.05)
    const yun_xu_dong_hua = can_shu.visualEffectsEnabled
    const yin_pin_xiang_ying = yun_xu_dong_hua && can_shu.playing && can_shu.starPulseEnabled && yin_pin_zhen.active
    const qiang_du = xian_zhi_fan_wei(shi_jue_pei_zhi.intensity, 0, 2)

    if (can_shu.playing && can_shu.backgroundMotion && yun_xu_dong_hua) {
      this.xiang_wei += bian_liang_dt * xian_zhi_fan_wei(shi_jue_pei_zhi.speed, 0, 3)
    }

    // 封面主色 1.8 秒柔滑过渡
    for (let xiang_2 = 0; xiang_2 < 3; xiang_2 += 1) {
      this.dang_qian_se_rgb[xiang_2] = zhi_shu_ping_hua(this.dang_qian_se_rgb[xiang_2], this.mu_biao_se_rgb[xiang_2], bian_liang_dt, 0.72)
    }

    const mu_biao_di = yin_pin_xiang_ying ? xian_zhi_fan_wei(yin_pin_zhen.bass * shi_jue_pei_zhi.bassWeight * qiang_du, 0, 1.4) : 0
    const mu_biao_zhong = yin_pin_xiang_ying ? xian_zhi_fan_wei(yin_pin_zhen.mid * shi_jue_pei_zhi.midWeight * qiang_du, 0, 1.4) : 0
    const mu_biao_gao = yin_pin_xiang_ying ? xian_zhi_fan_wei(yin_pin_zhen.treble * shi_jue_pei_zhi.trebleWeight * qiang_du, 0, 1.4) : 0
    const mu_biao_kick = yin_pin_xiang_ying ? xian_zhi_fan_wei(yin_pin_zhen.beatImpulse * shi_jue_pei_zhi.bassWeight * qiang_du, 0, 1.5) : 0

    this.xing_yun_hu_xi = zhi_shu_ping_hua(this.xing_yun_hu_xi, mu_biao_di, bian_liang_dt, mu_biao_di > this.xing_yun_hu_xi ? 0.48 : 1.45)
    this.xing_tuan_hui_guang = zhi_shu_ping_hua(this.xing_tuan_hui_guang, mu_biao_zhong, bian_liang_dt, mu_biao_zhong > this.xing_tuan_hui_guang ? 0.08 : 0.45)
    this.wei_chen_ji_fa = zhi_shu_ping_hua(this.wei_chen_ji_fa, mu_biao_gao, bian_liang_dt, mu_biao_gao > this.wei_chen_ji_fa ? 0.035 : 0.26)
    this.gu_dian_mai_chong = zhi_shu_ping_hua(this.gu_dian_mai_chong, mu_biao_kick, bian_liang_dt, mu_biao_kick > this.gu_dian_mai_chong ? 0.018 : 0.22)

    const mu_biao_xiang_ji = computeStageCamera(yin_pin_zhen, shi_jue_pei_zhi, yin_pin_xiang_ying)
    this.xiang_ji_yaw = zhi_shu_ping_hua(this.xiang_ji_yaw, mu_biao_xiang_ji.yaw, bian_liang_dt, 0.52)
    this.xiang_ji_pitch = zhi_shu_ping_hua(this.xiang_ji_pitch, mu_biao_xiang_ji.pitch, bian_liang_dt, 0.52)
    this.xiang_ji_scale = zhi_shu_ping_hua(this.xiang_ji_scale, mu_biao_xiang_ji.scale, bian_liang_dt, 0.36)

    // 强 Kick 触发径向引力波（冷却 >= 0.42s，克制高级）
    if (yin_pin_xiang_ying && mu_biao_kick > 0.34 && this.xiang_wei - this.shang_ci_bo_wen_shi_ke > 0.42) {
      this.shang_ci_bo_wen_shi_ke = this.xiang_wei
      this.chu_fa_yin_li_bo(mu_biao_kick * 0.82)
    }

    for (let suo_yin_4 = 0; suo_yin_4 < MAX_GRAVITY_WAVES; suo_yin_4 += 1) {
      const cao = this.bo_wen_chi[suo_yin_4]
      if (cao.active) {
        cao.age += bian_liang_dt
        const shuai_jian = Math.exp(-cao.age * 1.55)
        if (cao.age > 2.6 || shuai_jian < 0.01) {
          cao.active = false
        }
      }
      const ji_zhi = suo_yin_4 * 4
      if (cao.active) {
        this.bo_wen_uniforms[ji_zhi] = cao.originX
        this.bo_wen_uniforms[ji_zhi + 1] = cao.originY
        this.bo_wen_uniforms[ji_zhi + 2] = cao.age * cao.speed
        this.bo_wen_uniforms[ji_zhi + 3] = cao.amplitude * Math.exp(-cao.age * 1.55)
      } else {
        this.bo_wen_uniforms[ji_zhi] = 0
        this.bo_wen_uniforms[ji_zhi + 1] = 0
        this.bo_wen_uniforms[ji_zhi + 2] = 0
        this.bo_wen_uniforms[ji_zhi + 3] = 0
      }
    }

    // 物理流星调度（默认开启，可由 meteorsEnabled 关闭）
    const yun_xu_liu_xing =
      yun_xu_dong_hua &&
      can_shu.playing &&
      can_shu.backgroundMotion &&
      shi_jue_pei_zhi.starRiver &&
      shi_jue_pei_zhi.meteorsEnabled !== false
    if (yun_xu_liu_xing) {
      const ju_shang_ci = this.xiang_wei - this.shang_ci_liu_xing_shi_ke
      const gao_chao_ji_lv = mu_biao_kick > 0.48 && ju_shang_ci > 4.8 && this.sui_ji() < bian_liang_dt * 0.42
      if (ju_shang_ci >= this.xia_ci_liu_xing_jian_ge || gao_chao_ji_lv) {
        this.shang_ci_liu_xing_shi_ke = this.xiang_wei
        this.xia_ci_liu_xing_jian_ge = 18 + this.sui_ji() * 22
        this.chu_fa_liu_xing(can_shu.viewMode)
      }
    }

    let huo_yue_liu_xing_shu = 0
    for (let suo_yin_3 = 0; suo_yin_3 < MAX_METEORS; suo_yin_3 += 1) {
      const liu_xing = this.liu_xing_chi[suo_yin_3]
      if (!liu_xing.active) continue
      liu_xing.age += bian_liang_dt
      const jin_du = liu_xing.age / liu_xing.duration
      if (jin_du >= 1) {
        liu_xing.active = false
        continue
      }
      const heng_zhi = liu_xing.startX + liu_xing.vx * liu_xing.age
      const zong_zhi = liu_xing.startY + liu_xing.vy * liu_xing.age
      const su_du_mo = Math.hypot(liu_xing.vx, liu_xing.vy) || 1
      const bao_luo = Math.sin(jin_du * Math.PI) * (1 - jin_du * 0.25)
      const ji_zhi = huo_yue_liu_xing_shu * METEOR_INSTANCE_STRIDE
      this.liu_xing_shili[ji_zhi] = heng_zhi
      this.liu_xing_shili[ji_zhi + 1] = zong_zhi
      this.liu_xing_shili[ji_zhi + 2] = liu_xing.vx / su_du_mo
      this.liu_xing_shili[ji_zhi + 3] = liu_xing.vy / su_du_mo
      this.liu_xing_shili[ji_zhi + 4] = liu_xing.length * (0.45 + 0.75 * bao_luo)
      this.liu_xing_shili[ji_zhi + 5] = liu_xing.width
      this.liu_xing_shili[ji_zhi + 6] = bao_luo
      this.liu_xing_shili[ji_zhi + 7] = liu_xing.tempMix
      huo_yue_liu_xing_shu += 1
    }

    // 48 帧环形音域地形历史采样（约 30Hz 推进一行，形成柔顺山脉推进感）
    if (shi_jue_pei_zhi.terrainEnabled && yun_xu_dong_hua) {
      this.di_xing_cai_yang_lei_ji += bian_liang_dt
      if (this.di_xing_cai_yang_lei_ji >= 1 / 30) {
        this.di_xing_cai_yang_lei_ji %= 1 / 30
        this.di_xing_xie_ru_hang = (this.di_xing_xie_ru_hang + 1) % TERRAIN_HISTORY_ROWS
        const hang_pian_yi = this.di_xing_xie_ru_hang * SPECTRUM_BAND_COUNT
        for (let yi_2 = 0; yi_2 < SPECTRUM_BAND_COUNT; yi_2 += 1) {
          const quan_zhong =
            yi_2 < 11 ? shi_jue_pei_zhi.bassWeight : yi_2 < 25 ? shi_jue_pei_zhi.midWeight : shi_jue_pei_zhi.trebleWeight
          const pin_duan_zhi = can_shu.playing && yin_pin_zhen.active ? (yin_pin_zhen.spectrum[yi_2] || 0) * quan_zhong : 0
          this.di_xing_li_shi[hang_pian_yi + yi_2] = Math.round(xian_zhi_fan_wei(pin_duan_zhi / 1.5, 0, 1) * 255)
        }
      }
    }

    // 极小残留自动归零，确保静止休眠可触发
    if (!yin_pin_xiang_ying) {
      if (this.xing_yun_hu_xi < 0.002) this.xing_yun_hu_xi = 0
      if (this.xing_tuan_hui_guang < 0.002) this.xing_tuan_hui_guang = 0
      if (this.wei_chen_ji_fa < 0.002) this.wei_chen_ji_fa = 0
      if (this.gu_dian_mai_chong < 0.002) this.gu_dian_mai_chong = 0
      if (Math.abs(this.xiang_ji_yaw) < 0.01) this.xiang_ji_yaw = 0
      if (Math.abs(this.xiang_ji_pitch) < 0.01) this.xiang_ji_pitch = 0
      if (Math.abs(this.xiang_ji_scale - 1) < 0.0005) this.xiang_ji_scale = 1
    }

    return {
      phase: this.xiang_wei,
      nebulaBreath: this.xing_yun_hu_xi,
      clusterGlow: this.xing_tuan_hui_guang,
      sparkleExcite: this.wei_chen_ji_fa,
      kickPulse: this.gu_dian_mai_chong,
      cameraYaw: this.xiang_ji_yaw,
      cameraPitch: this.xiang_ji_pitch,
      cameraScale: this.xiang_ji_scale,
      accentRgb: this.dang_qian_se_rgb,
      waveUniforms: this.bo_wen_uniforms,
      meteorInstances: this.liu_xing_shili,
      activeMeteorCount: huo_yue_liu_xing_shu,
    }
  }

  isSettled(): boolean {
    if (this.xing_yun_hu_xi > 0 || this.xing_tuan_hui_guang > 0 || this.wei_chen_ji_fa > 0 || this.gu_dian_mai_chong > 0) {
      return false
    }
    if (this.xiang_ji_yaw !== 0 || this.xiang_ji_pitch !== 0 || this.xiang_ji_scale !== 1) return false
    for (let xiang = 0; xiang < 3; xiang += 1) {
      if (Math.abs(this.dang_qian_se_rgb[xiang] - this.mu_biao_se_rgb[xiang]) > 0.004) return false
    }
    for (const bo_wen of this.bo_wen_chi) if (bo_wen.active) return false
    for (const liu_xing of this.liu_xing_chi) if (liu_xing.active) return false
    return true
  }
}

/** 自适应帧时守护：连续 2s 掉帧平滑降级，连续 10s 稳态充裕再回升，带 6s 冷却防震荡。 */
export class AdaptiveQualityGuard {
  private deng_ji = 0 // 0=满配, 1=降星云频率, 2=减Bloom层级, 3=降像素比例, 4=减前景与远星前缀
  private readonly yang_ben = new Float32Array(60)
  private xie_ru_suo_yin = 0
  private you_xiao_shu = 0
  private chao_biao_qi_shi = 0
  private chong_yu_qi_shi = 0
  private shang_ci_qie_huan = -Infinity

  get level(): number {
    return this.deng_ji
  }

  get dprScale(): number {
    if (this.deng_ji >= 4) return 0.72
    if (this.deng_ji >= 3) return 0.84
    return 1
  }

  get starFraction(): number {
    if (this.deng_ji >= 4) return 0.65
    return 1
  }

  get bloomPasses(): number {
    if (this.deng_ji >= 3) return 1
    if (this.deng_ji >= 2) return 2
    return 3
  }

  get nebulaHzScale(): number {
    if (this.deng_ji >= 2) return 0.45
    if (this.deng_ji >= 1) return 0.65
    return 1
  }

  reset() {
    this.deng_ji = 0
    this.xie_ru_suo_yin = 0
    this.you_xiao_shu = 0
    this.chao_biao_qi_shi = 0
    this.chong_yu_qi_shi = 0
    this.shang_ci_qie_huan = -Infinity
  }

  recordFrame(zhen_jian_ge_hao_miao: number, shi_ke_hao_miao: number): { avgMs: number; p95Ms: number; level: number } {
    if (!Number.isFinite(zhen_jian_ge_hao_miao) || zhen_jian_ge_hao_miao <= 0 || zhen_jian_ge_hao_miao > 250) {
      return { avgMs: 16.6, p95Ms: 16.6, level: this.deng_ji }
    }
    this.yang_ben[this.xie_ru_suo_yin] = zhen_jian_ge_hao_miao
    this.xie_ru_suo_yin = (this.xie_ru_suo_yin + 1) % this.yang_ben.length
    if (this.you_xiao_shu < this.yang_ben.length) this.you_xiao_shu += 1

    let he = 0
    let diao_zhen_shu = 0
    const pai_xu = new Array<number>(this.you_xiao_shu)
    for (let suo_yin_2 = 0; suo_yin_2 < this.you_xiao_shu; suo_yin_2 += 1) {
      const shu_zhi_2 = this.yang_ben[suo_yin_2]
      he += shu_zhi_2
      pai_xu[suo_yin_2] = shu_zhi_2
      if (shu_zhi_2 > 22.5) diao_zhen_shu += 1
    }
    pai_xu.sort((jia, yi) => jia - yi)
    const ping_jun_hao_miao = he / Math.max(1, this.you_xiao_shu)
    const can_shu_95_hao_miao = pai_xu[Math.min(pai_xu.length - 1, Math.floor(pai_xu.length * 0.95))] ?? ping_jun_hao_miao

    if (this.you_xiao_shu >= 30) {
      const guo_zai = can_shu_95_hao_miao > 23.5 || diao_zhen_shu / this.you_xiao_shu > 0.08
      const chong_yu = ping_jun_hao_miao < 13.5 && can_shu_95_hao_miao < 17.5
      if (guo_zai) {
        this.chong_yu_qi_shi = 0
        if (!this.chao_biao_qi_shi) this.chao_biao_qi_shi = shi_ke_hao_miao
        if (
          shi_ke_hao_miao - this.chao_biao_qi_shi >= 2000 &&
          shi_ke_hao_miao - this.shang_ci_qie_huan >= 6000 &&
          this.deng_ji < 4
        ) {
          this.deng_ji += 1
          this.shang_ci_qie_huan = shi_ke_hao_miao
          this.chao_biao_qi_shi = shi_ke_hao_miao
        }
      } else if (chong_yu) {
        this.chao_biao_qi_shi = 0
        if (!this.chong_yu_qi_shi) this.chong_yu_qi_shi = shi_ke_hao_miao
        if (
          shi_ke_hao_miao - this.chong_yu_qi_shi >= 10000 &&
          shi_ke_hao_miao - this.shang_ci_qie_huan >= 6000 &&
          this.deng_ji > 0
        ) {
          this.deng_ji -= 1
          this.shang_ci_qie_huan = shi_ke_hao_miao
          this.chong_yu_qi_shi = shi_ke_hao_miao
        }
      } else {
        this.chao_biao_qi_shi = 0
        this.chong_yu_qi_shi = 0
      }
    }

    return { avgMs: ping_jun_hao_miao, p95Ms: can_shu_95_hao_miao, level: this.deng_ji }
  }
}

/* ==================== 以下保留原有 CPU 降级与兼容契约导出 ==================== */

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
  return Array.from({ length: STAR_BUCKETS }, (nei_bu_zhan_wei, suo_yin) => new Float32Array(fen_tong_rong_liang[suo_yin]))
}

/** 轻量 2D 兜底投影：改用有界整体慢旋 + 微幅呼吸，彻底消除星带随时间散架。 */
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
  const an_quan_shi_jian = Number.isFinite(yi_shi_miao_shu) ? yi_shi_miao_shu : 0
  const zong_pian_hang = pian_hang_hu_du + an_quan_shi_jian * 0.012
  const pian_hang_yu_xian = Math.cos(zong_pian_hang)
  const pian_hang_zheng_xian = Math.sin(zong_pian_hang)
  const fu_yang_yu_xian = Math.cos(fu_yang_hu_du)
  const fu_yang_zheng_xian = Math.sin(fu_yang_hu_du)
  const ji_zhun_chi_cun = Math.min(hua_bu_kuan_du, hua_bu_gao_du)
  const jiao_ju = ji_zhun_chi_cun * (3.2 - shi_jue_pei_zhi.depth * 2)
  const yao_bai_liang = Math.sin(an_quan_shi_jian * 0.45) * 0.42
  const niu_zhuan_liang = shi_jue_pei_zhi.twist * (0.25 + Math.sin(an_quan_shi_jian * 0.07) * 0.15)
  const kuo_zhang_xi_shu =
    1 +
    shi_jue_pei_zhi.scatter * 0.55 +
    yin_pin_zhen.beatImpulse * shi_jue_pei_zhi.intensity * shi_jue_pei_zhi.bassWeight * 0.035

  for (let suo_yin = 0; suo_yin < xing_chen_lie_biao.length; suo_yin += 1) {
    const xing_chen = xing_chen_lie_biao[suo_yin]
    const wei_rao_x = Math.sin(an_quan_shi_jian * 0.32 + xing_chen.velocityX * 80) * 0.035
    const wei_rao_y = Math.cos(an_quan_shi_jian * 0.28 + xing_chen.velocityY * 80) * 0.035
    const kong_jian_x =
      (xing_chen.x + wei_rao_x + xing_chen.velocityY * yao_bai_liang + xing_chen.z * niu_zhuan_liang) *
      hua_bu_kuan_du *
      0.38 *
      kuo_zhang_xi_shu
    const kong_jian_y =
      (xing_chen.y +
        wei_rao_y +
        xing_chen.velocityX * yao_bai_liang +
        xing_chen.x * niu_zhuan_liang * 0.3 +
        xing_chen.velocityY * shi_jue_pei_zhi.scatter * 8) *
      hua_bu_gao_du *
      0.68 *
      kuo_zhang_xi_shu
    const kong_jian_z = xing_chen.z * ji_zhun_chi_cun * (0.5 + shi_jue_pei_zhi.depth * 1.5)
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
      gu_dian_fen_liang * 1.4 -
      yin_pin_zhen.bass * shi_jue_pei_zhi.bassWeight * 0.3) *
    yun_jing_qiang_du
  return {
    scale: 1 + (gu_dian_fen_liang * 0.015 + zong_he_neng_liang * 0.005) * yun_jing_qiang_du,
    pitch: fu_yang_jiao,
    yaw:
      (gui_dao_pian_hang * zong_he_neng_liang * 3.4 +
        yin_pin_zhen.mid * shi_jue_pei_zhi.midWeight -
        yin_pin_zhen.treble * shi_jue_pei_zhi.trebleWeight) *
      yun_jing_qiang_du *
      1.2,
  }
}

export const wrapLyricAngle = (jiao_du: number): number => {
  if (!Number.isFinite(jiao_du)) return 0
  return ((((jiao_du + 180) % 360) + 360) % 360) - 180
}

/** 360° 全向自由旋转（与 Android 端 LyricPerspectiveController 对齐，解除角度限制）。 */
export const rotateLyric = (
  dang_qian_xuan_zhuan: LyricRotation,
  shui_ping_wei_yi: number,
  chui_zhi_wei_yi: number,
): LyricRotation => {
  if (!Number.isFinite(shui_ping_wei_yi) || !Number.isFinite(chui_zhi_wei_yi)) return dang_qian_xuan_zhuan
  return {
    yaw: wrapLyricAngle(dang_qian_xuan_zhuan.yaw + shui_ping_wei_yi * 0.28),
    pitch: wrapLyricAngle(dang_qian_xuan_zhuan.pitch - chui_zhi_wei_yi * 0.24),
  }
}

export const lyricReleaseSpin = (
  dang_qian_xuan_zhuan: LyricRotation,
  shui_ping_su_du_px_per_sec: number,
  chui_zhi_su_du_px_per_sec: number,
): LyricSpin => ({
  rotation: { ...dang_qian_xuan_zhuan },
  // 接受与刷新率无关的像素/秒速度（px/s），60Hz/120Hz 滑行距离完全一致
  yawSpeed: Number.isFinite(shui_ping_su_du_px_per_sec) ? xian_zhi_fan_wei(shui_ping_su_du_px_per_sec * 0.16, -360, 360) : 0,
  pitchSpeed: Number.isFinite(chui_zhi_su_du_px_per_sec) ? xian_zhi_fan_wei(-chui_zhi_su_du_px_per_sec * 0.14, -300, 300) : 0,
})

/** 360° 自由惯性滑行，按 0.90/帧阻尼自然减速停在目标方位角，不再强行弹回 0°。 */
export const advanceLyricSpin = (guan_xing_zhuang_tai: LyricSpin, jian_ge_miao_shu: number): LyricSpin => {
  const bu_chang = xian_zhi_fan_wei(Number.isFinite(jian_ge_miao_shu) ? jian_ge_miao_shu : 0, 0, 0.08)
  const zu_ni_xi_shu = Math.pow(0.9, bu_chang * 60)
  const xia_yi_pian_hang_su_du = guan_xing_zhuang_tai.yawSpeed * zu_ni_xi_shu
  const xia_yi_fu_yang_su_du = guan_xing_zhuang_tai.pitchSpeed * zu_ni_xi_shu
  return {
    rotation: {
      yaw: wrapLyricAngle(guan_xing_zhuang_tai.rotation.yaw + guan_xing_zhuang_tai.yawSpeed * bu_chang),
      pitch: wrapLyricAngle(guan_xing_zhuang_tai.rotation.pitch + guan_xing_zhuang_tai.pitchSpeed * bu_chang),
    },
    yawSpeed: Math.abs(xia_yi_pian_hang_su_du) < 0.6 ? 0 : xia_yi_pian_hang_su_du,
    pitchSpeed: Math.abs(xia_yi_fu_yang_su_du) < 0.6 ? 0 : xia_yi_fu_yang_su_du,
  }
}

const zhu_se_huan_cun = new Map<string, string>()

export const extractDominantHue = async (tu_pian_di_zhi: string, mo_ren_yan_se = '#A8F6FF'): Promise<string> => {
  if (!tu_pian_di_zhi || typeof Image === 'undefined') return mo_ren_yan_se
  const yi_huan_cun = zhu_se_huan_cun.get(tu_pian_di_zhi)
  if (yi_huan_cun) {
    zhu_se_huan_cun.delete(tu_pian_di_zhi)
    zhu_se_huan_cun.set(tu_pian_di_zhi, yi_huan_cun)
    return yi_huan_cun
  }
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
    const jie_guo = `#${[hong_se_lei_ji, lv_se_lei_ji, lan_se_lei_ji]
      .map((tong_dao_zhi) => Math.round(tong_dao_zhi / quan_zhong_zong_he).toString(16).padStart(2, '0'))
      .join('')}`
    if (zhu_se_huan_cun.size >= 64) {
      const zui_zao = zhu_se_huan_cun.keys().next().value
      if (zui_zao) zhu_se_huan_cun.delete(zui_zao)
    }
    zhu_se_huan_cun.set(tu_pian_di_zhi, jie_guo)
    return jie_guo
  } catch {
    return mo_ren_yan_se
  }
}
