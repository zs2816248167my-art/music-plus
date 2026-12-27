import type { ParticleQuality, ReactiveVisualsConfig } from '../../../shared/ipcTypes'
import type { AudioMotionFrame } from './audioAnalyzer'
import {
  BOKEH_DUST_STRIDE,
  HERO_STAR_STRIDE,
  MAX_METEORS,
  METEOR_INSTANCE_STRIDE,
  NEBULA_CLOUD_STRIDE,
  SPECTRUM_BAND_COUNT,
  STAR_VERTEX_STRIDE,
  TERRAIN_HISTORY_ROWS,
  type CosmicGalaxyData,
  type CosmicMotionSnapshot,
} from './starfieldEngine'
import {
  BLOOM_BLUR_FRAG,
  BLOOM_EXTRACT_FRAG,
  BOKEH_FRAG,
  BOKEH_VERT,
  CLOUD_FRAG,
  CLOUD_VERT,
  COMPOSITE_FRAG,
  COPY_FRAG,
  FULLSCREEN_VERT,
  HERO_STARS_FRAG,
  HERO_STARS_VERT,
  METEOR_FRAG,
  METEOR_VERT,
  NEBULA_FRAG,
  SPECTRUM_FRAG,
  SPECTRUM_VERT,
  STARS_FRAG,
  STARS_VERT,
  TERRAIN_FRAG,
  TERRAIN_VERT,
} from './starfieldShaders'

export type WebGLBackendMode = 'webgl2-hdr' | 'webgl2-ldr'

export interface CosmicRenderFrameParams {
  width: number
  height: number
  dpr: number
  nowMs: number
  quality: ParticleQuality
  starCount: number
  bloomPasses: number
  nebulaHzScale: number
  adaptiveLevel: number
  visualEffectsEnabled: boolean
  starPulseEnabled: boolean
  yawRad: number
  pitchRad: number
  dragActive: boolean
  viewMode: 'disc' | 'lyrics'
  lyricDisplayMode: 'multiple' | 'single'
  reactiveVisuals: ReactiveVisualsConfig
  motion: CosmicMotionSnapshot
  audio: AudioMotionFrame
  terrainHistory: Uint8Array
  terrainWriteRow: number
  forceNebulaRefresh: boolean
}

interface FboTarget {
  fbo: WebGLFramebuffer
  tex: WebGLTexture
  width: number
  height: number
}

interface ShaderProgramInfo {
  program: WebGLProgram
  uniforms: Record<string, WebGLUniformLocation | null>
}

const quad_ding_dian = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])

const sheng_cheng_wu_feng_zao_sheng = (chi_cun = 256): Uint8Array => {
  const shu_ju = new Uint8Array(chi_cun * chi_cun * 4)
  const ge_zi = (zhou_qi: number, zhong_zi: number) => {
    const biao = new Float32Array(zhou_qi * zhou_qi)
    let wen_ben = zhong_zi >>> 0
    for (let suo_yin_5 = 0; suo_yin_5 < biao.length; suo_yin_5 += 1) {
      wen_ben = (wen_ben + 0x6d2b79f5) | 0
      let fan_yi = Math.imul(wen_ben ^ (wen_ben >>> 15), 1 | wen_ben)
      fan_yi = (fan_yi + Math.imul(fan_yi ^ (fan_yi >>> 7), 61 | fan_yi)) ^ fan_yi
      biao[suo_yin_5] = ((fan_yi ^ (fan_yi >>> 14)) >>> 0) / 4294967296
    }
    return biao
  }
  const cai_yang = (biao: Float32Array, zhou_qi: number, yong_hu_2: number, shu_zhi_2: number) => {
    const bian_liang_fx_2 = yong_hu_2 * zhou_qi
    const bian_liang_fy = shu_zhi_2 * zhou_qi
    const heng_zhi_0 = Math.floor(bian_liang_fx_2) % zhou_qi
    const zong_zhi_0 = Math.floor(bian_liang_fy) % zhou_qi
    const heng_zhi_1 = (heng_zhi_0 + 1) % zhou_qi
    const zong_zhi_1 = (zong_zhi_0 + 1) % zhou_qi
    const bian_liang_tx = bian_liang_fx_2 - Math.floor(bian_liang_fx_2)
    const bian_liang_ty = bian_liang_fy - Math.floor(bian_liang_fy)
    const bian_liang_sx = bian_liang_tx * bian_liang_tx * (3 - 2 * bian_liang_tx)
    const bian_liang_sy = bian_liang_ty * bian_liang_ty * (3 - 2 * bian_liang_ty)
    const shu_zhi_00 = biao[zong_zhi_0 * zhou_qi + heng_zhi_0]
    const shu_zhi_10 = biao[zong_zhi_0 * zhou_qi + heng_zhi_1]
    const shu_zhi_01 = biao[zong_zhi_1 * zhou_qi + heng_zhi_0]
    const shu_zhi_11 = biao[zong_zhi_1 * zhou_qi + heng_zhi_1]
    const bian_liang_vx0 = shu_zhi_00 + (shu_zhi_10 - shu_zhi_00) * bian_liang_sx
    const bian_liang_vx1 = shu_zhi_01 + (shu_zhi_11 - shu_zhi_01) * bian_liang_sx
    return bian_liang_vx0 + (bian_liang_vx1 - bian_liang_vx0) * bian_liang_sy
  }
  const ceng_di = ge_zi(16, 0x13579bdf)
  const ceng_zhong = ge_zi(32, 0x2468ace1)
  const ceng_gao = ge_zi(64, 0x9e3779b9)

  for (let zong_zhi = 0; zong_zhi < chi_cun; zong_zhi += 1) {
    const shu_zhi = zong_zhi / chi_cun
    for (let heng_zhi = 0; heng_zhi < chi_cun; heng_zhi += 1) {
      const yong_hu = heng_zhi / chi_cun
      const r_zhi = cai_yang(ceng_di, 16, yong_hu, shu_zhi) * 0.62 + cai_yang(ceng_zhong, 32, yong_hu, shu_zhi) * 0.38
      const g_zhi = cai_yang(ceng_zhong, 32, yong_hu, shu_zhi) * 0.55 + cai_yang(ceng_gao, 64, yong_hu, shu_zhi) * 0.45
      const ji_zhi = (zong_zhi * chi_cun + heng_zhi) * 4
      shu_ju[ji_zhi] = Math.round(r_zhi * 255)
      shu_ju[ji_zhi + 1] = Math.round(g_zhi * 255)
      shu_ju[ji_zhi + 2] = Math.round(cai_yang(ceng_gao, 64, yong_hu, shu_zhi) * 255)
      shu_ju[ji_zhi + 3] = 255
    }
  }
  return shu_ju
}

export class CosmicWebGLRenderer {
  readonly gl: WebGL2RenderingContext
  readonly backendMode: WebGLBackendMode
  readonly isSoftwareRenderer: boolean
  readonly maxPointSize: number

  private readonly cheng_xu_ji: Record<string, ShaderProgramInfo> = {}
  private readonly kong_vao: WebGLVertexArrayObject
  private readonly quad_vbo: WebGLBuffer
  private readonly xing_chen_vao: WebGLVertexArrayObject
  private readonly xing_chen_vbo: WebGLBuffer
  private readonly zhu_xing_vao: WebGLVertexArrayObject
  private readonly zhu_xing_vbo: WebGLBuffer
  private readonly xing_yun_vao: WebGLVertexArrayObject
  private readonly xing_yun_vbo: WebGLBuffer
  private readonly san_jing_vao: WebGLVertexArrayObject
  private readonly san_jing_vbo: WebGLBuffer
  private readonly liu_xing_vao: WebGLVertexArrayObject
  private readonly liu_xing_vbo: WebGLBuffer
  private readonly di_xing_vao: WebGLVertexArrayObject
  private readonly di_xing_vbo: WebGLBuffer
  private readonly pin_pu_vao: WebGLVertexArrayObject
  private readonly pin_pu_vbo: WebGLBuffer
  private readonly zao_sheng_wen_li: WebGLTexture
  private readonly di_xing_wen_li: WebGLTexture

  private xing_yun_fbo: FboTarget | null = null
  private chang_jing_fbo: FboTarget | null = null
  private bloom_ping: Array<FboTarget | null> = [null, null, null]
  private bloom_pong: Array<FboTarget | null> = [null, null, null]

  private dang_qian_xing_shu_shang_xian = 0
  private dang_qian_zhu_xing_shu = 0
  private dang_qian_xing_yun_shu = 0
  private dang_qian_san_jing_shu = 0
  private shang_ci_xing_yun_shi_ke = -Infinity
  private shang_ci_xing_yun_yaw = 999
  private shang_ci_xing_yun_pitch = 999
  private shang_ci_xing_yun_star_river = -1
  private shang_ci_di_xing_hang = -1
  private yi_xiao_hui = false
  private readonly pin_pu_shang_chuan = new Float32Array(SPECTRUM_BAND_COUNT)
  lastDrawCalls = 0

  static create(hua_bu: HTMLCanvasElement): CosmicWebGLRenderer | null {
    const tu_xing_9 = hua_bu.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
      desynchronized: true,
    })
    if (!tu_xing_9) return null
    try {
      return new CosmicWebGLRenderer(tu_xing_9)
    } catch (cuo_wu) {
      console.warn('[StarfieldWebGL] 初始化失败，将优雅降级为 2D：', cuo_wu)
      return null
    }
  }

  private constructor(tu_xing_8: WebGL2RenderingContext) {
    this.gl = tu_xing_8
    let ruan_jian = false
    try {
      const bian_liang_dbg = tu_xing_8.getExtension('WEBGL_debug_renderer_info')
      if (bian_liang_dbg) {
        const xuan_ran_qi = String(tu_xing_8.getParameter(bian_liang_dbg.UNMASKED_RENDERER_WEBGL) || '')
        ruan_jian = /swiftshader|llvmpipe|softpipe|warp|microsoft basic render/i.test(xuan_ran_qi)
      }
    } catch {
      ruan_jian = false
    }
    this.isSoftwareRenderer = ruan_jian

    const zhi_chi_fu_dian_fbo = Boolean(tu_xing_8.getExtension('EXT_color_buffer_float'))
    tu_xing_8.getExtension('OES_texture_float_linear')
    this.backendMode = zhi_chi_fu_dian_fbo && !ruan_jian ? 'webgl2-hdr' : 'webgl2-ldr'

    const dian_chi_cun_fan_wei = tu_xing_8.getParameter(tu_xing_8.ALIASED_POINT_SIZE_RANGE) as Float32Array | number[] | null
    this.maxPointSize = Math.max(8, Math.min(64, Number(dian_chi_cun_fan_wei?.[1] ?? 32)))

    // 编译全部着色器程序
    this.cheng_xu_ji.copy = this.bian_yi_cheng_xu(FULLSCREEN_VERT, COPY_FRAG, ['uTex'])
    this.cheng_xu_ji.nebula = this.bian_yi_cheng_xu(FULLSCREEN_VERT, NEBULA_FRAG, [
      'uNoiseTex', 'uResolution', 'uTime', 'uYaw', 'uPitch', 'uAccentRgb', 'uColorTension', 'uNebulaBreath', 'uStarRiver',
    ])
    this.cheng_xu_ji.cloud = this.bian_yi_cheng_xu(CLOUD_VERT, CLOUD_FRAG, [
      'uNoiseTex', 'uResolution', 'uTime', 'uYaw', 'uPitch', 'uScale', 'uDepth', 'uTwist', 'uScatter', 'uAccentRgb', 'uColorTension', 'uNebulaBreath',
    ])
    this.cheng_xu_ji.stars = this.bian_yi_cheng_xu(STARS_VERT, STARS_FRAG, [
      'uResolution', 'uDpr', 'uMaxPointSize', 'uTime', 'uYaw', 'uPitch', 'uScale', 'uDepth', 'uParticleSize',
      'uTwist', 'uScatter', 'uIntensity', 'uColorTension', 'uAccentRgb', 'uClusterGlow', 'uSparkleExcite',
      'uKickPulse', 'uStarPulse', 'uWaves[0]', 'uParticleGlow',
    ])
    this.cheng_xu_ji.hero = this.bian_yi_cheng_xu(HERO_STARS_VERT, HERO_STARS_FRAG, [
      'uResolution', 'uTime', 'uYaw', 'uPitch', 'uScale', 'uDepth', 'uParticleSize', 'uKickPulse', 'uIntensity', 'uStarPulse', 'uParticleGlow',
    ])
    this.cheng_xu_ji.bokeh = this.bian_yi_cheng_xu(BOKEH_VERT, BOKEH_FRAG, [
      'uResolution', 'uTime', 'uYaw', 'uPitch', 'uScale', 'uDepth', 'uParticleSize', 'uSparkleExcite', 'uIntensity', 'uStarPulse', 'uAccentRgb',
    ])
    this.cheng_xu_ji.meteor = this.bian_yi_cheng_xu(METEOR_VERT, METEOR_FRAG, ['uResolution'])
    this.cheng_xu_ji.terrain = this.bian_yi_cheng_xu(TERRAIN_VERT, TERRAIN_FRAG, [
      'uHistoryTex', 'uWriteRow', 'uRows', 'uTerrainHeight', 'uTerrainDepth', 'uTerrainOffset', 'uAccentRgb',
    ])
    this.cheng_xu_ji.spectrum = this.bian_yi_cheng_xu(SPECTRUM_VERT, SPECTRUM_FRAG, ['uBands[0]', 'uAccentRgb'])
    this.cheng_xu_ji.bloomExtract = this.bian_yi_cheng_xu(FULLSCREEN_VERT, BLOOM_EXTRACT_FRAG, ['uSceneTex', 'uInvRes'])
    this.cheng_xu_ji.bloomBlur = this.bian_yi_cheng_xu(FULLSCREEN_VERT, BLOOM_BLUR_FRAG, ['uTex', 'uTexelStep'])
    this.cheng_xu_ji.composite = this.bian_yi_cheng_xu(FULLSCREEN_VERT, COMPOSITE_FRAG, [
      'uSceneTex', 'uBloom1', 'uBloom2', 'uBloom3', 'uBloomEnabled', 'uBloomStrength', 'uBloomLevels',
      'uBackgroundDim', 'uReadRect', 'uReadProtect',
    ])

    this.kong_vao = this.chuang_jian_vao()
    this.quad_vbo = this.chuang_jian_vbo()
    tu_xing_8.bindBuffer(tu_xing_8.ARRAY_BUFFER, this.quad_vbo)
    tu_xing_8.bufferData(tu_xing_8.ARRAY_BUFFER, quad_ding_dian, tu_xing_8.STATIC_DRAW)

    // 1. 海量恒星 VAO/VBO
    this.xing_chen_vao = this.chuang_jian_vao()
    this.xing_chen_vbo = this.chuang_jian_vbo()
    tu_xing_8.bindVertexArray(this.xing_chen_vao)
    tu_xing_8.bindBuffer(tu_xing_8.ARRAY_BUFFER, this.xing_chen_vbo)
    const xing_bu_chang = STAR_VERTEX_STRIDE * 4
    tu_xing_8.enableVertexAttribArray(0)
    tu_xing_8.vertexAttribPointer(0, 3, tu_xing_8.FLOAT, false, xing_bu_chang, 0)
    tu_xing_8.enableVertexAttribArray(1)
    tu_xing_8.vertexAttribPointer(1, 3, tu_xing_8.FLOAT, false, xing_bu_chang, 12)
    tu_xing_8.enableVertexAttribArray(2)
    tu_xing_8.vertexAttribPointer(2, 1, tu_xing_8.FLOAT, false, xing_bu_chang, 24)
    tu_xing_8.enableVertexAttribArray(3)
    tu_xing_8.vertexAttribPointer(3, 1, tu_xing_8.FLOAT, false, xing_bu_chang, 28)
    tu_xing_8.enableVertexAttribArray(4)
    tu_xing_8.vertexAttribPointer(4, 1, tu_xing_8.FLOAT, false, xing_bu_chang, 32)
    tu_xing_8.enableVertexAttribArray(5)
    tu_xing_8.vertexAttribPointer(5, 1, tu_xing_8.FLOAT, false, xing_bu_chang, 36)

    // 2. 超亮衍射主星 Instanced VAO
    this.zhu_xing_vao = this.chuang_jian_vao()
    this.zhu_xing_vbo = this.chuang_jian_vbo()
    tu_xing_8.bindVertexArray(this.zhu_xing_vao)
    this.bang_ding_quad_shu_xing(0)
    tu_xing_8.bindBuffer(tu_xing_8.ARRAY_BUFFER, this.zhu_xing_vbo)
    const zhu_bu_chang = HERO_STAR_STRIDE * 4
    this.bang_ding_shi_li_shu_xing(1, 3, zhu_bu_chang, 0)
    this.bang_ding_shi_li_shu_xing(2, 3, zhu_bu_chang, 12)
    this.bang_ding_shi_li_shu_xing(3, 1, zhu_bu_chang, 24)
    this.bang_ding_shi_li_shu_xing(4, 1, zhu_bu_chang, 28)

    // 3. 3D 体积星云尘埃云团 Instanced VAO
    this.xing_yun_vao = this.chuang_jian_vao()
    this.xing_yun_vbo = this.chuang_jian_vbo()
    tu_xing_8.bindVertexArray(this.xing_yun_vao)
    this.bang_ding_quad_shu_xing(0)
    tu_xing_8.bindBuffer(tu_xing_8.ARRAY_BUFFER, this.xing_yun_vbo)
    const yun_bu_chang = NEBULA_CLOUD_STRIDE * 4
    this.bang_ding_shi_li_shu_xing(1, 3, yun_bu_chang, 0)
    this.bang_ding_shi_li_shu_xing(2, 3, yun_bu_chang, 12)
    this.bang_ding_shi_li_shu_xing(3, 1, yun_bu_chang, 24)
    this.bang_ding_shi_li_shu_xing(4, 1, yun_bu_chang, 28)
    this.bang_ding_shi_li_shu_xing(5, 1, yun_bu_chang, 32)
    this.bang_ding_shi_li_shu_xing(6, 1, yun_bu_chang, 36)

    // 4. 前景散景尘埃 Instanced VAO
    this.san_jing_vao = this.chuang_jian_vao()
    this.san_jing_vbo = this.chuang_jian_vbo()
    tu_xing_8.bindVertexArray(this.san_jing_vao)
    this.bang_ding_quad_shu_xing(0)
    tu_xing_8.bindBuffer(tu_xing_8.ARRAY_BUFFER, this.san_jing_vbo)
    const san_bu_chang = BOKEH_DUST_STRIDE * 4
    this.bang_ding_shi_li_shu_xing(1, 3, san_bu_chang, 0)
    this.bang_ding_shi_li_shu_xing(2, 3, san_bu_chang, 12)
    this.bang_ding_shi_li_shu_xing(3, 1, san_bu_chang, 24)
    this.bang_ding_shi_li_shu_xing(4, 1, san_bu_chang, 28)

    // 5. 物理流星动态 Instanced VAO
    this.liu_xing_vao = this.chuang_jian_vao()
    this.liu_xing_vbo = this.chuang_jian_vbo()
    tu_xing_8.bindVertexArray(this.liu_xing_vao)
    this.bang_ding_quad_shu_xing(0)
    tu_xing_8.bindBuffer(tu_xing_8.ARRAY_BUFFER, this.liu_xing_vbo)
    tu_xing_8.bufferData(tu_xing_8.ARRAY_BUFFER, MAX_METEORS * METEOR_INSTANCE_STRIDE * 4, tu_xing_8.DYNAMIC_DRAW)
    const liu_bu_chang = METEOR_INSTANCE_STRIDE * 4
    this.bang_ding_shi_li_shu_xing(1, 4, liu_bu_chang, 0)
    this.bang_ding_shi_li_shu_xing(2, 4, liu_bu_chang, 16)

    // 6. 音域地形网格 VAO（48 行 × 31 段 = 线段顶点）
    this.di_xing_vao = this.chuang_jian_vao()
    this.di_xing_vbo = this.chuang_jian_vbo()
    const di_xing_ding_dian = new Float32Array(TERRAIN_HISTORY_ROWS * (SPECTRUM_BAND_COUNT - 1) * 4)
    let xie_ru = 0
    for (let hang = 0; hang < TERRAIN_HISTORY_ROWS; hang += 1) {
      for (let lie = 0; lie < SPECTRUM_BAND_COUNT - 1; lie += 1) {
        di_xing_ding_dian[xie_ru++] = lie
        di_xing_ding_dian[xie_ru++] = hang
        di_xing_ding_dian[xie_ru++] = lie + 1
        di_xing_ding_dian[xie_ru++] = hang
      }
    }
    tu_xing_8.bindVertexArray(this.di_xing_vao)
    tu_xing_8.bindBuffer(tu_xing_8.ARRAY_BUFFER, this.di_xing_vbo)
    tu_xing_8.bufferData(tu_xing_8.ARRAY_BUFFER, di_xing_ding_dian, tu_xing_8.STATIC_DRAW)
    tu_xing_8.enableVertexAttribArray(0)
    tu_xing_8.vertexAttribPointer(0, 2, tu_xing_8.FLOAT, false, 8, 0)

    // 7. 频谱柱 Instanced VAO
    this.pin_pu_vao = this.chuang_jian_vao()
    this.pin_pu_vbo = this.chuang_jian_vbo()
    const pin_pu_suo_yin = Float32Array.from({ length: SPECTRUM_BAND_COUNT }, (nei_bu_shen_du, suo_yin_4) => suo_yin_4)
    tu_xing_8.bindVertexArray(this.pin_pu_vao)
    this.bang_ding_quad_shu_xing(0)
    tu_xing_8.bindBuffer(tu_xing_8.ARRAY_BUFFER, this.pin_pu_vbo)
    tu_xing_8.bufferData(tu_xing_8.ARRAY_BUFFER, pin_pu_suo_yin, tu_xing_8.STATIC_DRAW)
    this.bang_ding_shi_li_shu_xing(1, 1, 4, 0)
    tu_xing_8.bindVertexArray(null)

    // 预计算无缝噪声纹理（256×256）
    this.zao_sheng_wen_li = this.chuang_jian_wen_li()
    tu_xing_8.bindTexture(tu_xing_8.TEXTURE_2D, this.zao_sheng_wen_li)
    tu_xing_8.texImage2D(tu_xing_8.TEXTURE_2D, 0, tu_xing_8.RGBA, 256, 256, 0, tu_xing_8.RGBA, tu_xing_8.UNSIGNED_BYTE, sheng_cheng_wu_feng_zao_sheng(256))
    tu_xing_8.texParameteri(tu_xing_8.TEXTURE_2D, tu_xing_8.TEXTURE_MIN_FILTER, tu_xing_8.LINEAR)
    tu_xing_8.texParameteri(tu_xing_8.TEXTURE_2D, tu_xing_8.TEXTURE_MAG_FILTER, tu_xing_8.LINEAR)
    tu_xing_8.texParameteri(tu_xing_8.TEXTURE_2D, tu_xing_8.TEXTURE_WRAP_S, tu_xing_8.REPEAT)
    tu_xing_8.texParameteri(tu_xing_8.TEXTURE_2D, tu_xing_8.TEXTURE_WRAP_T, tu_xing_8.REPEAT)

    // 32×48 环形历史音域纹理
    this.di_xing_wen_li = this.chuang_jian_wen_li()
    tu_xing_8.bindTexture(tu_xing_8.TEXTURE_2D, this.di_xing_wen_li)
    tu_xing_8.pixelStorei(tu_xing_8.UNPACK_ALIGNMENT, 1)
    tu_xing_8.texImage2D(
      tu_xing_8.TEXTURE_2D,
      0,
      tu_xing_8.R8,
      SPECTRUM_BAND_COUNT,
      TERRAIN_HISTORY_ROWS,
      0,
      tu_xing_8.RED,
      tu_xing_8.UNSIGNED_BYTE,
      new Uint8Array(SPECTRUM_BAND_COUNT * TERRAIN_HISTORY_ROWS),
    )
    tu_xing_8.texParameteri(tu_xing_8.TEXTURE_2D, tu_xing_8.TEXTURE_MIN_FILTER, tu_xing_8.LINEAR)
    tu_xing_8.texParameteri(tu_xing_8.TEXTURE_2D, tu_xing_8.TEXTURE_MAG_FILTER, tu_xing_8.LINEAR)
    tu_xing_8.texParameteri(tu_xing_8.TEXTURE_2D, tu_xing_8.TEXTURE_WRAP_S, tu_xing_8.CLAMP_TO_EDGE)
    tu_xing_8.texParameteri(tu_xing_8.TEXTURE_2D, tu_xing_8.TEXTURE_WRAP_T, tu_xing_8.REPEAT)

    tu_xing_8.disable(tu_xing_8.DEPTH_TEST)
    tu_xing_8.disable(tu_xing_8.CULL_FACE)
  }

  private chuang_jian_vao(): WebGLVertexArrayObject {
    const bian_liang_vao = this.gl.createVertexArray()
    if (!bian_liang_vao) throw new Error('createVertexArray failed')
    return bian_liang_vao
  }

  private chuang_jian_vbo(): WebGLBuffer {
    const bian_liang_vbo = this.gl.createBuffer()
    if (!bian_liang_vbo) throw new Error('createBuffer failed')
    return bian_liang_vbo
  }

  private chuang_jian_wen_li(): WebGLTexture {
    const bian_liang_tex_2 = this.gl.createTexture()
    if (!bian_liang_tex_2) throw new Error('createTexture failed')
    return bian_liang_tex_2
  }

  private bang_ding_quad_shu_xing(wei_zhi: number) {
    const tu_xing_7 = this.gl
    tu_xing_7.bindBuffer(tu_xing_7.ARRAY_BUFFER, this.quad_vbo)
    tu_xing_7.enableVertexAttribArray(wei_zhi)
    tu_xing_7.vertexAttribPointer(wei_zhi, 2, tu_xing_7.FLOAT, false, 8, 0)
    tu_xing_7.vertexAttribDivisor(wei_zhi, 0)
  }

  private bang_ding_shi_li_shu_xing(wei_zhi: number, fen_liang: number, bu_chang: number, pian_yi: number) {
    const tu_xing_6 = this.gl
    tu_xing_6.enableVertexAttribArray(wei_zhi)
    tu_xing_6.vertexAttribPointer(wei_zhi, fen_liang, tu_xing_6.FLOAT, false, bu_chang, pian_yi)
    tu_xing_6.vertexAttribDivisor(wei_zhi, 1)
  }

  private bian_yi_cheng_xu(ding_dian_yuan: string, pian_yuan_yuan: string, uniform_ming_lie: string[]): ShaderProgramInfo {
    const tu_xing_5 = this.gl
    const bian_yi = (lei_xing: number, yuan_ma: string) => {
      const zhuo_se_qi = tu_xing_5.createShader(lei_xing)
      if (!zhuo_se_qi) throw new Error('createShader failed')
      tu_xing_5.shaderSource(zhuo_se_qi, yuan_ma)
      tu_xing_5.compileShader(zhuo_se_qi)
      if (!tu_xing_5.getShaderParameter(zhuo_se_qi, tu_xing_5.COMPILE_STATUS)) {
        const ri_zhi = tu_xing_5.getShaderInfoLog(zhuo_se_qi) || 'shader compile error'
        tu_xing_5.deleteShader(zhuo_se_qi)
        throw new Error(ri_zhi)
      }
      return zhuo_se_qi
    }
    const bian_liang_vs = bian_yi(tu_xing_5.VERTEX_SHADER, ding_dian_yuan)
    const bian_liang_fs = bian_yi(tu_xing_5.FRAGMENT_SHADER, pian_yuan_yuan)
    const cheng_xu = tu_xing_5.createProgram()
    if (!cheng_xu) {
      tu_xing_5.deleteShader(bian_liang_vs)
      tu_xing_5.deleteShader(bian_liang_fs)
      throw new Error('createProgram failed')
    }
    tu_xing_5.attachShader(cheng_xu, bian_liang_vs)
    tu_xing_5.attachShader(cheng_xu, bian_liang_fs)
    tu_xing_5.linkProgram(cheng_xu)
    tu_xing_5.deleteShader(bian_liang_vs)
    tu_xing_5.deleteShader(bian_liang_fs)
    if (!tu_xing_5.getProgramParameter(cheng_xu, tu_xing_5.LINK_STATUS)) {
      const ri_zhi = tu_xing_5.getProgramInfoLog(cheng_xu) || 'program link error'
      tu_xing_5.deleteProgram(cheng_xu)
      throw new Error(ri_zhi)
    }
    const bian_liang_uniforms: Record<string, WebGLUniformLocation | null> = {}
    for (const ming of uniform_ming_lie) {
      bian_liang_uniforms[ming] = tu_xing_5.getUniformLocation(cheng_xu, ming)
    }
    return { program: cheng_xu, uniforms: bian_liang_uniforms }
  }

  private xiao_hui_fbo(mu_biao: FboTarget | null) {
    if (!mu_biao) return
    this.gl.deleteFramebuffer(mu_biao.fbo)
    this.gl.deleteTexture(mu_biao.tex)
  }

  private chuang_jian_fbo(kuan: number, gao: number, shi_hdr: boolean): FboTarget {
    const tu_xing_4 = this.gl
    const kuan_du_2 = Math.max(2, Math.round(kuan))
    const gao_du_2 = Math.max(2, Math.round(gao))
    const bian_liang_tex = this.chuang_jian_wen_li()
    tu_xing_4.bindTexture(tu_xing_4.TEXTURE_2D, bian_liang_tex)
    const nei_bu_ge_shi = shi_hdr ? tu_xing_4.RGBA16F : tu_xing_4.RGBA8
    const shu_ju_lei_xing = shi_hdr ? tu_xing_4.HALF_FLOAT : tu_xing_4.UNSIGNED_BYTE
    tu_xing_4.texImage2D(tu_xing_4.TEXTURE_2D, 0, nei_bu_ge_shi, kuan_du_2, gao_du_2, 0, tu_xing_4.RGBA, shu_ju_lei_xing, null)
    tu_xing_4.texParameteri(tu_xing_4.TEXTURE_2D, tu_xing_4.TEXTURE_MIN_FILTER, tu_xing_4.LINEAR)
    tu_xing_4.texParameteri(tu_xing_4.TEXTURE_2D, tu_xing_4.TEXTURE_MAG_FILTER, tu_xing_4.LINEAR)
    tu_xing_4.texParameteri(tu_xing_4.TEXTURE_2D, tu_xing_4.TEXTURE_WRAP_S, tu_xing_4.CLAMP_TO_EDGE)
    tu_xing_4.texParameteri(tu_xing_4.TEXTURE_2D, tu_xing_4.TEXTURE_WRAP_T, tu_xing_4.CLAMP_TO_EDGE)
    const bian_liang_fbo = tu_xing_4.createFramebuffer()
    if (!bian_liang_fbo) {
      tu_xing_4.deleteTexture(bian_liang_tex)
      throw new Error('createFramebuffer failed')
    }
    tu_xing_4.bindFramebuffer(tu_xing_4.FRAMEBUFFER, bian_liang_fbo)
    tu_xing_4.framebufferTexture2D(tu_xing_4.FRAMEBUFFER, tu_xing_4.COLOR_ATTACHMENT0, tu_xing_4.TEXTURE_2D, bian_liang_tex, 0)
    const zhuang_tai = tu_xing_4.checkFramebufferStatus(tu_xing_4.FRAMEBUFFER)
    tu_xing_4.bindFramebuffer(tu_xing_4.FRAMEBUFFER, null)
    if (zhuang_tai !== tu_xing_4.FRAMEBUFFER_COMPLETE) {
      tu_xing_4.deleteFramebuffer(bian_liang_fbo)
      tu_xing_4.deleteTexture(bian_liang_tex)
      if (shi_hdr) {
        // 浮点 FBO 在特定驱动不可用时自动无缝回退至 RGBA8
        return this.chuang_jian_fbo(kuan_du_2, gao_du_2, false)
      }
      throw new Error(`Framebuffer incomplete: 0x${zhuang_tai.toString(16)}`)
    }
    return { fbo: bian_liang_fbo, tex: bian_liang_tex, width: kuan_du_2, height: gao_du_2 }
  }

  private que_bao_fbo_chi_cun(kuan: number, gao: number, hua_zhi: ParticleQuality) {
    const shi_hdr = this.backendMode === 'webgl2-hdr'
    if (!this.chang_jing_fbo || this.chang_jing_fbo.width !== kuan || this.chang_jing_fbo.height !== gao) {
      this.xiao_hui_fbo(this.chang_jing_fbo)
      this.chang_jing_fbo = this.chuang_jian_fbo(kuan, gao, shi_hdr)
      for (let suo_yin_3 = 0; suo_yin_3 < 3; suo_yin_3 += 1) {
        const bi_li = 2 << suo_yin_3
        const bian_liang_bw = Math.max(4, Math.round(kuan / bi_li))
        const bian_liang_bh = Math.max(4, Math.round(gao / bi_li))
        this.xiao_hui_fbo(this.bloom_ping[suo_yin_3])
        this.xiao_hui_fbo(this.bloom_pong[suo_yin_3])
        this.bloom_ping[suo_yin_3] = this.chuang_jian_fbo(bian_liang_bw, bian_liang_bh, shi_hdr)
        this.bloom_pong[suo_yin_3] = this.chuang_jian_fbo(bian_liang_bw, bian_liang_bh, shi_hdr)
      }
    }
    const xing_yun_chu_shu = hua_zhi === 'low' ? 4 : 2
    const bian_liang_nw = Math.max(64, Math.round(kuan / xing_yun_chu_shu))
    const bian_liang_nh = Math.max(64, Math.round(gao / xing_yun_chu_shu))
    if (!this.xing_yun_fbo || this.xing_yun_fbo.width !== bian_liang_nw || this.xing_yun_fbo.height !== bian_liang_nh) {
      this.xiao_hui_fbo(this.xing_yun_fbo)
      this.xing_yun_fbo = this.chuang_jian_fbo(bian_liang_nw, bian_liang_nh, shi_hdr)
      this.shang_ci_xing_yun_shi_ke = -Infinity
    }
  }

  uploadGalaxy(shu_ju: CosmicGalaxyData) {
    if (this.yi_xiao_hui) return
    const tu_xing_3 = this.gl
    tu_xing_3.bindBuffer(tu_xing_3.ARRAY_BUFFER, this.xing_chen_vbo)
    tu_xing_3.bufferData(tu_xing_3.ARRAY_BUFFER, shu_ju.stars, tu_xing_3.STATIC_DRAW)
    this.dang_qian_xing_shu_shang_xian = shu_ju.maxStars

    tu_xing_3.bindBuffer(tu_xing_3.ARRAY_BUFFER, this.zhu_xing_vbo)
    tu_xing_3.bufferData(tu_xing_3.ARRAY_BUFFER, shu_ju.heroStars, tu_xing_3.STATIC_DRAW)
    this.dang_qian_zhu_xing_shu = shu_ju.heroCount

    tu_xing_3.bindBuffer(tu_xing_3.ARRAY_BUFFER, this.xing_yun_vbo)
    tu_xing_3.bufferData(tu_xing_3.ARRAY_BUFFER, shu_ju.clouds, tu_xing_3.STATIC_DRAW)
    this.dang_qian_xing_yun_shu = shu_ju.cloudCount

    tu_xing_3.bindBuffer(tu_xing_3.ARRAY_BUFFER, this.san_jing_vbo)
    tu_xing_3.bufferData(tu_xing_3.ARRAY_BUFFER, shu_ju.bokeh, tu_xing_3.STATIC_DRAW)
    this.dang_qian_san_jing_shu = shu_ju.bokehCount

    this.shang_ci_xing_yun_shi_ke = -Infinity
  }

  render(can_shu: CosmicRenderFrameParams) {
    if (this.yi_xiao_hui) return
    const tu_xing_2 = this.gl
    const kuan_du = Math.max(2, Math.round(can_shu.width))
    const gao_du = Math.max(2, Math.round(can_shu.height))
    this.que_bao_fbo_chi_cun(kuan_du, gao_du, can_shu.quality)
    const chang_jing = this.chang_jing_fbo
    const xing_yun = this.xing_yun_fbo
    if (!chang_jing || !xing_yun) return

    let hui_zhi_ci_shu = 0
    const bian_liang_fx = can_shu.reactiveVisuals
    const dong_xiao = can_shu.motion
    const xing_he_kai = bian_liang_fx.starRiver ? 1 : 0
    const xing_yun_kai_guan = bian_liang_fx.particleGlow ? 1 : 0
    const xing_mai_chong = can_shu.starPulseEnabled && can_shu.visualEffectsEnabled ? 1 : 0

    // Pass 1：Half-Res 暗尘银河星云底图（节流刷新，拖拽/切歌时立即刷新保证跟手）
    const ji_chu_hz = can_shu.quality === 'high' ? 26 : can_shu.quality === 'auto' ? 18 : 10
    const mu_biao_jian_ge = 1000 / Math.max(4, ji_chu_hz * can_shu.nebulaHzScale)
    const xiang_ji_bian_hua =
      Math.abs(can_shu.yawRad - this.shang_ci_xing_yun_yaw) > 0.0025 ||
      Math.abs(can_shu.pitchRad - this.shang_ci_xing_yun_pitch) > 0.0025
    if (
      can_shu.forceNebulaRefresh ||
      can_shu.dragActive ||
      xiang_ji_bian_hua ||
      xing_he_kai !== this.shang_ci_xing_yun_star_river ||
      can_shu.nowMs - this.shang_ci_xing_yun_shi_ke >= mu_biao_jian_ge
    ) {
      const can_shu_10 = this.cheng_xu_ji.nebula
      tu_xing_2.bindFramebuffer(tu_xing_2.FRAMEBUFFER, xing_yun.fbo)
      tu_xing_2.viewport(0, 0, xing_yun.width, xing_yun.height)
      tu_xing_2.disable(tu_xing_2.BLEND)
      tu_xing_2.useProgram(can_shu_10.program)
      tu_xing_2.activeTexture(tu_xing_2.TEXTURE0)
      tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, this.zao_sheng_wen_li)
      tu_xing_2.uniform1i(can_shu_10.uniforms.uNoiseTex, 0)
      tu_xing_2.uniform2f(can_shu_10.uniforms.uResolution, xing_yun.width, xing_yun.height)
      tu_xing_2.uniform1f(can_shu_10.uniforms.uTime, dong_xiao.phase)
      tu_xing_2.uniform1f(can_shu_10.uniforms.uYaw, can_shu.yawRad)
      tu_xing_2.uniform1f(can_shu_10.uniforms.uPitch, can_shu.pitchRad)
      tu_xing_2.uniform3f(can_shu_10.uniforms.uAccentRgb, dong_xiao.accentRgb[0], dong_xiao.accentRgb[1], dong_xiao.accentRgb[2])
      tu_xing_2.uniform1f(can_shu_10.uniforms.uColorTension, bian_liang_fx.colorTension)
      tu_xing_2.uniform1f(can_shu_10.uniforms.uNebulaBreath, dong_xiao.nebulaBreath)
      tu_xing_2.uniform1f(can_shu_10.uniforms.uStarRiver, xing_he_kai)
      tu_xing_2.bindVertexArray(this.kong_vao)
      tu_xing_2.drawArrays(tu_xing_2.TRIANGLES, 0, 3)
      hui_zhi_ci_shu += 1
      this.shang_ci_xing_yun_shi_ke = can_shu.nowMs
      this.shang_ci_xing_yun_yaw = can_shu.yawRad
      this.shang_ci_xing_yun_pitch = can_shu.pitchRad
      this.shang_ci_xing_yun_star_river = xing_he_kai
    }

    // Pass 2：主场景 HDR FBO —— 先复制星云基底
    tu_xing_2.bindFramebuffer(tu_xing_2.FRAMEBUFFER, chang_jing.fbo)
    tu_xing_2.viewport(0, 0, chang_jing.width, chang_jing.height)
    tu_xing_2.disable(tu_xing_2.BLEND)
    {
      const can_shu_9 = this.cheng_xu_ji.copy
      tu_xing_2.useProgram(can_shu_9.program)
      tu_xing_2.activeTexture(tu_xing_2.TEXTURE0)
      tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, xing_yun.tex)
      tu_xing_2.uniform1i(can_shu_9.uniforms.uTex, 0)
      tu_xing_2.bindVertexArray(this.kong_vao)
      tu_xing_2.drawArrays(tu_xing_2.TRIANGLES, 0, 3)
      hui_zhi_ci_shu += 1
    }

    tu_xing_2.enable(tu_xing_2.BLEND)

    // Pass 3：3D 体积星云与暗尘云团（提供拖拽 3D 视差错动）
    if (bian_liang_fx.starRiver && can_shu.starCount > 0 && this.dang_qian_xing_yun_shu > 0) {
      const can_shu_8 = this.cheng_xu_ji.cloud
      const yun_shu =
        can_shu.quality === 'low' || can_shu.adaptiveLevel >= 3
          ? Math.min(48, this.dang_qian_xing_yun_shu)
          : can_shu.quality === 'auto'
            ? Math.min(84, this.dang_qian_xing_yun_shu)
            : this.dang_qian_xing_yun_shu
      tu_xing_2.blendFunc(tu_xing_2.SRC_ALPHA, tu_xing_2.ONE_MINUS_SRC_ALPHA)
      tu_xing_2.useProgram(can_shu_8.program)
      tu_xing_2.activeTexture(tu_xing_2.TEXTURE0)
      tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, this.zao_sheng_wen_li)
      tu_xing_2.uniform1i(can_shu_8.uniforms.uNoiseTex, 0)
      tu_xing_2.uniform2f(can_shu_8.uniforms.uResolution, kuan_du, gao_du)
      tu_xing_2.uniform1f(can_shu_8.uniforms.uTime, dong_xiao.phase)
      tu_xing_2.uniform1f(can_shu_8.uniforms.uYaw, can_shu.yawRad)
      tu_xing_2.uniform1f(can_shu_8.uniforms.uPitch, can_shu.pitchRad)
      tu_xing_2.uniform1f(can_shu_8.uniforms.uScale, dong_xiao.cameraScale)
      tu_xing_2.uniform1f(can_shu_8.uniforms.uDepth, bian_liang_fx.depth)
      tu_xing_2.uniform1f(can_shu_8.uniforms.uTwist, bian_liang_fx.twist)
      tu_xing_2.uniform1f(can_shu_8.uniforms.uScatter, bian_liang_fx.scatter)
      tu_xing_2.uniform3f(can_shu_8.uniforms.uAccentRgb, dong_xiao.accentRgb[0], dong_xiao.accentRgb[1], dong_xiao.accentRgb[2])
      tu_xing_2.uniform1f(can_shu_8.uniforms.uColorTension, bian_liang_fx.colorTension)
      tu_xing_2.uniform1f(can_shu_8.uniforms.uNebulaBreath, dong_xiao.nebulaBreath)
      tu_xing_2.bindVertexArray(this.xing_yun_vao)
      tu_xing_2.drawArraysInstanced(tu_xing_2.TRIANGLE_STRIP, 0, 4, yun_shu)
      hui_zhi_ci_shu += 1
    }

    // 光学加色混合（恒星、衍射主星、散景、流星、声波）
    tu_xing_2.blendFunc(tu_xing_2.ONE, tu_xing_2.ONE)

    // Pass 4：海量远景微星海 + 对数旋臂银河盘 + 疏散星团（前缀切片保结构！）
    const shi_ji_xing_shu = Math.min(can_shu.starCount, this.dang_qian_xing_shu_shang_xian)
    if (bian_liang_fx.starRiver && shi_ji_xing_shu > 0) {
      const can_shu_7 = this.cheng_xu_ji.stars
      tu_xing_2.useProgram(can_shu_7.program)
      tu_xing_2.uniform2f(can_shu_7.uniforms.uResolution, kuan_du, gao_du)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uDpr, can_shu.dpr)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uMaxPointSize, this.maxPointSize)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uTime, dong_xiao.phase)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uYaw, can_shu.yawRad)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uPitch, can_shu.pitchRad)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uScale, dong_xiao.cameraScale)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uDepth, bian_liang_fx.depth)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uParticleSize, bian_liang_fx.particleSize)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uTwist, bian_liang_fx.twist)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uScatter, bian_liang_fx.scatter)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uIntensity, bian_liang_fx.intensity)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uColorTension, bian_liang_fx.colorTension)
      tu_xing_2.uniform3f(can_shu_7.uniforms.uAccentRgb, dong_xiao.accentRgb[0], dong_xiao.accentRgb[1], dong_xiao.accentRgb[2])
      tu_xing_2.uniform1f(can_shu_7.uniforms.uClusterGlow, dong_xiao.clusterGlow)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uSparkleExcite, dong_xiao.sparkleExcite)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uKickPulse, dong_xiao.kickPulse)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uStarPulse, xing_mai_chong)
      tu_xing_2.uniform4fv(can_shu_7.uniforms['uWaves[0]'], dong_xiao.waveUniforms)
      tu_xing_2.uniform1f(can_shu_7.uniforms.uParticleGlow, xing_yun_kai_guan)
      tu_xing_2.bindVertexArray(this.xing_chen_vao)
      tu_xing_2.drawArrays(tu_xing_2.POINTS, 0, shi_ji_xing_shu)
      hui_zhi_ci_shu += 1
    }

    // Pass 5：超亮光学衍射主星（十字/次级星芒）
    if (bian_liang_fx.starRiver && shi_ji_xing_shu > 0 && this.dang_qian_zhu_xing_shu > 0) {
      const can_shu_6 = this.cheng_xu_ji.hero
      const zhu_xing_shu = can_shu.quality === 'low' ? Math.min(8, this.dang_qian_zhu_xing_shu) : this.dang_qian_zhu_xing_shu
      tu_xing_2.useProgram(can_shu_6.program)
      tu_xing_2.uniform2f(can_shu_6.uniforms.uResolution, kuan_du, gao_du)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uTime, dong_xiao.phase)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uYaw, can_shu.yawRad)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uPitch, can_shu.pitchRad)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uScale, dong_xiao.cameraScale)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uDepth, bian_liang_fx.depth)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uParticleSize, bian_liang_fx.particleSize)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uKickPulse, dong_xiao.kickPulse)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uIntensity, bian_liang_fx.intensity)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uStarPulse, xing_mai_chong)
      tu_xing_2.uniform1f(can_shu_6.uniforms.uParticleGlow, xing_yun_kai_guan)
      tu_xing_2.bindVertexArray(this.zhu_xing_vao)
      tu_xing_2.drawArraysInstanced(tu_xing_2.TRIANGLE_STRIP, 0, 4, zhu_xing_shu)
      hui_zhi_ci_shu += 1
    }

    // Pass 6：前景虚焦散景星尘（近大远小，高频微光跃动）
    if (bian_liang_fx.starRiver && shi_ji_xing_shu > 0 && this.dang_qian_san_jing_shu > 0) {
      const san_jing_shu =
        can_shu.quality === 'low' || can_shu.adaptiveLevel >= 4
          ? 10
          : can_shu.quality === 'auto'
            ? 24
            : this.dang_qian_san_jing_shu
      const can_shu_5 = this.cheng_xu_ji.bokeh
      tu_xing_2.useProgram(can_shu_5.program)
      tu_xing_2.uniform2f(can_shu_5.uniforms.uResolution, kuan_du, gao_du)
      tu_xing_2.uniform1f(can_shu_5.uniforms.uTime, dong_xiao.phase)
      tu_xing_2.uniform1f(can_shu_5.uniforms.uYaw, can_shu.yawRad)
      tu_xing_2.uniform1f(can_shu_5.uniforms.uPitch, can_shu.pitchRad)
      tu_xing_2.uniform1f(can_shu_5.uniforms.uScale, dong_xiao.cameraScale)
      tu_xing_2.uniform1f(can_shu_5.uniforms.uDepth, bian_liang_fx.depth)
      tu_xing_2.uniform1f(can_shu_5.uniforms.uParticleSize, bian_liang_fx.particleSize)
      tu_xing_2.uniform1f(can_shu_5.uniforms.uSparkleExcite, dong_xiao.sparkleExcite)
      tu_xing_2.uniform1f(can_shu_5.uniforms.uIntensity, bian_liang_fx.intensity)
      tu_xing_2.uniform1f(can_shu_5.uniforms.uStarPulse, xing_mai_chong)
      tu_xing_2.uniform3f(can_shu_5.uniforms.uAccentRgb, dong_xiao.accentRgb[0], dong_xiao.accentRgb[1], dong_xiao.accentRgb[2])
      tu_xing_2.bindVertexArray(this.san_jing_vao)
      tu_xing_2.drawArraysInstanced(tu_xing_2.TRIANGLE_STRIP, 0, 4, Math.min(san_jing_shu, this.dang_qian_san_jing_shu))
      hui_zhi_ci_shu += 1
    }

    // Pass 7：偶发物理流星（高能彗头 + 等离子渐细尾迹）
    if (bian_liang_fx.starRiver && dong_xiao.activeMeteorCount > 0) {
      const can_shu_4 = this.cheng_xu_ji.meteor
      tu_xing_2.bindBuffer(tu_xing_2.ARRAY_BUFFER, this.liu_xing_vbo)
      tu_xing_2.bufferSubData(tu_xing_2.ARRAY_BUFFER, 0, dong_xiao.meteorInstances.subarray(0, dong_xiao.activeMeteorCount * METEOR_INSTANCE_STRIDE))
      tu_xing_2.useProgram(can_shu_4.program)
      tu_xing_2.uniform2f(can_shu_4.uniforms.uResolution, kuan_du, gao_du)
      tu_xing_2.bindVertexArray(this.liu_xing_vao)
      tu_xing_2.drawArraysInstanced(tu_xing_2.TRIANGLE_STRIP, 0, 4, dong_xiao.activeMeteorCount)
      hui_zhi_ci_shu += 1
    }

    // Pass 8：可选 GPU 48 帧历史音域地形
    if (can_shu.visualEffectsEnabled && bian_liang_fx.terrainEnabled) {
      if (can_shu.terrainWriteRow !== this.shang_ci_di_xing_hang) {
        this.shang_ci_di_xing_hang = can_shu.terrainWriteRow
        tu_xing_2.activeTexture(tu_xing_2.TEXTURE0)
        tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, this.di_xing_wen_li)
        tu_xing_2.texSubImage2D(
          tu_xing_2.TEXTURE_2D,
          0,
          0,
          0,
          SPECTRUM_BAND_COUNT,
          TERRAIN_HISTORY_ROWS,
          tu_xing_2.RED,
          tu_xing_2.UNSIGNED_BYTE,
          can_shu.terrainHistory,
        )
      }
      const can_shu_3 = this.cheng_xu_ji.terrain
      tu_xing_2.useProgram(can_shu_3.program)
      tu_xing_2.activeTexture(tu_xing_2.TEXTURE0)
      tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, this.di_xing_wen_li)
      tu_xing_2.uniform1i(can_shu_3.uniforms.uHistoryTex, 0)
      tu_xing_2.uniform1f(can_shu_3.uniforms.uWriteRow, can_shu.terrainWriteRow)
      tu_xing_2.uniform1f(can_shu_3.uniforms.uRows, TERRAIN_HISTORY_ROWS)
      tu_xing_2.uniform1f(can_shu_3.uniforms.uTerrainHeight, bian_liang_fx.terrainHeight)
      tu_xing_2.uniform1f(can_shu_3.uniforms.uTerrainDepth, bian_liang_fx.terrainDepth)
      tu_xing_2.uniform1f(can_shu_3.uniforms.uTerrainOffset, bian_liang_fx.terrainOffset)
      tu_xing_2.uniform3f(can_shu_3.uniforms.uAccentRgb, dong_xiao.accentRgb[0], dong_xiao.accentRgb[1], dong_xiao.accentRgb[2])
      tu_xing_2.bindVertexArray(this.di_xing_vao)
      tu_xing_2.drawArrays(tu_xing_2.LINES, 0, TERRAIN_HISTORY_ROWS * (SPECTRUM_BAND_COUNT - 1) * 2)
      hui_zhi_ci_shu += 1
    }

    // Pass 9：可选底部微光频谱柱
    if (can_shu.visualEffectsEnabled && bian_liang_fx.spectrumEnabled) {
      for (let suo_yin_2 = 0; suo_yin_2 < SPECTRUM_BAND_COUNT; suo_yin_2 += 1) {
        const quan_zhong = suo_yin_2 < 11 ? bian_liang_fx.bassWeight : suo_yin_2 < 25 ? bian_liang_fx.midWeight : bian_liang_fx.trebleWeight
        this.pin_pu_shang_chuan[suo_yin_2] = can_shu.audio.active ? Math.min(1.4, (can_shu.audio.spectrum[suo_yin_2] || 0) * quan_zhong) : 0
      }
      const can_shu_2 = this.cheng_xu_ji.spectrum
      tu_xing_2.useProgram(can_shu_2.program)
      tu_xing_2.uniform1fv(can_shu_2.uniforms['uBands[0]'], this.pin_pu_shang_chuan)
      tu_xing_2.uniform3f(can_shu_2.uniforms.uAccentRgb, dong_xiao.accentRgb[0], dong_xiao.accentRgb[1], dong_xiao.accentRgb[2])
      tu_xing_2.bindVertexArray(this.pin_pu_vao)
      tu_xing_2.drawArraysInstanced(tu_xing_2.TRIANGLE_STRIP, 0, 4, SPECTRUM_BAND_COUNT)
      hui_zhi_ci_shu += 1
    }

    // Pass 10：Selective 多级降采样 Bloom（1/2 → 1/4 → 1/8）
    const bloom_ji_shu =
      bian_liang_fx.particleGlow && bian_liang_fx.bloom > 0.01 && !this.isSoftwareRenderer
        ? Math.min(can_shu.bloomPasses, can_shu.quality === 'low' ? 1 : can_shu.quality === 'auto' ? 2 : 3)
        : 0
    tu_xing_2.disable(tu_xing_2.BLEND)
    tu_xing_2.bindVertexArray(this.kong_vao)

    if (bloom_ji_shu > 0) {
      const yi_0_ping = this.bloom_ping[0]
      if (yi_0_ping) {
        const kuo_zhan_ming = this.cheng_xu_ji.bloomExtract
        tu_xing_2.bindFramebuffer(tu_xing_2.FRAMEBUFFER, yi_0_ping.fbo)
        tu_xing_2.viewport(0, 0, yi_0_ping.width, yi_0_ping.height)
        tu_xing_2.useProgram(kuo_zhan_ming.program)
        tu_xing_2.activeTexture(tu_xing_2.TEXTURE0)
        tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, chang_jing.tex)
        tu_xing_2.uniform1i(kuo_zhan_ming.uniforms.uSceneTex, 0)
        tu_xing_2.uniform2f(kuo_zhan_ming.uniforms.uInvRes, 1 / chang_jing.width, 1 / chang_jing.height)
        tu_xing_2.drawArrays(tu_xing_2.TRIANGLES, 0, 3)
        hui_zhi_ci_shu += 1
      }

      const shi_jiao = this.cheng_xu_ji.bloomBlur
      const fu_zhi = this.cheng_xu_ji.copy
      for (let lv = 0; lv < bloom_ji_shu; lv += 1) {
        const ping = this.bloom_ping[lv]
        const bian_liang_pong = this.bloom_pong[lv]
        if (!ping || !bian_liang_pong) break
        if (lv > 0) {
          const shang_yi = this.bloom_ping[lv - 1]
          if (shang_yi) {
            tu_xing_2.bindFramebuffer(tu_xing_2.FRAMEBUFFER, ping.fbo)
            tu_xing_2.viewport(0, 0, ping.width, ping.height)
            tu_xing_2.useProgram(fu_zhi.program)
            tu_xing_2.activeTexture(tu_xing_2.TEXTURE0)
            tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, shang_yi.tex)
            tu_xing_2.uniform1i(fu_zhi.uniforms.uTex, 0)
            tu_xing_2.drawArrays(tu_xing_2.TRIANGLES, 0, 3)
            hui_zhi_ci_shu += 1
          }
        }
        // 水平模糊 ping -> pong
        tu_xing_2.bindFramebuffer(tu_xing_2.FRAMEBUFFER, bian_liang_pong.fbo)
        tu_xing_2.viewport(0, 0, bian_liang_pong.width, bian_liang_pong.height)
        tu_xing_2.useProgram(shi_jiao.program)
        tu_xing_2.activeTexture(tu_xing_2.TEXTURE0)
        tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, ping.tex)
        tu_xing_2.uniform1i(shi_jiao.uniforms.uTex, 0)
        tu_xing_2.uniform2f(shi_jiao.uniforms.uTexelStep, 1 / ping.width, 0)
        tu_xing_2.drawArrays(tu_xing_2.TRIANGLES, 0, 3)
        // 垂直模糊 pong -> ping
        tu_xing_2.bindFramebuffer(tu_xing_2.FRAMEBUFFER, ping.fbo)
        tu_xing_2.viewport(0, 0, ping.width, ping.height)
        tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, bian_liang_pong.tex)
        tu_xing_2.uniform2f(shi_jiao.uniforms.uTexelStep, 0, 1 / ping.height)
        tu_xing_2.drawArrays(tu_xing_2.TRIANGLES, 0, 3)
        hui_zhi_ci_shu += 2
      }
    }

    // Pass 11：最终屏幕合成（ACES Filmic + 动态歌词阅读保护遮罩 + 抖动防色带）
    {
      const bian_liang_comp = this.cheng_xu_ji.composite
      tu_xing_2.bindFramebuffer(tu_xing_2.FRAMEBUFFER, null)
      tu_xing_2.viewport(0, 0, kuan_du, gao_du)
      tu_xing_2.useProgram(bian_liang_comp.program)
      tu_xing_2.activeTexture(tu_xing_2.TEXTURE0)
      tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, chang_jing.tex)
      tu_xing_2.uniform1i(bian_liang_comp.uniforms.uSceneTex, 0)

      tu_xing_2.activeTexture(tu_xing_2.TEXTURE1)
      tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, (this.bloom_ping[0] ?? chang_jing).tex)
      tu_xing_2.uniform1i(bian_liang_comp.uniforms.uBloom1, 1)

      tu_xing_2.activeTexture(tu_xing_2.TEXTURE2)
      tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, (this.bloom_ping[1] ?? this.bloom_ping[0] ?? chang_jing).tex)
      tu_xing_2.uniform1i(bian_liang_comp.uniforms.uBloom2, 2)

      tu_xing_2.activeTexture(tu_xing_2.TEXTURE3)
      tu_xing_2.bindTexture(tu_xing_2.TEXTURE_2D, (this.bloom_ping[2] ?? this.bloom_ping[0] ?? chang_jing).tex)
      tu_xing_2.uniform1i(bian_liang_comp.uniforms.uBloom3, 3)

      tu_xing_2.uniform1f(bian_liang_comp.uniforms.uBloomEnabled, bloom_ji_shu > 0 ? 1 : 0)
      tu_xing_2.uniform1f(bian_liang_comp.uniforms.uBloomStrength, Math.max(0, Math.min(1.8, bian_liang_fx.bloom * 0.92)))
      tu_xing_2.uniform1f(bian_liang_comp.uniforms.uBloomLevels, bloom_ji_shu)
      tu_xing_2.uniform1f(bian_liang_comp.uniforms.uBackgroundDim, bian_liang_fx.backgroundDim)

      // 唱片模式温柔保护右侧歌词区；纯歌词模式温柔保护中央阅读带
      if (can_shu.viewMode === 'disc') {
        tu_xing_2.uniform4f(bian_liang_comp.uniforms.uReadRect, 0.70, 0.50, 0.28, 0.36)
        tu_xing_2.uniform1f(bian_liang_comp.uniforms.uReadProtect, 0.85)
      } else if (can_shu.lyricDisplayMode === 'single') {
        tu_xing_2.uniform4f(bian_liang_comp.uniforms.uReadRect, 0.50, 0.50, 0.34, 0.20)
        tu_xing_2.uniform1f(bian_liang_comp.uniforms.uReadProtect, 0.88)
      } else {
        tu_xing_2.uniform4f(bian_liang_comp.uniforms.uReadRect, 0.50, 0.50, 0.33, 0.38)
        tu_xing_2.uniform1f(bian_liang_comp.uniforms.uReadProtect, 0.86)
      }

      tu_xing_2.drawArrays(tu_xing_2.TRIANGLES, 0, 3)
      hui_zhi_ci_shu += 1
    }

    tu_xing_2.bindVertexArray(null)
    this.lastDrawCalls = hui_zhi_ci_shu
  }

  dispose() {
    if (this.yi_xiao_hui) return
    this.yi_xiao_hui = true
    const tu_xing = this.gl
    this.xiao_hui_fbo(this.xing_yun_fbo)
    this.xiao_hui_fbo(this.chang_jing_fbo)
    for (let suo_yin = 0; suo_yin < 3; suo_yin += 1) {
      this.xiao_hui_fbo(this.bloom_ping[suo_yin])
      this.xiao_hui_fbo(this.bloom_pong[suo_yin])
    }
    tu_xing.deleteTexture(this.zao_sheng_wen_li)
    tu_xing.deleteTexture(this.di_xing_wen_li)
    tu_xing.deleteBuffer(this.quad_vbo)
    tu_xing.deleteBuffer(this.xing_chen_vbo)
    tu_xing.deleteBuffer(this.zhu_xing_vbo)
    tu_xing.deleteBuffer(this.xing_yun_vbo)
    tu_xing.deleteBuffer(this.san_jing_vbo)
    tu_xing.deleteBuffer(this.liu_xing_vbo)
    tu_xing.deleteBuffer(this.di_xing_vbo)
    tu_xing.deleteBuffer(this.pin_pu_vbo)
    tu_xing.deleteVertexArray(this.kong_vao)
    tu_xing.deleteVertexArray(this.xing_chen_vao)
    tu_xing.deleteVertexArray(this.zhu_xing_vao)
    tu_xing.deleteVertexArray(this.xing_yun_vao)
    tu_xing.deleteVertexArray(this.san_jing_vao)
    tu_xing.deleteVertexArray(this.liu_xing_vao)
    tu_xing.deleteVertexArray(this.di_xing_vao)
    tu_xing.deleteVertexArray(this.pin_pu_vao)
    for (const xin_xi of Object.values(this.cheng_xu_ji)) {
      tu_xing.deleteProgram(xin_xi.program)
    }
  }
}
