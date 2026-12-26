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
    let s = zhong_zi >>> 0
    for (let i = 0; i < biao.length; i += 1) {
      s = (s + 0x6d2b79f5) | 0
      let t = Math.imul(s ^ (s >>> 15), 1 | s)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      biao[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    return biao
  }
  const cai_yang = (biao: Float32Array, zhou_qi: number, u: number, v: number) => {
    const fx = u * zhou_qi
    const fy = v * zhou_qi
    const x0 = Math.floor(fx) % zhou_qi
    const y0 = Math.floor(fy) % zhou_qi
    const x1 = (x0 + 1) % zhou_qi
    const y1 = (y0 + 1) % zhou_qi
    const tx = fx - Math.floor(fx)
    const ty = fy - Math.floor(fy)
    const sx = tx * tx * (3 - 2 * tx)
    const sy = ty * ty * (3 - 2 * ty)
    const v00 = biao[y0 * zhou_qi + x0]
    const v10 = biao[y0 * zhou_qi + x1]
    const v01 = biao[y1 * zhou_qi + x0]
    const v11 = biao[y1 * zhou_qi + x1]
    const vx0 = v00 + (v10 - v00) * sx
    const vx1 = v01 + (v11 - v01) * sx
    return vx0 + (vx1 - vx0) * sy
  }
  const ceng_di = ge_zi(16, 0x13579bdf)
  const ceng_zhong = ge_zi(32, 0x2468ace1)
  const ceng_gao = ge_zi(64, 0x9e3779b9)

  for (let y = 0; y < chi_cun; y += 1) {
    const v = y / chi_cun
    for (let x = 0; x < chi_cun; x += 1) {
      const u = x / chi_cun
      const r_zhi = cai_yang(ceng_di, 16, u, v) * 0.62 + cai_yang(ceng_zhong, 32, u, v) * 0.38
      const g_zhi = cai_yang(ceng_zhong, 32, u, v) * 0.55 + cai_yang(ceng_gao, 64, u, v) * 0.45
      const ji_zhi = (y * chi_cun + x) * 4
      shu_ju[ji_zhi] = Math.round(r_zhi * 255)
      shu_ju[ji_zhi + 1] = Math.round(g_zhi * 255)
      shu_ju[ji_zhi + 2] = Math.round(cai_yang(ceng_gao, 64, u, v) * 255)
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
    const gl = hua_bu.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
      desynchronized: true,
    })
    if (!gl) return null
    try {
      return new CosmicWebGLRenderer(gl)
    } catch (cuo_wu) {
      console.warn('[StarfieldWebGL] 初始化失败，将优雅降级为 2D：', cuo_wu)
      return null
    }
  }

  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl
    let ruan_jian = false
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info')
      if (dbg) {
        const xuan_ran_qi = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        ruan_jian = /swiftshader|llvmpipe|softpipe|warp|microsoft basic render/i.test(xuan_ran_qi)
      }
    } catch {
      ruan_jian = false
    }
    this.isSoftwareRenderer = ruan_jian

    const zhi_chi_fu_dian_fbo = Boolean(gl.getExtension('EXT_color_buffer_float'))
    gl.getExtension('OES_texture_float_linear')
    this.backendMode = zhi_chi_fu_dian_fbo && !ruan_jian ? 'webgl2-hdr' : 'webgl2-ldr'

    const dian_chi_cun_fan_wei = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | number[] | null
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
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad_vbo)
    gl.bufferData(gl.ARRAY_BUFFER, quad_ding_dian, gl.STATIC_DRAW)

    // 1. 海量恒星 VAO/VBO
    this.xing_chen_vao = this.chuang_jian_vao()
    this.xing_chen_vbo = this.chuang_jian_vbo()
    gl.bindVertexArray(this.xing_chen_vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.xing_chen_vbo)
    const xing_bu_chang = STAR_VERTEX_STRIDE * 4
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, xing_bu_chang, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, xing_bu_chang, 12)
    gl.enableVertexAttribArray(2)
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, xing_bu_chang, 24)
    gl.enableVertexAttribArray(3)
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, xing_bu_chang, 28)
    gl.enableVertexAttribArray(4)
    gl.vertexAttribPointer(4, 1, gl.FLOAT, false, xing_bu_chang, 32)
    gl.enableVertexAttribArray(5)
    gl.vertexAttribPointer(5, 1, gl.FLOAT, false, xing_bu_chang, 36)

    // 2. 超亮衍射主星 Instanced VAO
    this.zhu_xing_vao = this.chuang_jian_vao()
    this.zhu_xing_vbo = this.chuang_jian_vbo()
    gl.bindVertexArray(this.zhu_xing_vao)
    this.bang_ding_quad_shu_xing(0)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.zhu_xing_vbo)
    const zhu_bu_chang = HERO_STAR_STRIDE * 4
    this.bang_ding_shi_li_shu_xing(1, 3, zhu_bu_chang, 0)
    this.bang_ding_shi_li_shu_xing(2, 3, zhu_bu_chang, 12)
    this.bang_ding_shi_li_shu_xing(3, 1, zhu_bu_chang, 24)
    this.bang_ding_shi_li_shu_xing(4, 1, zhu_bu_chang, 28)

    // 3. 3D 体积星云尘埃云团 Instanced VAO
    this.xing_yun_vao = this.chuang_jian_vao()
    this.xing_yun_vbo = this.chuang_jian_vbo()
    gl.bindVertexArray(this.xing_yun_vao)
    this.bang_ding_quad_shu_xing(0)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.xing_yun_vbo)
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
    gl.bindVertexArray(this.san_jing_vao)
    this.bang_ding_quad_shu_xing(0)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.san_jing_vbo)
    const san_bu_chang = BOKEH_DUST_STRIDE * 4
    this.bang_ding_shi_li_shu_xing(1, 3, san_bu_chang, 0)
    this.bang_ding_shi_li_shu_xing(2, 3, san_bu_chang, 12)
    this.bang_ding_shi_li_shu_xing(3, 1, san_bu_chang, 24)
    this.bang_ding_shi_li_shu_xing(4, 1, san_bu_chang, 28)

    // 5. 物理流星动态 Instanced VAO
    this.liu_xing_vao = this.chuang_jian_vao()
    this.liu_xing_vbo = this.chuang_jian_vbo()
    gl.bindVertexArray(this.liu_xing_vao)
    this.bang_ding_quad_shu_xing(0)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.liu_xing_vbo)
    gl.bufferData(gl.ARRAY_BUFFER, MAX_METEORS * METEOR_INSTANCE_STRIDE * 4, gl.DYNAMIC_DRAW)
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
    gl.bindVertexArray(this.di_xing_vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.di_xing_vbo)
    gl.bufferData(gl.ARRAY_BUFFER, di_xing_ding_dian, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0)

    // 7. 频谱柱 Instanced VAO
    this.pin_pu_vao = this.chuang_jian_vao()
    this.pin_pu_vbo = this.chuang_jian_vbo()
    const pin_pu_suo_yin = Float32Array.from({ length: SPECTRUM_BAND_COUNT }, (_z, i) => i)
    gl.bindVertexArray(this.pin_pu_vao)
    this.bang_ding_quad_shu_xing(0)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pin_pu_vbo)
    gl.bufferData(gl.ARRAY_BUFFER, pin_pu_suo_yin, gl.STATIC_DRAW)
    this.bang_ding_shi_li_shu_xing(1, 1, 4, 0)
    gl.bindVertexArray(null)

    // 预计算无缝噪声纹理（256×256）
    this.zao_sheng_wen_li = this.chuang_jian_wen_li()
    gl.bindTexture(gl.TEXTURE_2D, this.zao_sheng_wen_li)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, sheng_cheng_wu_feng_zao_sheng(256))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)

    // 32×48 环形历史音域纹理
    this.di_xing_wen_li = this.chuang_jian_wen_li()
    gl.bindTexture(gl.TEXTURE_2D, this.di_xing_wen_li)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      SPECTRUM_BAND_COUNT,
      TERRAIN_HISTORY_ROWS,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      new Uint8Array(SPECTRUM_BAND_COUNT * TERRAIN_HISTORY_ROWS),
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)

    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
  }

  private chuang_jian_vao(): WebGLVertexArrayObject {
    const vao = this.gl.createVertexArray()
    if (!vao) throw new Error('createVertexArray failed')
    return vao
  }

  private chuang_jian_vbo(): WebGLBuffer {
    const vbo = this.gl.createBuffer()
    if (!vbo) throw new Error('createBuffer failed')
    return vbo
  }

  private chuang_jian_wen_li(): WebGLTexture {
    const tex = this.gl.createTexture()
    if (!tex) throw new Error('createTexture failed')
    return tex
  }

  private bang_ding_quad_shu_xing(wei_zhi: number) {
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad_vbo)
    gl.enableVertexAttribArray(wei_zhi)
    gl.vertexAttribPointer(wei_zhi, 2, gl.FLOAT, false, 8, 0)
    gl.vertexAttribDivisor(wei_zhi, 0)
  }

  private bang_ding_shi_li_shu_xing(wei_zhi: number, fen_liang: number, bu_chang: number, pian_yi: number) {
    const gl = this.gl
    gl.enableVertexAttribArray(wei_zhi)
    gl.vertexAttribPointer(wei_zhi, fen_liang, gl.FLOAT, false, bu_chang, pian_yi)
    gl.vertexAttribDivisor(wei_zhi, 1)
  }

  private bian_yi_cheng_xu(ding_dian_yuan: string, pian_yuan_yuan: string, uniform_ming_lie: string[]): ShaderProgramInfo {
    const gl = this.gl
    const bian_yi = (lei_xing: number, yuan_ma: string) => {
      const zhuo_se_qi = gl.createShader(lei_xing)
      if (!zhuo_se_qi) throw new Error('createShader failed')
      gl.shaderSource(zhuo_se_qi, yuan_ma)
      gl.compileShader(zhuo_se_qi)
      if (!gl.getShaderParameter(zhuo_se_qi, gl.COMPILE_STATUS)) {
        const ri_zhi = gl.getShaderInfoLog(zhuo_se_qi) || 'shader compile error'
        gl.deleteShader(zhuo_se_qi)
        throw new Error(ri_zhi)
      }
      return zhuo_se_qi
    }
    const vs = bian_yi(gl.VERTEX_SHADER, ding_dian_yuan)
    const fs = bian_yi(gl.FRAGMENT_SHADER, pian_yuan_yuan)
    const program = gl.createProgram()
    if (!program) {
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      throw new Error('createProgram failed')
    }
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const ri_zhi = gl.getProgramInfoLog(program) || 'program link error'
      gl.deleteProgram(program)
      throw new Error(ri_zhi)
    }
    const uniforms: Record<string, WebGLUniformLocation | null> = {}
    for (const ming of uniform_ming_lie) {
      uniforms[ming] = gl.getUniformLocation(program, ming)
    }
    return { program, uniforms }
  }

  private xiao_hui_fbo(mu_biao: FboTarget | null) {
    if (!mu_biao) return
    this.gl.deleteFramebuffer(mu_biao.fbo)
    this.gl.deleteTexture(mu_biao.tex)
  }

  private chuang_jian_fbo(kuan: number, gao: number, shi_hdr: boolean): FboTarget {
    const gl = this.gl
    const w = Math.max(2, Math.round(kuan))
    const h = Math.max(2, Math.round(gao))
    const tex = this.chuang_jian_wen_li()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    const nei_bu_ge_shi = shi_hdr ? gl.RGBA16F : gl.RGBA8
    const shu_ju_lei_xing = shi_hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE
    gl.texImage2D(gl.TEXTURE_2D, 0, nei_bu_ge_shi, w, h, 0, gl.RGBA, shu_ju_lei_xing, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const fbo = gl.createFramebuffer()
    if (!fbo) {
      gl.deleteTexture(tex)
      throw new Error('createFramebuffer failed')
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    const zhuang_tai = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    if (zhuang_tai !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(fbo)
      gl.deleteTexture(tex)
      if (shi_hdr) {
        // 浮点 FBO 在特定驱动不可用时自动无缝回退至 RGBA8
        return this.chuang_jian_fbo(w, h, false)
      }
      throw new Error(`Framebuffer incomplete: 0x${zhuang_tai.toString(16)}`)
    }
    return { fbo, tex, width: w, height: h }
  }

  private que_bao_fbo_chi_cun(kuan: number, gao: number, hua_zhi: ParticleQuality) {
    const shi_hdr = this.backendMode === 'webgl2-hdr'
    if (!this.chang_jing_fbo || this.chang_jing_fbo.width !== kuan || this.chang_jing_fbo.height !== gao) {
      this.xiao_hui_fbo(this.chang_jing_fbo)
      this.chang_jing_fbo = this.chuang_jian_fbo(kuan, gao, shi_hdr)
      for (let i = 0; i < 3; i += 1) {
        const bi_li = 2 << i
        const bw = Math.max(4, Math.round(kuan / bi_li))
        const bh = Math.max(4, Math.round(gao / bi_li))
        this.xiao_hui_fbo(this.bloom_ping[i])
        this.xiao_hui_fbo(this.bloom_pong[i])
        this.bloom_ping[i] = this.chuang_jian_fbo(bw, bh, shi_hdr)
        this.bloom_pong[i] = this.chuang_jian_fbo(bw, bh, shi_hdr)
      }
    }
    const xing_yun_chu_shu = hua_zhi === 'low' ? 4 : 2
    const nw = Math.max(64, Math.round(kuan / xing_yun_chu_shu))
    const nh = Math.max(64, Math.round(gao / xing_yun_chu_shu))
    if (!this.xing_yun_fbo || this.xing_yun_fbo.width !== nw || this.xing_yun_fbo.height !== nh) {
      this.xiao_hui_fbo(this.xing_yun_fbo)
      this.xing_yun_fbo = this.chuang_jian_fbo(nw, nh, shi_hdr)
      this.shang_ci_xing_yun_shi_ke = -Infinity
    }
  }

  uploadGalaxy(shu_ju: CosmicGalaxyData) {
    if (this.yi_xiao_hui) return
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.xing_chen_vbo)
    gl.bufferData(gl.ARRAY_BUFFER, shu_ju.stars, gl.STATIC_DRAW)
    this.dang_qian_xing_shu_shang_xian = shu_ju.maxStars

    gl.bindBuffer(gl.ARRAY_BUFFER, this.zhu_xing_vbo)
    gl.bufferData(gl.ARRAY_BUFFER, shu_ju.heroStars, gl.STATIC_DRAW)
    this.dang_qian_zhu_xing_shu = shu_ju.heroCount

    gl.bindBuffer(gl.ARRAY_BUFFER, this.xing_yun_vbo)
    gl.bufferData(gl.ARRAY_BUFFER, shu_ju.clouds, gl.STATIC_DRAW)
    this.dang_qian_xing_yun_shu = shu_ju.cloudCount

    gl.bindBuffer(gl.ARRAY_BUFFER, this.san_jing_vbo)
    gl.bufferData(gl.ARRAY_BUFFER, shu_ju.bokeh, gl.STATIC_DRAW)
    this.dang_qian_san_jing_shu = shu_ju.bokehCount

    this.shang_ci_xing_yun_shi_ke = -Infinity
  }

  render(can_shu: CosmicRenderFrameParams) {
    if (this.yi_xiao_hui) return
    const gl = this.gl
    const w = Math.max(2, Math.round(can_shu.width))
    const h = Math.max(2, Math.round(can_shu.height))
    this.que_bao_fbo_chi_cun(w, h, can_shu.quality)
    const chang_jing = this.chang_jing_fbo
    const xing_yun = this.xing_yun_fbo
    if (!chang_jing || !xing_yun) return

    let hui_zhi_ci_shu = 0
    const fx = can_shu.reactiveVisuals
    const motion = can_shu.motion
    const xing_he_kai = fx.starRiver ? 1 : 0
    const xing_yun_kai_guan = fx.particleGlow ? 1 : 0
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
      const p = this.cheng_xu_ji.nebula
      gl.bindFramebuffer(gl.FRAMEBUFFER, xing_yun.fbo)
      gl.viewport(0, 0, xing_yun.width, xing_yun.height)
      gl.disable(gl.BLEND)
      gl.useProgram(p.program)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.zao_sheng_wen_li)
      gl.uniform1i(p.uniforms.uNoiseTex, 0)
      gl.uniform2f(p.uniforms.uResolution, xing_yun.width, xing_yun.height)
      gl.uniform1f(p.uniforms.uTime, motion.phase)
      gl.uniform1f(p.uniforms.uYaw, can_shu.yawRad)
      gl.uniform1f(p.uniforms.uPitch, can_shu.pitchRad)
      gl.uniform3f(p.uniforms.uAccentRgb, motion.accentRgb[0], motion.accentRgb[1], motion.accentRgb[2])
      gl.uniform1f(p.uniforms.uColorTension, fx.colorTension)
      gl.uniform1f(p.uniforms.uNebulaBreath, motion.nebulaBreath)
      gl.uniform1f(p.uniforms.uStarRiver, xing_he_kai)
      gl.bindVertexArray(this.kong_vao)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      hui_zhi_ci_shu += 1
      this.shang_ci_xing_yun_shi_ke = can_shu.nowMs
      this.shang_ci_xing_yun_yaw = can_shu.yawRad
      this.shang_ci_xing_yun_pitch = can_shu.pitchRad
      this.shang_ci_xing_yun_star_river = xing_he_kai
    }

    // Pass 2：主场景 HDR FBO —— 先复制星云基底
    gl.bindFramebuffer(gl.FRAMEBUFFER, chang_jing.fbo)
    gl.viewport(0, 0, chang_jing.width, chang_jing.height)
    gl.disable(gl.BLEND)
    {
      const p = this.cheng_xu_ji.copy
      gl.useProgram(p.program)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, xing_yun.tex)
      gl.uniform1i(p.uniforms.uTex, 0)
      gl.bindVertexArray(this.kong_vao)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      hui_zhi_ci_shu += 1
    }

    gl.enable(gl.BLEND)

    // Pass 3：3D 体积星云与暗尘云团（提供拖拽 3D 视差错动）
    if (fx.starRiver && can_shu.starCount > 0 && this.dang_qian_xing_yun_shu > 0) {
      const p = this.cheng_xu_ji.cloud
      const yun_shu =
        can_shu.quality === 'low' || can_shu.adaptiveLevel >= 3
          ? Math.min(48, this.dang_qian_xing_yun_shu)
          : can_shu.quality === 'auto'
            ? Math.min(84, this.dang_qian_xing_yun_shu)
            : this.dang_qian_xing_yun_shu
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(p.program)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.zao_sheng_wen_li)
      gl.uniform1i(p.uniforms.uNoiseTex, 0)
      gl.uniform2f(p.uniforms.uResolution, w, h)
      gl.uniform1f(p.uniforms.uTime, motion.phase)
      gl.uniform1f(p.uniforms.uYaw, can_shu.yawRad)
      gl.uniform1f(p.uniforms.uPitch, can_shu.pitchRad)
      gl.uniform1f(p.uniforms.uScale, motion.cameraScale)
      gl.uniform1f(p.uniforms.uDepth, fx.depth)
      gl.uniform1f(p.uniforms.uTwist, fx.twist)
      gl.uniform1f(p.uniforms.uScatter, fx.scatter)
      gl.uniform3f(p.uniforms.uAccentRgb, motion.accentRgb[0], motion.accentRgb[1], motion.accentRgb[2])
      gl.uniform1f(p.uniforms.uColorTension, fx.colorTension)
      gl.uniform1f(p.uniforms.uNebulaBreath, motion.nebulaBreath)
      gl.bindVertexArray(this.xing_yun_vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, yun_shu)
      hui_zhi_ci_shu += 1
    }

    // 光学加色混合（恒星、衍射主星、散景、流星、声波）
    gl.blendFunc(gl.ONE, gl.ONE)

    // Pass 4：海量远景微星海 + 对数旋臂银河盘 + 疏散星团（前缀切片保结构！）
    const shi_ji_xing_shu = Math.min(can_shu.starCount, this.dang_qian_xing_shu_shang_xian)
    if (fx.starRiver && shi_ji_xing_shu > 0) {
      const p = this.cheng_xu_ji.stars
      gl.useProgram(p.program)
      gl.uniform2f(p.uniforms.uResolution, w, h)
      gl.uniform1f(p.uniforms.uDpr, can_shu.dpr)
      gl.uniform1f(p.uniforms.uMaxPointSize, this.maxPointSize)
      gl.uniform1f(p.uniforms.uTime, motion.phase)
      gl.uniform1f(p.uniforms.uYaw, can_shu.yawRad)
      gl.uniform1f(p.uniforms.uPitch, can_shu.pitchRad)
      gl.uniform1f(p.uniforms.uScale, motion.cameraScale)
      gl.uniform1f(p.uniforms.uDepth, fx.depth)
      gl.uniform1f(p.uniforms.uParticleSize, fx.particleSize)
      gl.uniform1f(p.uniforms.uTwist, fx.twist)
      gl.uniform1f(p.uniforms.uScatter, fx.scatter)
      gl.uniform1f(p.uniforms.uIntensity, fx.intensity)
      gl.uniform1f(p.uniforms.uColorTension, fx.colorTension)
      gl.uniform3f(p.uniforms.uAccentRgb, motion.accentRgb[0], motion.accentRgb[1], motion.accentRgb[2])
      gl.uniform1f(p.uniforms.uClusterGlow, motion.clusterGlow)
      gl.uniform1f(p.uniforms.uSparkleExcite, motion.sparkleExcite)
      gl.uniform1f(p.uniforms.uKickPulse, motion.kickPulse)
      gl.uniform1f(p.uniforms.uStarPulse, xing_mai_chong)
      gl.uniform4fv(p.uniforms['uWaves[0]'], motion.waveUniforms)
      gl.uniform1f(p.uniforms.uParticleGlow, xing_yun_kai_guan)
      gl.bindVertexArray(this.xing_chen_vao)
      gl.drawArrays(gl.POINTS, 0, shi_ji_xing_shu)
      hui_zhi_ci_shu += 1
    }

    // Pass 5：超亮光学衍射主星（十字/次级星芒）
    if (fx.starRiver && shi_ji_xing_shu > 0 && this.dang_qian_zhu_xing_shu > 0) {
      const p = this.cheng_xu_ji.hero
      const zhu_xing_shu = can_shu.quality === 'low' ? Math.min(8, this.dang_qian_zhu_xing_shu) : this.dang_qian_zhu_xing_shu
      gl.useProgram(p.program)
      gl.uniform2f(p.uniforms.uResolution, w, h)
      gl.uniform1f(p.uniforms.uTime, motion.phase)
      gl.uniform1f(p.uniforms.uYaw, can_shu.yawRad)
      gl.uniform1f(p.uniforms.uPitch, can_shu.pitchRad)
      gl.uniform1f(p.uniforms.uScale, motion.cameraScale)
      gl.uniform1f(p.uniforms.uDepth, fx.depth)
      gl.uniform1f(p.uniforms.uParticleSize, fx.particleSize)
      gl.uniform1f(p.uniforms.uKickPulse, motion.kickPulse)
      gl.uniform1f(p.uniforms.uIntensity, fx.intensity)
      gl.uniform1f(p.uniforms.uStarPulse, xing_mai_chong)
      gl.uniform1f(p.uniforms.uParticleGlow, xing_yun_kai_guan)
      gl.bindVertexArray(this.zhu_xing_vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, zhu_xing_shu)
      hui_zhi_ci_shu += 1
    }

    // Pass 6：前景虚焦散景星尘（近大远小，高频微光跃动）
    if (fx.starRiver && shi_ji_xing_shu > 0 && this.dang_qian_san_jing_shu > 0) {
      const san_jing_shu =
        can_shu.quality === 'low' || can_shu.adaptiveLevel >= 4
          ? 10
          : can_shu.quality === 'auto'
            ? 24
            : this.dang_qian_san_jing_shu
      const p = this.cheng_xu_ji.bokeh
      gl.useProgram(p.program)
      gl.uniform2f(p.uniforms.uResolution, w, h)
      gl.uniform1f(p.uniforms.uTime, motion.phase)
      gl.uniform1f(p.uniforms.uYaw, can_shu.yawRad)
      gl.uniform1f(p.uniforms.uPitch, can_shu.pitchRad)
      gl.uniform1f(p.uniforms.uScale, motion.cameraScale)
      gl.uniform1f(p.uniforms.uDepth, fx.depth)
      gl.uniform1f(p.uniforms.uParticleSize, fx.particleSize)
      gl.uniform1f(p.uniforms.uSparkleExcite, motion.sparkleExcite)
      gl.uniform1f(p.uniforms.uIntensity, fx.intensity)
      gl.uniform1f(p.uniforms.uStarPulse, xing_mai_chong)
      gl.uniform3f(p.uniforms.uAccentRgb, motion.accentRgb[0], motion.accentRgb[1], motion.accentRgb[2])
      gl.bindVertexArray(this.san_jing_vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(san_jing_shu, this.dang_qian_san_jing_shu))
      hui_zhi_ci_shu += 1
    }

    // Pass 7：偶发物理流星（高能彗头 + 等离子渐细尾迹）
    if (fx.starRiver && motion.activeMeteorCount > 0) {
      const p = this.cheng_xu_ji.meteor
      gl.bindBuffer(gl.ARRAY_BUFFER, this.liu_xing_vbo)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, motion.meteorInstances.subarray(0, motion.activeMeteorCount * METEOR_INSTANCE_STRIDE))
      gl.useProgram(p.program)
      gl.uniform2f(p.uniforms.uResolution, w, h)
      gl.bindVertexArray(this.liu_xing_vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, motion.activeMeteorCount)
      hui_zhi_ci_shu += 1
    }

    // Pass 8：可选 GPU 48 帧历史音域地形
    if (can_shu.visualEffectsEnabled && fx.terrainEnabled) {
      if (can_shu.terrainWriteRow !== this.shang_ci_di_xing_hang) {
        this.shang_ci_di_xing_hang = can_shu.terrainWriteRow
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, this.di_xing_wen_li)
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          SPECTRUM_BAND_COUNT,
          TERRAIN_HISTORY_ROWS,
          gl.RED,
          gl.UNSIGNED_BYTE,
          can_shu.terrainHistory,
        )
      }
      const p = this.cheng_xu_ji.terrain
      gl.useProgram(p.program)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.di_xing_wen_li)
      gl.uniform1i(p.uniforms.uHistoryTex, 0)
      gl.uniform1f(p.uniforms.uWriteRow, can_shu.terrainWriteRow)
      gl.uniform1f(p.uniforms.uRows, TERRAIN_HISTORY_ROWS)
      gl.uniform1f(p.uniforms.uTerrainHeight, fx.terrainHeight)
      gl.uniform1f(p.uniforms.uTerrainDepth, fx.terrainDepth)
      gl.uniform1f(p.uniforms.uTerrainOffset, fx.terrainOffset)
      gl.uniform3f(p.uniforms.uAccentRgb, motion.accentRgb[0], motion.accentRgb[1], motion.accentRgb[2])
      gl.bindVertexArray(this.di_xing_vao)
      gl.drawArrays(gl.LINES, 0, TERRAIN_HISTORY_ROWS * (SPECTRUM_BAND_COUNT - 1) * 2)
      hui_zhi_ci_shu += 1
    }

    // Pass 9：可选底部微光频谱柱
    if (can_shu.visualEffectsEnabled && fx.spectrumEnabled) {
      for (let i = 0; i < SPECTRUM_BAND_COUNT; i += 1) {
        const quan_zhong = i < 11 ? fx.bassWeight : i < 25 ? fx.midWeight : fx.trebleWeight
        this.pin_pu_shang_chuan[i] = can_shu.audio.active ? Math.min(1.4, (can_shu.audio.spectrum[i] || 0) * quan_zhong) : 0
      }
      const p = this.cheng_xu_ji.spectrum
      gl.useProgram(p.program)
      gl.uniform1fv(p.uniforms['uBands[0]'], this.pin_pu_shang_chuan)
      gl.uniform3f(p.uniforms.uAccentRgb, motion.accentRgb[0], motion.accentRgb[1], motion.accentRgb[2])
      gl.bindVertexArray(this.pin_pu_vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, SPECTRUM_BAND_COUNT)
      hui_zhi_ci_shu += 1
    }

    // Pass 10：Selective 多级降采样 Bloom（1/2 → 1/4 → 1/8）
    const bloom_ji_shu =
      fx.particleGlow && fx.bloom > 0.01 && !this.isSoftwareRenderer
        ? Math.min(can_shu.bloomPasses, can_shu.quality === 'low' ? 1 : can_shu.quality === 'auto' ? 2 : 3)
        : 0
    gl.disable(gl.BLEND)
    gl.bindVertexArray(this.kong_vao)

    if (bloom_ji_shu > 0) {
      const b0Ping = this.bloom_ping[0]
      if (b0Ping) {
        const ext = this.cheng_xu_ji.bloomExtract
        gl.bindFramebuffer(gl.FRAMEBUFFER, b0Ping.fbo)
        gl.viewport(0, 0, b0Ping.width, b0Ping.height)
        gl.useProgram(ext.program)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, chang_jing.tex)
        gl.uniform1i(ext.uniforms.uSceneTex, 0)
        gl.uniform2f(ext.uniforms.uInvRes, 1 / chang_jing.width, 1 / chang_jing.height)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        hui_zhi_ci_shu += 1
      }

      const blur = this.cheng_xu_ji.bloomBlur
      const copy = this.cheng_xu_ji.copy
      for (let lv = 0; lv < bloom_ji_shu; lv += 1) {
        const ping = this.bloom_ping[lv]
        const pong = this.bloom_pong[lv]
        if (!ping || !pong) break
        if (lv > 0) {
          const prev = this.bloom_ping[lv - 1]
          if (prev) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, ping.fbo)
            gl.viewport(0, 0, ping.width, ping.height)
            gl.useProgram(copy.program)
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D, prev.tex)
            gl.uniform1i(copy.uniforms.uTex, 0)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            hui_zhi_ci_shu += 1
          }
        }
        // 水平模糊 ping -> pong
        gl.bindFramebuffer(gl.FRAMEBUFFER, pong.fbo)
        gl.viewport(0, 0, pong.width, pong.height)
        gl.useProgram(blur.program)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, ping.tex)
        gl.uniform1i(blur.uniforms.uTex, 0)
        gl.uniform2f(blur.uniforms.uTexelStep, 1 / ping.width, 0)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        // 垂直模糊 pong -> ping
        gl.bindFramebuffer(gl.FRAMEBUFFER, ping.fbo)
        gl.viewport(0, 0, ping.width, ping.height)
        gl.bindTexture(gl.TEXTURE_2D, pong.tex)
        gl.uniform2f(blur.uniforms.uTexelStep, 0, 1 / ping.height)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        hui_zhi_ci_shu += 2
      }
    }

    // Pass 11：最终屏幕合成（ACES Filmic + 动态歌词阅读保护遮罩 + 抖动防色带）
    {
      const comp = this.cheng_xu_ji.composite
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, w, h)
      gl.useProgram(comp.program)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, chang_jing.tex)
      gl.uniform1i(comp.uniforms.uSceneTex, 0)

      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, (this.bloom_ping[0] ?? chang_jing).tex)
      gl.uniform1i(comp.uniforms.uBloom1, 1)

      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, (this.bloom_ping[1] ?? this.bloom_ping[0] ?? chang_jing).tex)
      gl.uniform1i(comp.uniforms.uBloom2, 2)

      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_2D, (this.bloom_ping[2] ?? this.bloom_ping[0] ?? chang_jing).tex)
      gl.uniform1i(comp.uniforms.uBloom3, 3)

      gl.uniform1f(comp.uniforms.uBloomEnabled, bloom_ji_shu > 0 ? 1 : 0)
      gl.uniform1f(comp.uniforms.uBloomStrength, Math.max(0, Math.min(1.8, fx.bloom * 0.92)))
      gl.uniform1f(comp.uniforms.uBloomLevels, bloom_ji_shu)
      gl.uniform1f(comp.uniforms.uBackgroundDim, fx.backgroundDim)

      // 唱片模式温柔保护右侧歌词区；纯歌词模式温柔保护中央阅读带
      if (can_shu.viewMode === 'disc') {
        gl.uniform4f(comp.uniforms.uReadRect, 0.70, 0.50, 0.28, 0.36)
        gl.uniform1f(comp.uniforms.uReadProtect, 0.85)
      } else if (can_shu.lyricDisplayMode === 'single') {
        gl.uniform4f(comp.uniforms.uReadRect, 0.50, 0.50, 0.34, 0.20)
        gl.uniform1f(comp.uniforms.uReadProtect, 0.88)
      } else {
        gl.uniform4f(comp.uniforms.uReadRect, 0.50, 0.50, 0.33, 0.38)
        gl.uniform1f(comp.uniforms.uReadProtect, 0.86)
      }

      gl.drawArrays(gl.TRIANGLES, 0, 3)
      hui_zhi_ci_shu += 1
    }

    gl.bindVertexArray(null)
    this.lastDrawCalls = hui_zhi_ci_shu
  }

  dispose() {
    if (this.yi_xiao_hui) return
    this.yi_xiao_hui = true
    const gl = this.gl
    this.xiao_hui_fbo(this.xing_yun_fbo)
    this.xiao_hui_fbo(this.chang_jing_fbo)
    for (let i = 0; i < 3; i += 1) {
      this.xiao_hui_fbo(this.bloom_ping[i])
      this.xiao_hui_fbo(this.bloom_pong[i])
    }
    gl.deleteTexture(this.zao_sheng_wen_li)
    gl.deleteTexture(this.di_xing_wen_li)
    gl.deleteBuffer(this.quad_vbo)
    gl.deleteBuffer(this.xing_chen_vbo)
    gl.deleteBuffer(this.zhu_xing_vbo)
    gl.deleteBuffer(this.xing_yun_vbo)
    gl.deleteBuffer(this.san_jing_vbo)
    gl.deleteBuffer(this.liu_xing_vbo)
    gl.deleteBuffer(this.di_xing_vbo)
    gl.deleteBuffer(this.pin_pu_vbo)
    gl.deleteVertexArray(this.kong_vao)
    gl.deleteVertexArray(this.xing_chen_vao)
    gl.deleteVertexArray(this.zhu_xing_vao)
    gl.deleteVertexArray(this.xing_yun_vao)
    gl.deleteVertexArray(this.san_jing_vao)
    gl.deleteVertexArray(this.liu_xing_vao)
    gl.deleteVertexArray(this.di_xing_vao)
    gl.deleteVertexArray(this.pin_pu_vao)
    for (const info of Object.values(this.cheng_xu_ji)) {
      gl.deleteProgram(info.program)
    }
  }
}
