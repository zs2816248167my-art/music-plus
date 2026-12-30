package cn.toside.music.mobile.vinyl

import android.app.ActivityManager
import android.content.Context
import android.graphics.SurfaceTexture
import android.opengl.EGL14
import android.opengl.EGLConfig
import android.opengl.EGLContext
import android.opengl.EGLDisplay
import android.opengl.EGLSurface
import android.opengl.GLES30
import android.util.Log
import android.view.TextureView
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.flow.collectLatest
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import java.util.concurrent.atomic.AtomicReference
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.roundToInt
import kotlin.math.sin

internal data class CosmicRenderConfig(
    val trackId: String = "",
    val starCount: Int = 0,
    val renderScale: Float = 0.80f,
    val quality: ParticleQuality = ParticleQuality.Auto,
    val playing: Boolean = false,
    val backgroundMotion: Boolean = true,
    val visualEffectsEnabled: Boolean = true,
    val starPulseEnabled: Boolean = true,
    val lockScreen: Boolean = false,
    val accentArgb: Int = 0xFFA8F6FF.toInt(),
    val fx: ReactiveVisuals = ReactiveVisuals(),
    val readRegion: CosmicReadRegion = CosmicReadRegion.PortraitRecord,
)

private class ProgramHandle(val program: Int, uniformNames: Array<String>) {
    private val wei_zhi_biao = HashMap<String, Int>(uniformNames.size * 2)
    init {
        for (name in uniformNames) {
            wei_zhi_biao[name] = GLES30.glGetUniformLocation(program, name)
        }
    }
    operator fun get(name: String): Int = wei_zhi_biao[name] ?: -1
}

private fun zhi_chi_gles3(shang_xia_wen: Context): Boolean {
    val am = shang_xia_wen.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager ?: return false
    return am.deviceConfigurationInfo.reqGlEsVersion >= 0x30000
}

private fun sheng_cheng_wu_feng_zao_sheng(chi_cun: Int = 128): ByteBuffer {
    val huan_cun = ByteBuffer.allocateDirect(chi_cun * chi_cun * 4)
    fun ge_zi(zhou_qi: Int, zhong_zi: Int): FloatArray {
        val biao = FloatArray(zhou_qi * zhou_qi)
        var s = zhong_zi
        for (i in biao.indices) {
            s += 0x6d2b79f5
            var t = (s xor (s ushr 15)) * (1 or s)
            t = (t + ((t xor (t ushr 7)) * (61 or t))) xor t
            biao[i] = (((t xor (t ushr 14)).toLong() and 0xFFFFFFFFL) / 4294967296.0).toFloat()
        }
        return biao
    }
    fun cai_yang(biao: FloatArray, zhou_qi: Int, u: Float, v: Float): Float {
        val fx = u * zhou_qi; val fy = v * zhou_qi
        val x0 = fx.toInt() % zhou_qi; val y0 = fy.toInt() % zhou_qi
        val x1 = (x0 + 1) % zhou_qi; val y1 = (y0 + 1) % zhou_qi
        val tx = fx - fx.toInt(); val ty = fy - fy.toInt()
        val sx = tx * tx * (3f - 2f * tx); val sy = ty * ty * (3f - 2f * ty)
        val v00 = biao[y0 * zhou_qi + x0]; val v10 = biao[y0 * zhou_qi + x1]
        val v01 = biao[y1 * zhou_qi + x0]; val v11 = biao[y1 * zhou_qi + x1]
        val vx0 = v00 + (v10 - v00) * sx; val vx1 = v01 + (v11 - v01) * sx
        return vx0 + (vx1 - vx0) * sy
    }
    val di = ge_zi(16, 0x13579bdf)
    val zhong = ge_zi(32, 0x2468ace1)
    val gao = ge_zi(64, 0x9e3779b9.toInt())
    for (y in 0 until chi_cun) {
        val v = y.toFloat() / chi_cun
        for (x in 0 until chi_cun) {
            val u = x.toFloat() / chi_cun
            val r = ((cai_yang(di, 16, u, v) * 0.62f + cai_yang(zhong, 32, u, v) * 0.38f) * 255f).roundToInt().coerceIn(0, 255)
            val g = ((cai_yang(zhong, 32, u, v) * 0.55f + cai_yang(gao, 64, u, v) * 0.45f) * 255f).roundToInt().coerceIn(0, 255)
            val b = (cai_yang(gao, 64, u, v) * 255f).roundToInt().coerceIn(0, 255)
            huan_cun.put(r.toByte()).put(g.toByte()).put(b.toByte()).put(255.toByte())
        }
    }
    huan_cun.position(0)
    return huan_cun
}

private fun zhuan_float_buffer(shu_zu: FloatArray): FloatBuffer =
    ByteBuffer.allocateDirect(shu_zu.size * 4).order(ByteOrder.nativeOrder()).asFloatBuffer().apply {
        put(shu_zu)
        position(0)
    }

/** 独立 EGL14 + GLES 3.0 渲染线程：预缓存全部 Uniform、零 Compose 60fps 重组、锁屏 30fps 与静止 0fps 休眠。 */
private class CosmicGlThread(
    private val surfaceTexture: SurfaceTexture,
    initialWidth: Int,
    initialHeight: Int,
    private val density: Float,
    private val configRef: AtomicReference<CosmicRenderConfig>,
    private val audioStateRef: AtomicReference<androidx.compose.runtime.State<AudioMotion>>,
    private val dragRef: AtomicReference<LyricStageDrag>,
    private val onFallback: () -> Unit,
) : Thread("MusicPlus-CosmicGL") {

    private val suo = Object()
    private var yi_qing_li = false
    private var xu_shi_fang_texture = false
    @Volatile private var yun_xing = true
    @Volatile private var sheng_yu_qiang_zhi_zhen = 4
    @Volatile private var biao_mian_kuan = max(2, initialWidth)
    @Volatile private var biao_mian_gao = max(2, initialHeight)
    private val egl_chi_cun_huan_cun = IntArray(1)

    private var eglDisplay: EGLDisplay = EGL14.EGL_NO_DISPLAY
    private var eglContext: EGLContext = EGL14.EGL_NO_CONTEXT
    private var eglSurface: EGLSurface = EGL14.EGL_NO_SURFACE

    private var pNebula: ProgramHandle? = null
    private var pCloud: ProgramHandle? = null
    private var pStars: ProgramHandle? = null
    private var pHero: ProgramHandle? = null
    private var pBokeh: ProgramHandle? = null
    private var pMeteor: ProgramHandle? = null
    private var pExtract: ProgramHandle? = null
    private var pBlur: ProgramHandle? = null
    private var pComposite: ProgramHandle? = null

    private var vaoEmpty = 0
    private var vaoStars = 0
    private var vaoHero = 0
    private var vaoCloud = 0
    private var vaoBokeh = 0
    private var vaoMeteor = 0
    private var vboQuad = 0
    private var vboStars = 0
    private var vboHero = 0
    private var vboCloud = 0
    private var vboBokeh = 0
    private var vboMeteor = 0
    private var texNoise = 0

    private var sceneFbo = 0; private var sceneTex = 0; private var sceneW = 0; private var sceneH = 0
    private var bloomPingFbo = 0; private var bloomPingTex = 0; private var bloomW = 0; private var bloomH = 0
    private var bloomPongFbo = 0; private var bloomPongTex = 0

    private var maxPointSize = 32f
    private var uploadedSeed: Int = Int.MIN_VALUE
    private var uploadedStarCap = 0
    private var uploadedHeroCount = 0
    private var uploadedCloudCount = 0
    private var uploadedBokehCount = 0
    private val motionState = CosmicAudioMotionState()
    private val meteorBuf: FloatBuffer = ByteBuffer.allocateDirect(COSMIC_MAX_METEORS * COSMIC_METEOR_STRIDE * 4)
        .order(ByteOrder.nativeOrder()).asFloatBuffer()

    fun resize(w: Int, h: Int) {
        synchronized(suo) {
            biao_mian_kuan = max(2, w)
            biao_mian_gao = max(2, h)
            sheng_yu_qiang_zhi_zhen = max(sheng_yu_qiang_zhi_zhen, 4)
            suo.notifyAll()
        }
    }

    fun wakeUp() {
        synchronized(suo) {
            sheng_yu_qiang_zhi_zhen = max(sheng_yu_qiang_zhi_zhen, 2)
            suo.notifyAll()
        }
    }

    fun requestStop(surface: SurfaceTexture): Boolean = synchronized(suo) {
        if (surface !== surfaceTexture || !isAlive || yi_qing_li) return@synchronized false
        xu_shi_fang_texture = true
        yun_xing = false
        suo.notifyAll()
        true
    }

    override fun run() {
        val hui_tui = try {
            yun_xing && xuan_ran()
        } catch (exception: RuntimeException) {
            Log.e("CosmicStarfield", "GL rendering failed", exception)
            true
        } finally {
            shi_fang_zi_yuan()
        }
        if (hui_tui && yun_xing) onFallback()
    }

    private fun xuan_ran(): Boolean {
        if (!chu_shi_hua_egl() || !chu_shi_hua_gl()) return true
        var shang_ci_na_miao = System.nanoTime()
        var shang_ci_track = ""
        var shang_ci_accent = 0
        var shang_ci_yaw = 999f
        var shang_ci_pitch = 999f

        while (yun_xing) {
            val zhen_kai_shi = System.nanoTime()
            val cfg = configRef.get()
            val dtSec = ((zhen_kai_shi - shang_ci_na_miao) / 1_000_000_000.0).toFloat().coerceIn(0f, 0.05f)
            shang_ci_na_miao = zhen_kai_shi

            if (cfg.trackId != shang_ci_track) {
                shang_ci_track = cfg.trackId
                val seed = cfg.trackId.ifBlank { "music-plus-android-cosmos" }.hashCode()
                val mo_xing = createCosmicGalaxyModel(seed, GPU_STAR_HIGH)
                shang_chuan_xing_xi(mo_xing)
                motionState.setSeed(seed)
                motionState.setTargetAccent(cfg.accentArgb, immediate = (shang_ci_accent == 0))
                shang_ci_accent = cfg.accentArgb
            } else if (cfg.accentArgb != shang_ci_accent) {
                shang_ci_accent = cfg.accentArgb
                motionState.setTargetAccent(cfg.accentArgb, immediate = false)
            }

            val rot = dragRef.get().rotation
            val dragYaw = rot.yaw
            val dragPitch = rot.pitch
            val tuo_zhuai_bian_hua = abs(dragYaw - shang_ci_yaw) > 0.005f || abs(dragPitch - shang_ci_pitch) > 0.005f
            shang_ci_yaw = dragYaw
            shang_ci_pitch = dragPitch

            val audio = if (cfg.starPulseEnabled && cfg.playing) audioStateRef.get().value else AudioMotion()

            motionState.step(
                dtSec = dtSec,
                audio = audio,
                fx = cfg.fx,
                playing = cfg.playing,
                backgroundMotion = cfg.backgroundMotion,
                visualEffectsEnabled = cfg.visualEffectsEnabled,
                starPulseEnabled = cfg.starPulseEnabled,
                meteorsAllowed = !cfg.lockScreen,
            )

            hui_zhi_yi_zhen(cfg, dragYaw, dragPitch)
            if (!EGL14.eglSwapBuffers(eglDisplay, eglSurface)) {
                val err = EGL14.eglGetError()
                if (err == EGL14.EGL_CONTEXT_LOST) return true
            }

            val ke_xiu_mian = (!cfg.playing || !cfg.backgroundMotion || !cfg.visualEffectsEnabled) &&
                !tuo_zhuai_bian_hua && motionState.isSettled()

            var bei_zhong_duan = false
            synchronized(suo) {
                if (yun_xing) {
                    if (sheng_yu_qiang_zhi_zhen > 0) sheng_yu_qiang_zhi_zhen--
                    if (ke_xiu_mian && sheng_yu_qiang_zhi_zhen <= 0) {
                        try { suo.wait() } catch (_: InterruptedException) { bei_zhong_duan = true }
                        shang_ci_na_miao = System.nanoTime()
                    } else {
                        val mu_biao_ms = if (cfg.lockScreen) 33L else 16L
                        val yi_hao_ms = (System.nanoTime() - zhen_kai_shi) / 1_000_000L
                        val sheng_yu = mu_biao_ms - yi_hao_ms
                        if (sheng_yu > 1L) {
                            try { suo.wait(sheng_yu) } catch (_: InterruptedException) { bei_zhong_duan = true }
                        }
                    }
                }
            }
            if (bei_zhong_duan) break
        }
        return false
    }

    private fun chu_shi_hua_egl(): Boolean {
        eglDisplay = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY)
        if (eglDisplay === EGL14.EGL_NO_DISPLAY) return false
        val ban_ben = IntArray(2)
        if (!EGL14.eglInitialize(eglDisplay, ban_ben, 0, ban_ben, 1)) return false
        val pei_zhi_shu_xing = intArrayOf(
            EGL14.EGL_RED_SIZE, 8,
            EGL14.EGL_GREEN_SIZE, 8,
            EGL14.EGL_BLUE_SIZE, 8,
            EGL14.EGL_ALPHA_SIZE, 8,
            EGL14.EGL_RENDERABLE_TYPE, 0x0040,
            EGL14.EGL_NONE,
        )
        val pei_zhi = arrayOfNulls<EGLConfig>(1)
        val shu = IntArray(1)
        if (!EGL14.eglChooseConfig(eglDisplay, pei_zhi_shu_xing, 0, pei_zhi, 0, 1, shu, 0) || shu[0] <= 0 || pei_zhi[0] == null) {
            return false
        }
        val shang_xia_wen_shu_xing = intArrayOf(EGL14.EGL_CONTEXT_CLIENT_VERSION, 3, EGL14.EGL_NONE)
        eglContext = EGL14.eglCreateContext(eglDisplay, pei_zhi[0], EGL14.EGL_NO_CONTEXT, shang_xia_wen_shu_xing, 0)
        if (eglContext === EGL14.EGL_NO_CONTEXT) return false
        eglSurface = EGL14.eglCreateWindowSurface(eglDisplay, pei_zhi[0], surfaceTexture, intArrayOf(EGL14.EGL_NONE), 0)
        if (eglSurface === EGL14.EGL_NO_SURFACE) return false
        return EGL14.eglMakeCurrent(eglDisplay, eglSurface, eglSurface, eglContext)
    }

    private fun bian_yi_cheng_xu(vsSrc: String, fsSrc: String, uniforms: Array<String>): ProgramHandle? {
        fun bian_yi(type: Int, src: String): Int {
            val s = GLES30.glCreateShader(type)
            GLES30.glShaderSource(s, src)
            GLES30.glCompileShader(s)
            val status = IntArray(1)
            GLES30.glGetShaderiv(s, GLES30.GL_COMPILE_STATUS, status, 0)
            if (status[0] == 0) {
                Log.w("CosmicGL", "Shader compile failed: ${GLES30.glGetShaderInfoLog(s)}")
                GLES30.glDeleteShader(s)
                return 0
            }
            return s
        }
        val vs = bian_yi(GLES30.GL_VERTEX_SHADER, vsSrc)
        val fs = bian_yi(GLES30.GL_FRAGMENT_SHADER, fsSrc)
        if (vs == 0 || fs == 0) {
            if (vs != 0) GLES30.glDeleteShader(vs)
            if (fs != 0) GLES30.glDeleteShader(fs)
            return null
        }
        val prog = GLES30.glCreateProgram()
        GLES30.glAttachShader(prog, vs)
        GLES30.glAttachShader(prog, fs)
        GLES30.glLinkProgram(prog)
        GLES30.glDeleteShader(vs)
        GLES30.glDeleteShader(fs)
        val status = IntArray(1)
        GLES30.glGetProgramiv(prog, GLES30.GL_LINK_STATUS, status, 0)
        if (status[0] == 0) {
            Log.w("CosmicGL", "Program link failed: ${GLES30.glGetProgramInfoLog(prog)}")
            GLES30.glDeleteProgram(prog)
            return null
        }
        return ProgramHandle(prog, uniforms)
    }

    private fun chu_shi_hua_gl(): Boolean {
        pNebula = bian_yi_cheng_xu(CosmicStarfieldShaders.FULLSCREEN_VERT, CosmicStarfieldShaders.NEBULA_FRAG, arrayOf(
            "uNoiseTex", "uResolution", "uTime", "uYaw", "uPitch", "uAccentRgb", "uColorTension", "uNebulaBreath", "uStarRiver",
        ))
        pCloud = bian_yi_cheng_xu(CosmicStarfieldShaders.CLOUD_VERT, CosmicStarfieldShaders.CLOUD_FRAG, arrayOf(
            "uNoiseTex", "uResolution", "uTime", "uYaw", "uPitch", "uScale", "uDepth", "uTwist", "uScatter", "uAccentRgb", "uColorTension", "uNebulaBreath",
        ))
        pStars = bian_yi_cheng_xu(CosmicStarfieldShaders.STARS_VERT, CosmicStarfieldShaders.STARS_FRAG, arrayOf(
            "uResolution", "uDensity", "uMaxPointSize", "uTime", "uYaw", "uPitch", "uScale", "uDepth", "uParticleSize",
            "uTwist", "uScatter", "uIntensity", "uColorTension", "uAccentRgb", "uClusterGlow", "uSparkleExcite",
            "uKickPulse", "uStarPulse", "uWaves[0]", "uParticleGlow",
        ))
        pHero = bian_yi_cheng_xu(CosmicStarfieldShaders.HERO_STARS_VERT, CosmicStarfieldShaders.HERO_STARS_FRAG, arrayOf(
            "uResolution", "uTime", "uYaw", "uPitch", "uScale", "uDepth", "uParticleSize", "uKickPulse", "uIntensity", "uStarPulse", "uParticleGlow",
        ))
        pBokeh = bian_yi_cheng_xu(CosmicStarfieldShaders.BOKEH_VERT, CosmicStarfieldShaders.BOKEH_FRAG, arrayOf(
            "uResolution", "uTime", "uYaw", "uPitch", "uScale", "uDepth", "uParticleSize", "uSparkleExcite", "uIntensity", "uStarPulse", "uAccentRgb",
        ))
        pMeteor = bian_yi_cheng_xu(CosmicStarfieldShaders.METEOR_VERT, CosmicStarfieldShaders.METEOR_FRAG, arrayOf("uResolution"))
        pExtract = bian_yi_cheng_xu(CosmicStarfieldShaders.FULLSCREEN_VERT, CosmicStarfieldShaders.BLOOM_EXTRACT_FRAG, arrayOf("uSceneTex", "uInvRes"))
        pBlur = bian_yi_cheng_xu(CosmicStarfieldShaders.FULLSCREEN_VERT, CosmicStarfieldShaders.BLOOM_BLUR_FRAG, arrayOf("uTex", "uTexelStep"))
        pComposite = bian_yi_cheng_xu(CosmicStarfieldShaders.FULLSCREEN_VERT, CosmicStarfieldShaders.COMPOSITE_FRAG, arrayOf(
            "uSceneTex", "uBloomTex", "uBloomEnabled", "uBloomStrength", "uBackgroundDim", "uReadRect", "uReadProtect",
        ))
        if (listOf(pNebula, pCloud, pStars, pHero, pBokeh, pMeteor, pExtract, pBlur, pComposite).any { it == null }) {
            return false
        }

        val range = FloatArray(2)
        GLES30.glGetFloatv(GLES30.GL_ALIASED_POINT_SIZE_RANGE, range, 0)
        maxPointSize = range[1].coerceIn(8f, 64f)

        val vaos = IntArray(6)
        GLES30.glGenVertexArrays(6, vaos, 0)
        vaoEmpty = vaos[0]; vaoStars = vaos[1]; vaoHero = vaos[2]; vaoCloud = vaos[3]; vaoBokeh = vaos[4]; vaoMeteor = vaos[5]
        val vbos = IntArray(6)
        GLES30.glGenBuffers(6, vbos, 0)
        vboQuad = vbos[0]; vboStars = vbos[1]; vboHero = vbos[2]; vboCloud = vbos[3]; vboBokeh = vbos[4]; vboMeteor = vbos[5]

        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboQuad)
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, 32, zhuan_float_buffer(floatArrayOf(-1f, -1f, 1f, -1f, -1f, 1f, 1f, 1f)), GLES30.GL_STATIC_DRAW)

        GLES30.glBindVertexArray(vaoStars)
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboStars)
        val sStride = COSMIC_STAR_STRIDE * 4
        GLES30.glEnableVertexAttribArray(0); GLES30.glVertexAttribPointer(0, 3, GLES30.GL_FLOAT, false, sStride, 0)
        GLES30.glEnableVertexAttribArray(1); GLES30.glVertexAttribPointer(1, 3, GLES30.GL_FLOAT, false, sStride, 12)
        GLES30.glEnableVertexAttribArray(2); GLES30.glVertexAttribPointer(2, 1, GLES30.GL_FLOAT, false, sStride, 24)
        GLES30.glEnableVertexAttribArray(3); GLES30.glVertexAttribPointer(3, 1, GLES30.GL_FLOAT, false, sStride, 28)
        GLES30.glEnableVertexAttribArray(4); GLES30.glVertexAttribPointer(4, 1, GLES30.GL_FLOAT, false, sStride, 32)
        GLES30.glEnableVertexAttribArray(5); GLES30.glVertexAttribPointer(5, 1, GLES30.GL_FLOAT, false, sStride, 36)

        fun bindQuadAttr() {
            GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboQuad)
            GLES30.glEnableVertexAttribArray(0)
            GLES30.glVertexAttribPointer(0, 2, GLES30.GL_FLOAT, false, 8, 0)
            GLES30.glVertexAttribDivisor(0, 0)
        }
        fun instAttr(loc: Int, size: Int, stride: Int, offset: Int) {
            GLES30.glEnableVertexAttribArray(loc)
            GLES30.glVertexAttribPointer(loc, size, GLES30.GL_FLOAT, false, stride, offset)
            GLES30.glVertexAttribDivisor(loc, 1)
        }

        GLES30.glBindVertexArray(vaoHero); bindQuadAttr()
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboHero)
        instAttr(1, 3, COSMIC_HERO_STRIDE * 4, 0)
        instAttr(2, 3, COSMIC_HERO_STRIDE * 4, 12)
        instAttr(3, 1, COSMIC_HERO_STRIDE * 4, 24)
        instAttr(4, 1, COSMIC_HERO_STRIDE * 4, 28)

        GLES30.glBindVertexArray(vaoCloud); bindQuadAttr()
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboCloud)
        instAttr(1, 3, COSMIC_CLOUD_STRIDE * 4, 0)
        instAttr(2, 3, COSMIC_CLOUD_STRIDE * 4, 12)
        instAttr(3, 1, COSMIC_CLOUD_STRIDE * 4, 24)
        instAttr(4, 1, COSMIC_CLOUD_STRIDE * 4, 28)
        instAttr(5, 1, COSMIC_CLOUD_STRIDE * 4, 32)
        instAttr(6, 1, COSMIC_CLOUD_STRIDE * 4, 36)

        GLES30.glBindVertexArray(vaoBokeh); bindQuadAttr()
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboBokeh)
        instAttr(1, 3, COSMIC_BOKEH_STRIDE * 4, 0)
        instAttr(2, 3, COSMIC_BOKEH_STRIDE * 4, 12)
        instAttr(3, 1, COSMIC_BOKEH_STRIDE * 4, 24)
        instAttr(4, 1, COSMIC_BOKEH_STRIDE * 4, 28)

        GLES30.glBindVertexArray(vaoMeteor); bindQuadAttr()
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboMeteor)
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, COSMIC_MAX_METEORS * COSMIC_METEOR_STRIDE * 4, null, GLES30.GL_DYNAMIC_DRAW)
        instAttr(1, 4, COSMIC_METEOR_STRIDE * 4, 0)
        instAttr(2, 4, COSMIC_METEOR_STRIDE * 4, 16)
        GLES30.glBindVertexArray(0)

        val texs = IntArray(1)
        GLES30.glGenTextures(1, texs, 0)
        texNoise = texs[0]
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, texNoise)
        GLES30.glTexImage2D(GLES30.GL_TEXTURE_2D, 0, GLES30.GL_RGBA, 128, 128, 0, GLES30.GL_RGBA, GLES30.GL_UNSIGNED_BYTE, sheng_cheng_wu_feng_zao_sheng(128))
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MIN_FILTER, GLES30.GL_LINEAR)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAG_FILTER, GLES30.GL_LINEAR)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_S, GLES30.GL_REPEAT)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_T, GLES30.GL_REPEAT)

        GLES30.glDisable(GLES30.GL_DEPTH_TEST)
        GLES30.glDisable(GLES30.GL_CULL_FACE)
        return true
    }

    private fun shang_chuan_xing_xi(model: CosmicGalaxyModel) {
        if (model.seed == uploadedSeed) return
        uploadedSeed = model.seed
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboStars)
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, model.stars.size * 4, zhuan_float_buffer(model.stars), GLES30.GL_STATIC_DRAW)
        uploadedStarCap = model.maxStars

        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboHero)
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, model.heroStars.size * 4, zhuan_float_buffer(model.heroStars), GLES30.GL_STATIC_DRAW)
        uploadedHeroCount = model.heroCount

        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboCloud)
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, model.clouds.size * 4, zhuan_float_buffer(model.clouds), GLES30.GL_STATIC_DRAW)
        uploadedCloudCount = model.cloudCount

        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboBokeh)
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, model.bokeh.size * 4, zhuan_float_buffer(model.bokeh), GLES30.GL_STATIC_DRAW)
        uploadedBokehCount = model.bokehCount
    }

    private fun que_bao_fbo(w: Int, h: Int) {
        if (sceneFbo != 0 && sceneW == w && sceneH == h) return
        xiao_hui_fbo()
        fun makeFbo(fw: Int, fh: Int): Pair<Int, Int> {
            val f = IntArray(1); val t = IntArray(1)
            GLES30.glGenFramebuffers(1, f, 0); GLES30.glGenTextures(1, t, 0)
            GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, t[0])
            GLES30.glTexImage2D(GLES30.GL_TEXTURE_2D, 0, GLES30.GL_RGBA8, fw, fh, 0, GLES30.GL_RGBA, GLES30.GL_UNSIGNED_BYTE, null)
            GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MIN_FILTER, GLES30.GL_LINEAR)
            GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAG_FILTER, GLES30.GL_LINEAR)
            GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_S, GLES30.GL_CLAMP_TO_EDGE)
            GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_T, GLES30.GL_CLAMP_TO_EDGE)
            GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, f[0])
            GLES30.glFramebufferTexture2D(GLES30.GL_FRAMEBUFFER, GLES30.GL_COLOR_ATTACHMENT0, GLES30.GL_TEXTURE_2D, t[0], 0)
            GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, 0)
            return f[0] to t[0]
        }
        val (sf, st) = makeFbo(w, h)
        sceneFbo = sf; sceneTex = st; sceneW = w; sceneH = h
        bloomW = max(16, w / 4); bloomH = max(16, h / 4)
        val (bf1, bt1) = makeFbo(bloomW, bloomH)
        val (bf2, bt2) = makeFbo(bloomW, bloomH)
        bloomPingFbo = bf1; bloomPingTex = bt1
        bloomPongFbo = bf2; bloomPongTex = bt2
    }

    private fun xiao_hui_fbo() {
        val fbos = intArrayOf(sceneFbo, bloomPingFbo, bloomPongFbo).filter { it != 0 }.toIntArray()
        val texs = intArrayOf(sceneTex, bloomPingTex, bloomPongTex).filter { it != 0 }.toIntArray()
        if (fbos.isNotEmpty()) GLES30.glDeleteFramebuffers(fbos.size, fbos, 0)
        if (texs.isNotEmpty()) GLES30.glDeleteTextures(texs.size, texs, 0)
        sceneFbo = 0; sceneTex = 0; bloomPingFbo = 0; bloomPingTex = 0; bloomPongFbo = 0; bloomPongTex = 0
    }

    private fun hui_zhi_yi_zhen(cfg: CosmicRenderConfig, dragYaw: Float, dragPitch: Float) {
        val neb = pNebula ?: return
        val cld = pCloud ?: return
        val str = pStars ?: return
        val hro = pHero ?: return
        val bkh = pBokeh ?: return
        val mtr = pMeteor ?: return
        val ext = pExtract ?: return
        val blr = pBlur ?: return
        val cmp = pComposite ?: return

        // 实时向 EGL 查询真实物理 Surface 尺寸，避免首次布局与尺寸变更过渡期出现半截黑屏。
        EGL14.eglQuerySurface(eglDisplay, eglSurface, EGL14.EGL_WIDTH, egl_chi_cun_huan_cun, 0)
        val queryW = egl_chi_cun_huan_cun[0]
        EGL14.eglQuerySurface(eglDisplay, eglSurface, EGL14.EGL_HEIGHT, egl_chi_cun_huan_cun, 0)
        val queryH = egl_chi_cun_huan_cun[0]
        val surfW = if (queryW > 1) queryW else biao_mian_kuan
        val surfH = if (queryH > 1) queryH else biao_mian_gao
        val rw = max(64, (surfW * cfg.renderScale).roundToInt())
        val rh = max(64, (surfH * cfg.renderScale).roundToInt())
        que_bao_fbo(rw, rh)

        val fx = cfg.fx
        val m = motionState
        val xing_he = if (fx.starRiver) 1f else 0f
        val xing_yun_kai = if (fx.particleGlow) 1f else 0f
        val mai_chong = if (cfg.starPulseEnabled && cfg.visualEffectsEnabled) 1f else 0f
        val yawRad = (((dragYaw + m.cameraYaw) * Math.PI / 180.0) +
            if (cfg.visualEffectsEnabled && cfg.backgroundMotion) sin(m.phase * 0.028) * 0.045 else 0.0).toFloat()
        val pitchRad = (((dragPitch + m.cameraPitch) * Math.PI / 180.0) +
            if (cfg.visualEffectsEnabled && cfg.backgroundMotion) sin(m.phase * 0.021) * 0.026 else 0.0).toFloat()

        // Pass 1：主场景 FBO —— 深空暗尘银河基底
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, sceneFbo)
        GLES30.glViewport(0, 0, rw, rh)
        GLES30.glDisable(GLES30.GL_BLEND)
        GLES30.glUseProgram(neb.program)
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, texNoise)
        GLES30.glUniform1i(neb["uNoiseTex"], 0)
        GLES30.glUniform2f(neb["uResolution"], rw.toFloat(), rh.toFloat())
        GLES30.glUniform1f(neb["uTime"], m.phase)
        GLES30.glUniform1f(neb["uYaw"], yawRad)
        GLES30.glUniform1f(neb["uPitch"], pitchRad)
        GLES30.glUniform3f(neb["uAccentRgb"], m.accentRgb[0], m.accentRgb[1], m.accentRgb[2])
        GLES30.glUniform1f(neb["uColorTension"], fx.colorTension)
        GLES30.glUniform1f(neb["uNebulaBreath"], m.nebulaBreath)
        GLES30.glUniform1f(neb["uStarRiver"], xing_he)
        GLES30.glBindVertexArray(vaoEmpty)
        GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3)

        val shi_ji_xing = minOf(cfg.starCount, uploadedStarCap)
        GLES30.glEnable(GLES30.GL_BLEND)

        // Pass 2：3D 星云与暗尘云团
        if (fx.starRiver && shi_ji_xing > 0 && uploadedCloudCount > 0) {
            val yun_shu = if (cfg.quality == ParticleQuality.Low || cfg.lockScreen) 32 else uploadedCloudCount
            GLES30.glBlendFunc(GLES30.GL_SRC_ALPHA, GLES30.GL_ONE_MINUS_SRC_ALPHA)
            GLES30.glUseProgram(cld.program)
            GLES30.glActiveTexture(GLES30.GL_TEXTURE0)
            GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, texNoise)
            GLES30.glUniform1i(cld["uNoiseTex"], 0)
            GLES30.glUniform2f(cld["uResolution"], rw.toFloat(), rh.toFloat())
            GLES30.glUniform1f(cld["uTime"], m.phase)
            GLES30.glUniform1f(cld["uYaw"], yawRad)
            GLES30.glUniform1f(cld["uPitch"], pitchRad)
            GLES30.glUniform1f(cld["uScale"], m.cameraScale)
            GLES30.glUniform1f(cld["uDepth"], fx.depth)
            GLES30.glUniform1f(cld["uTwist"], fx.twist)
            GLES30.glUniform1f(cld["uScatter"], fx.scatter)
            GLES30.glUniform3f(cld["uAccentRgb"], m.accentRgb[0], m.accentRgb[1], m.accentRgb[2])
            GLES30.glUniform1f(cld["uColorTension"], fx.colorTension)
            GLES30.glUniform1f(cld["uNebulaBreath"], m.nebulaBreath)
            GLES30.glBindVertexArray(vaoCloud)
            GLES30.glDrawArraysInstanced(GLES30.GL_TRIANGLE_STRIP, 0, 4, minOf(yun_shu, uploadedCloudCount))
        }

        // 光学加色混合
        GLES30.glBlendFunc(GLES30.GL_ONE, GLES30.GL_ONE)

        // Pass 3：海量远景星海 + 斜向银河 + 疏散星协
        if (fx.starRiver && shi_ji_xing > 0) {
            GLES30.glUseProgram(str.program)
            GLES30.glUniform2f(str["uResolution"], rw.toFloat(), rh.toFloat())
            GLES30.glUniform1f(str["uDensity"], density * cfg.renderScale)
            GLES30.glUniform1f(str["uMaxPointSize"], maxPointSize)
            GLES30.glUniform1f(str["uTime"], m.phase)
            GLES30.glUniform1f(str["uYaw"], yawRad)
            GLES30.glUniform1f(str["uPitch"], pitchRad)
            GLES30.glUniform1f(str["uScale"], m.cameraScale)
            GLES30.glUniform1f(str["uDepth"], fx.depth)
            GLES30.glUniform1f(str["uParticleSize"], fx.particleSize)
            GLES30.glUniform1f(str["uTwist"], fx.twist)
            GLES30.glUniform1f(str["uScatter"], fx.scatter)
            GLES30.glUniform1f(str["uIntensity"], fx.intensity)
            GLES30.glUniform1f(str["uColorTension"], fx.colorTension)
            GLES30.glUniform3f(str["uAccentRgb"], m.accentRgb[0], m.accentRgb[1], m.accentRgb[2])
            GLES30.glUniform1f(str["uClusterGlow"], m.clusterGlow)
            GLES30.glUniform1f(str["uSparkleExcite"], m.sparkleExcite)
            GLES30.glUniform1f(str["uKickPulse"], m.kickPulse)
            GLES30.glUniform1f(str["uStarPulse"], mai_chong)
            GLES30.glUniform4fv(str["uWaves[0]"], COSMIC_MAX_WAVES, m.waveUniforms, 0)
            GLES30.glUniform1f(str["uParticleGlow"], xing_yun_kai)
            GLES30.glBindVertexArray(vaoStars)
            GLES30.glDrawArrays(GLES30.GL_POINTS, 0, shi_ji_xing)
        }

        // Pass 4：12 颗光学衍射主星
        if (fx.starRiver && shi_ji_xing > 0 && uploadedHeroCount > 0) {
            val zhu_shu = if (cfg.quality == ParticleQuality.Low) 6 else uploadedHeroCount
            GLES30.glUseProgram(hro.program)
            GLES30.glUniform2f(hro["uResolution"], rw.toFloat(), rh.toFloat())
            GLES30.glUniform1f(hro["uTime"], m.phase)
            GLES30.glUniform1f(hro["uYaw"], yawRad)
            GLES30.glUniform1f(hro["uPitch"], pitchRad)
            GLES30.glUniform1f(hro["uScale"], m.cameraScale)
            GLES30.glUniform1f(hro["uDepth"], fx.depth)
            GLES30.glUniform1f(hro["uParticleSize"], fx.particleSize)
            GLES30.glUniform1f(hro["uKickPulse"], m.kickPulse)
            GLES30.glUniform1f(hro["uIntensity"], fx.intensity)
            GLES30.glUniform1f(hro["uStarPulse"], mai_chong)
            GLES30.glUniform1f(hro["uParticleGlow"], xing_yun_kai)
            GLES30.glBindVertexArray(vaoHero)
            GLES30.glDrawArraysInstanced(GLES30.GL_TRIANGLE_STRIP, 0, 4, minOf(zhu_shu, uploadedHeroCount))
        }

        // Pass 5：前景晶莹微尘
        if (fx.starRiver && shi_ji_xing > 0 && uploadedBokehCount > 0 && !cfg.lockScreen) {
            val dustCount = if (cfg.quality == ParticleQuality.Low) 10 else uploadedBokehCount
            GLES30.glUseProgram(bkh.program)
            GLES30.glUniform2f(bkh["uResolution"], rw.toFloat(), rh.toFloat())
            GLES30.glUniform1f(bkh["uTime"], m.phase)
            GLES30.glUniform1f(bkh["uYaw"], yawRad)
            GLES30.glUniform1f(bkh["uPitch"], pitchRad)
            GLES30.glUniform1f(bkh["uScale"], m.cameraScale)
            GLES30.glUniform1f(bkh["uDepth"], fx.depth)
            GLES30.glUniform1f(bkh["uParticleSize"], fx.particleSize)
            GLES30.glUniform1f(bkh["uSparkleExcite"], m.sparkleExcite)
            GLES30.glUniform1f(bkh["uIntensity"], fx.intensity)
            GLES30.glUniform1f(bkh["uStarPulse"], mai_chong)
            GLES30.glUniform3f(bkh["uAccentRgb"], m.accentRgb[0], m.accentRgb[1], m.accentRgb[2])
            GLES30.glBindVertexArray(vaoBokeh)
            GLES30.glDrawArraysInstanced(GLES30.GL_TRIANGLE_STRIP, 0, 4, minOf(dustCount, uploadedBokehCount))
        }

        // Pass 6：偶发物理流星
        if (fx.starRiver && m.activeMeteorCount > 0) {
            meteorBuf.clear()
            meteorBuf.put(m.meteorInstances, 0, m.activeMeteorCount * COSMIC_METEOR_STRIDE)
            meteorBuf.position(0)
            GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vboMeteor)
            GLES30.glBufferSubData(GLES30.GL_ARRAY_BUFFER, 0, m.activeMeteorCount * COSMIC_METEOR_STRIDE * 4, meteorBuf)
            GLES30.glUseProgram(mtr.program)
            GLES30.glUniform2f(mtr["uResolution"], rw.toFloat(), rh.toFloat())
            GLES30.glBindVertexArray(vaoMeteor)
            GLES30.glDrawArraysInstanced(GLES30.GL_TRIANGLE_STRIP, 0, 4, m.activeMeteorCount)
        }

        // Pass 7：移动端 1/4 分辨率轻量物理 Bloom
        val bloomOn = fx.particleGlow && fx.bloom > 0.01f && !cfg.lockScreen
        GLES30.glDisable(GLES30.GL_BLEND)
        GLES30.glBindVertexArray(vaoEmpty)
        if (bloomOn) {
            GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, bloomPingFbo)
            GLES30.glViewport(0, 0, bloomW, bloomH)
            GLES30.glUseProgram(ext.program)
            GLES30.glActiveTexture(GLES30.GL_TEXTURE0)
            GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, sceneTex)
            GLES30.glUniform1i(ext["uSceneTex"], 0)
            GLES30.glUniform2f(ext["uInvRes"], 1f / rw, 1f / rh)
            GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3)

            GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, bloomPongFbo)
            GLES30.glUseProgram(blr.program)
            GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, bloomPingTex)
            GLES30.glUniform1i(blr["uTex"], 0)
            GLES30.glUniform2f(blr["uTexelStep"], 1f / bloomW, 0f)
            GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3)

            GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, bloomPingFbo)
            GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, bloomPongTex)
            GLES30.glUniform2f(blr["uTexelStep"], 0f, 1f / bloomH)
            GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3)
        }

        // Pass 8：最终屏幕合成（ACES Filmic + 歌词阅读保护区 + 防色带抖动）
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, 0)
        GLES30.glViewport(0, 0, surfW, surfH)
        GLES30.glUseProgram(cmp.program)
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, sceneTex)
        GLES30.glUniform1i(cmp["uSceneTex"], 0)
        GLES30.glActiveTexture(GLES30.GL_TEXTURE1)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, if (bloomOn) bloomPingTex else sceneTex)
        GLES30.glUniform1i(cmp["uBloomTex"], 1)
        GLES30.glUniform1f(cmp["uBloomEnabled"], if (bloomOn) 1f else 0f)
        GLES30.glUniform1f(cmp["uBloomStrength"], fx.bloom.coerceIn(0f, 1.6f))
        GLES30.glUniform1f(cmp["uBackgroundDim"], fx.backgroundDim)
        val rectLoc = cmp["uReadRect"]
        when (cfg.readRegion) {
            CosmicReadRegion.LandscapeRecord -> GLES30.glUniform4f(rectLoc, 0.70f, 0.52f, 0.28f, 0.36f)
            CosmicReadRegion.FullLyricsSingle -> GLES30.glUniform4f(rectLoc, 0.50f, 0.50f, 0.38f, 0.20f)
            CosmicReadRegion.FullLyricsMultiple -> GLES30.glUniform4f(rectLoc, 0.50f, 0.50f, 0.40f, 0.38f)
            CosmicReadRegion.LockScreen -> GLES30.glUniform4f(rectLoc, 0.50f, 0.34f, 0.44f, 0.34f)
            CosmicReadRegion.PortraitRecord -> GLES30.glUniform4f(rectLoc, 0.50f, 0.28f, 0.44f, 0.24f)
        }
        GLES30.glUniform1f(cmp["uReadProtect"], 0.84f)
        GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3)
        GLES30.glBindVertexArray(0)
    }

    private fun shi_fang_zi_yuan() {
        if (eglDisplay !== EGL14.EGL_NO_DISPLAY && eglContext !== EGL14.EGL_NO_CONTEXT && eglSurface !== EGL14.EGL_NO_SURFACE) {
            EGL14.eglMakeCurrent(eglDisplay, eglSurface, eglSurface, eglContext)
            xiao_hui_fbo()
            val texs = intArrayOf(texNoise).filter { it != 0 }.toIntArray()
            if (texs.isNotEmpty()) GLES30.glDeleteTextures(texs.size, texs, 0)
            val vbos = intArrayOf(vboQuad, vboStars, vboHero, vboCloud, vboBokeh, vboMeteor).filter { it != 0 }.toIntArray()
            if (vbos.isNotEmpty()) GLES30.glDeleteBuffers(vbos.size, vbos, 0)
            val vaos = intArrayOf(vaoEmpty, vaoStars, vaoHero, vaoCloud, vaoBokeh, vaoMeteor).filter { it != 0 }.toIntArray()
            if (vaos.isNotEmpty()) GLES30.glDeleteVertexArrays(vaos.size, vaos, 0)
            listOf(pNebula, pCloud, pStars, pHero, pBokeh, pMeteor, pExtract, pBlur, pComposite)
                .mapNotNull { it?.program }.forEach { GLES30.glDeleteProgram(it) }
            EGL14.eglMakeCurrent(eglDisplay, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT)
        }
        if (eglSurface !== EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(eglDisplay, eglSurface)
        if (eglContext !== EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(eglDisplay, eglContext)
        if (eglDisplay !== EGL14.EGL_NO_DISPLAY) EGL14.eglTerminate(eglDisplay)
        eglSurface = EGL14.EGL_NO_SURFACE
        eglContext = EGL14.EGL_NO_CONTEXT
        eglDisplay = EGL14.EGL_NO_DISPLAY
        val shi_fang_texture = synchronized(suo) {
            yi_qing_li = true
            xu_shi_fang_texture
        }
        if (shi_fang_texture) surfaceTexture.release()
    }
}

private class CosmicTextureHostView(
    context: Context,
    private val configRef: AtomicReference<CosmicRenderConfig>,
    private val audioStateRef: AtomicReference<State<AudioMotion>>,
    private val dragRef: AtomicReference<LyricStageDrag>,
    private val onFallback: () -> Unit,
) : TextureView(context), TextureView.SurfaceTextureListener {

    private var xuan_ran_xian_cheng: CosmicGlThread? = null

    init {
        isOpaque = true
        surfaceTextureListener = this
    }

    fun wakeRender() {
        xuan_ran_xian_cheng?.wakeUp()
    }

    private fun ting_zhi_xian_cheng(surface: SurfaceTexture): Boolean {
        val xian_cheng = xuan_ran_xian_cheng ?: return false
        xuan_ran_xian_cheng = null
        return xian_cheng.requestStop(surface)
    }

    override fun onSurfaceTextureAvailable(surface: SurfaceTexture, width: Int, height: Int) {
        val t = CosmicGlThread(surface, width, height, resources.displayMetrics.density, configRef, audioStateRef, dragRef) {
            post { if (surfaceTexture === surface) onFallback() }
        }
        xuan_ran_xian_cheng = t
        t.start()
    }

    override fun onSurfaceTextureSizeChanged(surface: SurfaceTexture, width: Int, height: Int) {
        xuan_ran_xian_cheng?.resize(width, height)
    }

    override fun onSurfaceTextureDestroyed(surface: SurfaceTexture): Boolean = !ting_zhi_xian_cheng(surface)

    override fun onSurfaceTextureUpdated(surface: SurfaceTexture) = Unit
}

/**
 * Android 统一深空星空宿主：优先启用 OpenGL ES 3.0 TextureView 独立线程渲染，
 * 零 Compose 高频重组；不支持 GLES 3.0 或上下文异常时无缝回退至 Compose 优化版 AmbientParticles。
 */
@Composable
internal fun CosmicStarfieldHost(
    trackId: String,
    visualConfig: ImmersiveVisualConfig,
    environment: ImmersiveEnvironment,
    stageVisible: Boolean,
    playing: Boolean,
    lyricColor: Color,
    phase: State<Double>,
    drag: LyricStageDrag,
    audio: State<AudioMotion>,
    fx: ReactiveVisuals,
    policy: AmbientPolicy,
    readRegion: CosmicReadRegion,
    lockScreen: Boolean = false,
) {
    val shang_xia_wen = LocalContext.current
    val ying_jian_zhi_chi = remember(shang_xia_wen) { zhi_chi_gles3(shang_xia_wen) }
    var hui_tui_2d by remember { mutableStateOf(!ying_jian_zhi_chi) }
    val gpu_xing_shu = remember(visualConfig, environment, stageVisible, lockScreen) {
        gpuStarCountForPolicy(visualConfig, environment, stageVisible, lockScreen)
    }
    val xuan_ran_bi_li = remember(visualConfig.particleQuality, environment.lowRam, lockScreen) {
        cosmicRenderScaleForPolicy(visualConfig.particleQuality, environment.lowRam, lockScreen)
    }

    if (hui_tui_2d || !environment.foreground) {
        Box(Modifier.fillMaxSize().clearAndSetSemantics { }) {
            AmbientBackground(playing && visualConfig.visualEffectsEnabled, lyricColor, policy.colorMotion)
            AmbientParticles(trackId, policy.particleCount, phase, drag, audio, fx, policy.starPulse && playing)
        }
        return
    }

    val configRef = remember { AtomicReference(CosmicRenderConfig()) }
    val audioStateRef = remember { AtomicReference(audio) }
    val dragRef = remember { AtomicReference(drag) }
    val hostViewRef = remember { mutableStateOf<CosmicTextureHostView?>(null) }

    // 仅在配置变化时同步，不读取 audio.value 或 drag.rotation 避免引发 60fps Compose 重组！
    SideEffect {
        audioStateRef.set(audio)
        dragRef.set(drag)
        configRef.set(
            CosmicRenderConfig(
                trackId = trackId,
                starCount = gpu_xing_shu,
                renderScale = xuan_ran_bi_li,
                quality = visualConfig.particleQuality,
                playing = playing,
                backgroundMotion = visualConfig.backgroundMotion,
                visualEffectsEnabled = visualConfig.visualEffectsEnabled,
                starPulseEnabled = policy.starPulse,
                lockScreen = lockScreen,
                accentArgb = lyricColor.toArgb(),
                fx = fx,
                readRegion = readRegion,
            ),
        )
        hostViewRef.value?.wakeRender()
    }

    // 暂停休眠状态下，一旦用户拖拽旋转歌词/唱片，立刻唤醒 GL 线程实时跟手渲染。
    LaunchedEffect(drag) {
        snapshotFlow { drag.rotation }.collectLatest {
            hostViewRef.value?.wakeRender()
        }
    }

    AndroidView(
        modifier = Modifier.fillMaxSize().clearAndSetSemantics { },
        factory = { ctx ->
            CosmicTextureHostView(ctx, configRef, audioStateRef, dragRef) { hui_tui_2d = true }
                .also { hostViewRef.value = it }
        },
        update = { view ->
            hostViewRef.value = view
            view.wakeRender()
        },
        onRelease = {
            hostViewRef.value = null
        },
    )
}
