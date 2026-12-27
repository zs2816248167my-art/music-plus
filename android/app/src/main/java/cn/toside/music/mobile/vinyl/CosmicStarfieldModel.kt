package cn.toside.music.mobile.vinyl

import kotlin.math.*

internal const val GPU_STAR_LOW = 2500
internal const val GPU_STAR_AUTO = 8000
internal const val GPU_STAR_HIGH = 18000

internal const val COSMIC_STAR_STRIDE = 10
internal const val COSMIC_HERO_COUNT = 12
internal const val COSMIC_HERO_STRIDE = 8
internal const val COSMIC_CLOUD_COUNT = 64
internal const val COSMIC_CLOUD_STRIDE = 10
internal const val COSMIC_BOKEH_COUNT = 24
internal const val COSMIC_BOKEH_STRIDE = 8
internal const val COSMIC_MAX_WAVES = 3
internal const val COSMIC_MAX_METEORS = 4
internal const val COSMIC_METEOR_STRIDE = 8

internal data class CosmicGalaxyModel(
    val seed: Int,
    val maxStars: Int,
    val stars: FloatArray,
    val heroStars: FloatArray,
    val heroCount: Int,
    val clouds: FloatArray,
    val cloudCount: Int,
    val bokeh: FloatArray,
    val bokehCount: Int,
)

internal enum class CosmicReadRegion {
    PortraitRecord,
    LandscapeRecord,
    FullLyricsMultiple,
    FullLyricsSingle,
    LockScreen,
}

/** 独立于旧 CPU 粒子契约（保留 ImmersiveVisualConfigTest 既有断言），计算 GPU 星空粒子预算。 */
internal fun gpuStarCountForPolicy(
    config: ImmersiveVisualConfig,
    environment: ImmersiveEnvironment,
    stageVisible: Boolean,
    lockScreen: Boolean = false,
): Int {
    val yun_xu = config.visualEffectsEnabled && environment.foreground &&
        (!config.respectReducedMotion || environment.systemMotion) && !environment.powerSave
    if (!yun_xu || !stageVisible) return 0
    val ji_chu = when {
        config.particleQuality == ParticleQuality.Off -> 0
        config.particleQuality == ParticleQuality.Low -> GPU_STAR_LOW
        config.particleQuality == ParticleQuality.High -> if (lockScreen) GPU_STAR_AUTO else GPU_STAR_HIGH
        environment.lowRam || lockScreen -> GPU_STAR_LOW
        else -> GPU_STAR_AUTO
    }
    return ji_chu
}

/** 按设备性能与锁屏模式限制主场景渲染比例，保障移动端 60fps / 锁屏 30fps 低发热。 */
internal fun cosmicRenderScaleForPolicy(
    quality: ParticleQuality,
    lowRam: Boolean,
    lockScreen: Boolean,
): Float = when {
    lockScreen -> 0.70f
    quality == ParticleQuality.Low || lowRam -> 0.68f
    quality == ParticleQuality.High -> 0.92f
    else -> 0.80f
}

private class Wei_sui_ji_qi(zhong_zi: Int) {
    private var zhuang_tai = zhong_zi
    fun nextFloat(): Float {
        zhuang_tai += 0x6d2b79f5
        var t = (zhuang_tai xor (zhuang_tai ushr 15)) * (1 or zhuang_tai)
        t = (t + ((t xor (t ushr 7)) * (61 or t))) xor t
        val wu_fu_hao = (t xor (t ushr 14)).toLong() and 0xFFFFFFFFL
        return (wu_fu_hao.toDouble() / 4294967296.0).toFloat()
    }
    fun nextGaussianApprox(): Float = (nextFloat() + nextFloat() + nextFloat() + nextFloat() - 2f) * 0.72f
}

/** 真实黑体光谱 O/B/A/F/G/K/M 恒星色温映射（与桌面端完全同源）。 */
internal fun blackbodyStarRgb(wen_du_yin_zi: Float): FloatArray {
    val t = wen_du_yin_zi.coerceIn(0f, 1f)
    return when {
        t < 0.14f -> {
            val k = t / 0.14f
            floatArrayOf(0.62f + k * 0.18f, 0.76f + k * 0.12f, 1.0f)
        }
        t < 0.44f -> {
            val k = (t - 0.14f) / 0.30f
            floatArrayOf(0.80f + k * 0.18f, 0.88f + k * 0.09f, 1.0f - k * 0.04f)
        }
        t < 0.72f -> {
            val k = (t - 0.44f) / 0.28f
            floatArrayOf(0.98f + k * 0.02f, 0.97f - k * 0.06f, 0.96f - k * 0.17f)
        }
        t < 0.90f -> {
            val k = (t - 0.72f) / 0.18f
            floatArrayOf(1.0f, 0.91f - k * 0.13f, 0.79f - k * 0.23f)
        }
        else -> {
            val k = (t - 0.90f) / 0.10f
            floatArrayOf(1.0f, 0.78f - k * 0.16f, 0.56f - k * 0.16f)
        }
    }
}

/** 将封面或主题主色归一化到深空摄影高级色域，避免纯白/纯黑/荧光脏色。 */
internal fun normalizeCosmicAccentArgb(argb: Int): FloatArray {
    val hong = ((argb shr 16) and 0xFF) / 255f
    val lv = ((argb shr 8) and 0xFF) / 255f
    val lan = (argb and 0xFF) / 255f
    val zui_da_zhi = maxOf(hong, lv, lan)
    val zui_xiao_zhi = minOf(hong, lv, lan)
    val liang_du = (zui_da_zhi + zui_xiao_zhi) * 0.5f
    val cha_zhi = zui_da_zhi - zui_xiao_zhi
    if (cha_zhi <= 1e-4f) return floatArrayOf(0.35f, 0.54f, 0.76f)
    val bao_he_du = if (liang_du > 0.5f) cha_zhi / (2f - zui_da_zhi - zui_xiao_zhi) else cha_zhi / (zui_da_zhi + zui_xiao_zhi)
    var se_xiang = when (zui_da_zhi) {
        hong -> (lv - lan) / cha_zhi + (if (lv < lan) 6f else 0f)
        lv -> (lan - hong) / cha_zhi + 2f
        else -> (hong - lv) / cha_zhi + 4f
    }
    se_xiang /= 6f
    val xin_bao_he = bao_he_du.coerceIn(0.28f, 0.68f)
    val xin_liang_du = liang_du.coerceIn(0.36f, 0.64f)
    val fu_zhu_q = if (xin_liang_du < 0.5f) xin_liang_du * (1f + xin_bao_he) else xin_liang_du + xin_bao_he - xin_liang_du * xin_bao_he
    val fu_zhu_p = 2f * xin_liang_du - fu_zhu_q
    fun se_xiang_zhuan_rgb(shu_ru_t: Float): Float {
        var gui_yi_t = shu_ru_t
        if (gui_yi_t < 0f) gui_yi_t += 1f
        if (gui_yi_t > 1f) gui_yi_t -= 1f
        return when {
            gui_yi_t < 1f / 6f -> fu_zhu_p + (fu_zhu_q - fu_zhu_p) * 6f * gui_yi_t
            gui_yi_t < 0.5f -> fu_zhu_q
            gui_yi_t < 2f / 3f -> fu_zhu_p + (fu_zhu_q - fu_zhu_p) * (2f / 3f - gui_yi_t) * 6f
            else -> fu_zhu_p
        }
    }
    return floatArrayOf(se_xiang_zhuan_rgb(se_xiang + 1f / 3f), se_xiang_zhuan_rgb(se_xiang), se_xiang_zhuan_rgb(se_xiang - 1f / 3f))
}

private fun xuan_zhuan_yin_he(x: Float, y: Float, z: Float, qing_z: Float, qing_x: Float): FloatArray {
    val cz = cos(qing_z); val sz = sin(qing_z)
    val cx = cos(qing_x); val sx = sin(qing_x)
    val x1 = x * cz - y * sz
    val y1 = x * sz + y * cz
    val y2 = y1 * cx - z * sx
    val z2 = y1 * sx + z * cx
    return floatArrayOf(x1, y2, z2)
}

/**
 * 生成确定性、前缀可裁切、永不消散的深空摄影写实级星系数据（GPU 静态 VBO）。
 * 前 2500 / 8000 / 18000 颗为同一确定性序列切片，切换画质不洗牌。
 */
internal fun createCosmicGalaxyModel(seed: Int, maxStars: Int = GPU_STAR_HIGH): CosmicGalaxyModel {
    val sui_ji = Wei_sui_ji_qi(seed xor 0x5f3759df)
    val shu_liang = maxStars.coerceIn(0, GPU_STAR_HIGH)
    val xing_chen = FloatArray(shu_liang * COSMIC_STAR_STRIDE)

    // 360° 环绕立体银道面倾角：与 CosmicStarfieldShaders.NEBULA_FRAG 精确对齐。
    val qing_z = -0.52f
    val qing_x = 0.24f
    val xuan_bi_shu = 3

    // 沿完整 360° 全天球不同方位角与纵深锚定 12 个三维疏散星协
    val xing_xie_shu = 12
    val xie_x = FloatArray(xing_xie_shu)
    val xie_y = FloatArray(xing_xie_shu)
    val xie_z = FloatArray(xing_xie_shu)
    val xie_r = FloatArray(xing_xie_shu)
    val xie_t = FloatArray(xing_xie_shu)
    for (i in 0 until xing_xie_shu) {
        val jing_du = (i.toFloat() / xing_xie_shu) * 2f * PI.toFloat() + (sui_ji.nextFloat() - 0.5f) * 0.32f
        val wei_du = (sui_ji.nextFloat() - 0.5f) * 0.85f
        val shen_du = 2.0f + sui_ji.nextFloat() * 2.2f
        val cos_w = cos(wei_du)
        val pos = xuan_zhuan_yin_he(cos(jing_du) * cos_w * shen_du, sin(wei_du) * shen_du, sin(jing_du) * cos_w * shen_du, qing_z, qing_x)
        xie_x[i] = pos[0]; xie_y[i] = pos[1]; xie_z[i] = pos[2]
        xie_r[i] = 0.34f + sui_ji.nextFloat() * 0.32f
        xie_t[i] = when (i % 3) { 0 -> 0.14f; 1 -> 0.48f; else -> 0.72f }
    }

    for (i in 0 until shu_liang) {
        val roll = sui_ji.nextFloat()
        val sx: Float; val sy: Float; val sz: Float
        val wen_du: Float
        val qun_zu: Float
        val gui_dao: Float

        if (roll < 0.46f) {
            // 全天 360° 多层立体球体星海
            qun_zu = 0f
            val u = sui_ji.nextFloat() * 2f - 1f
            val phi = sui_ji.nextFloat() * 2f * PI.toFloat()
            val sin_t = sqrt(max(0f, 1f - u * u))
            val rad = 1.45f + sui_ji.nextFloat().pow(0.62f) * 4.35f
            sx = sin_t * cos(phi) * rad
            sy = u * rad
            sz = sin_t * sin(phi) * rad
            wen_du = sui_ji.nextFloat().pow(0.9f)
            gui_dao = 0.16f + sui_ji.nextFloat() * 0.28f
        } else if (roll < 0.93f) {
            // 360° 完整环绕天球的立体银河大圆星带
            qun_zu = 1f
            val bi = i % xuan_bi_shu
            val jing_du = sui_ji.nextFloat() * 2f * PI.toFloat()
            val bo_dong = sin(jing_du * xuan_bi_shu + bi * 2.094f) * 0.11f
            val wei_kuan = if (sui_ji.nextFloat() < 0.72f) 0.17f else 0.44f
            val wei_du = (sui_ji.nextGaussianApprox() * wei_kuan + bo_dong).coerceIn(-1.35f, 1.35f)
            val ceng_shen_du = 1.75f + sui_ji.nextFloat().pow(0.78f) * 3.30f + cos(jing_du * 2f + bi) * 0.24f
            val cos_w = cos(wei_du)
            val pos = xuan_zhuan_yin_he(
                cos(jing_du) * cos_w * ceng_shen_du,
                sin(wei_du) * ceng_shen_du,
                sin(jing_du) * cos_w * ceng_shen_du,
                qing_z,
                qing_x,
            )
            sx = pos[0]; sy = pos[1]; sz = pos[2]
            val he_xin = max(0f, sin(jing_du)) * exp(-wei_du * wei_du * 4.5f)
            wen_du = (sui_ji.nextFloat() * 0.74f + he_xin * 0.30f).coerceIn(0.02f, 0.98f)
            gui_dao = 0.42f + (1f - abs(wei_du) / 1.4f) * 0.58f
        } else {
            qun_zu = 2f
            val idx = (sui_ji.nextFloat() * xing_xie_shu).toInt().coerceIn(0, xing_xie_shu - 1)
            sx = xie_x[idx] + sui_ji.nextGaussianApprox() * xie_r[idx]
            sy = xie_y[idx] + sui_ji.nextGaussianApprox() * xie_r[idx] * 0.85f
            sz = xie_z[idx] + sui_ji.nextGaussianApprox() * xie_r[idx]
            wen_du = (xie_t[idx] + (sui_ji.nextFloat() - 0.45f) * 0.45f).coerceIn(0.01f, 0.95f)
            gui_dao = 0.68f + sui_ji.nextFloat() * 0.32f
        }

        val uMag = sui_ji.nextFloat()
        val mag = when (qun_zu.toInt()) {
            0 -> 0.20f + uMag.pow(3.85f) * 1.12f
            2 -> 0.26f + uMag.pow(3.20f) * 1.28f
            else -> 0.20f + uMag.pow(3.55f) * 1.22f
        }
        val rgb = blackbodyStarRgb(wen_du)
        val ji_zhi = i * COSMIC_STAR_STRIDE
        xing_chen[ji_zhi] = sx
        xing_chen[ji_zhi + 1] = sy
        xing_chen[ji_zhi + 2] = sz
        xing_chen[ji_zhi + 3] = rgb[0]
        xing_chen[ji_zhi + 4] = rgb[1]
        xing_chen[ji_zhi + 5] = rgb[2]
        xing_chen[ji_zhi + 6] = mag
        xing_chen[ji_zhi + 7] = sui_ji.nextFloat() * 2f * PI.toFloat()
        xing_chen[ji_zhi + 8] = gui_dao
        xing_chen[ji_zhi + 9] = qun_zu
    }

    // 12 颗全天球 Fibonacci 黄金螺旋分布光学十字衍射主星
    val zhu_xing = FloatArray(COSMIC_HERO_COUNT * COSMIC_HERO_STRIDE)
    val huang_jin_jiao = PI.toFloat() * (3f - sqrt(5f))
    for (i in 0 until COSMIC_HERO_COUNT) {
        val y_gui = 1f - ((i + 0.5f) / COSMIC_HERO_COUNT) * 2f
        val ban_jing_xz = sqrt(max(0f, 1f - y_gui * y_gui))
        val fang_wei = i * huang_jin_jiao + (sui_ji.nextFloat() - 0.5f) * 0.28f
        val dist = 2.35f + sui_ji.nextFloat() * 1.75f
        val hx = cos(fang_wei) * ban_jing_xz * dist
        val hy = y_gui * dist
        val hz = sin(fang_wei) * ban_jing_xz * dist
        val wen_du = when (i % 4) {
            0 -> 0.08f + sui_ji.nextFloat() * 0.14f
            1 -> 0.28f + sui_ji.nextFloat() * 0.18f
            else -> 0.62f + sui_ji.nextFloat() * 0.24f
        }
        val rgb = blackbodyStarRgb(wen_du)
        val base = i * COSMIC_HERO_STRIDE
        zhu_xing[base] = hx; zhu_xing[base + 1] = hy; zhu_xing[base + 2] = hz
        zhu_xing[base + 3] = rgb[0]; zhu_xing[base + 4] = rgb[1]; zhu_xing[base + 5] = rgb[2]
        zhu_xing[base + 6] = 0.72f + sui_ji.nextFloat().pow(1.4f) * 0.68f
        zhu_xing[base + 7] = sui_ji.nextFloat() * 2f * PI.toFloat()
    }

    // 64 块 360° 环绕 3D 体积星云/暗尘云团
    val xing_yun = FloatArray(COSMIC_CLOUD_COUNT * COSMIC_CLOUD_STRIDE)
    for (i in 0 until COSMIC_CLOUD_COUNT) {
        val jing_du = (i.toFloat() / COSMIC_CLOUD_COUNT) * 2f * PI.toFloat() + (sui_ji.nextFloat() - 0.5f) * 0.22f
        val shi_an = i % 10 < 3
        val wei_du = sui_ji.nextGaussianApprox() * (if (shi_an) 0.11f else 0.26f)
        val ju_li = 2.15f + sui_ji.nextFloat() * 2.45f
        val cos_w = cos(wei_du)
        val pos = xuan_zhuan_yin_he(cos(jing_du) * cos_w * ju_li, sin(wei_du) * ju_li, sin(jing_du) * cos_w * ju_li, qing_z, qing_x)
        val zheng_mian = max(0f, sin(jing_du))
        val cr: Float; val cg: Float; val cb: Float
        when {
            shi_an -> { cr = 0.002f; cg = 0.003f; cb = 0.008f }
            zheng_mian > 0.55f -> { cr = 0.42f + sui_ji.nextFloat() * 0.12f; cg = 0.35f + sui_ji.nextFloat() * 0.10f; cb = 0.30f + sui_ji.nextFloat() * 0.10f }
            i % 5 == 0 -> { cr = 0.34f + sui_ji.nextFloat() * 0.12f; cg = 0.20f + sui_ji.nextFloat() * 0.08f; cb = 0.48f + sui_ji.nextFloat() * 0.14f }
            else -> { cr = 0.14f + sui_ji.nextFloat() * 0.09f; cg = 0.28f + sui_ji.nextFloat() * 0.12f; cb = 0.52f + sui_ji.nextFloat() * 0.16f }
        }
        val base = i * COSMIC_CLOUD_STRIDE
        xing_yun[base] = pos[0]; xing_yun[base + 1] = pos[1]; xing_yun[base + 2] = pos[2]
        xing_yun[base + 3] = cr; xing_yun[base + 4] = cg; xing_yun[base + 5] = cb
        xing_yun[base + 6] = if (shi_an) 0.52f + sui_ji.nextFloat() * 0.40f else 0.58f + sui_ji.nextFloat() * 0.52f
        xing_yun[base + 7] = if (shi_an) 0.25f + sui_ji.nextFloat() * 0.20f else 0.055f + sui_ji.nextFloat() * 0.075f
        xing_yun[base + 8] = sui_ji.nextFloat()
        xing_yun[base + 9] = if (shi_an) 1f else 0f
    }

    // 24 颗全空间 360° 前景近距立体散景微尘
    val san_jing = FloatArray(COSMIC_BOKEH_COUNT * COSMIC_BOKEH_STRIDE)
    for (i in 0 until COSMIC_BOKEH_COUNT) {
        val u = sui_ji.nextFloat() * 2f - 1f
        val phi = sui_ji.nextFloat() * 2f * PI.toFloat()
        val sin_t = sqrt(max(0f, 1f - u * u))
        val rad = 0.95f + sui_ji.nextFloat() * 1.45f
        val rgb = blackbodyStarRgb(0.15f + sui_ji.nextFloat() * 0.65f)
        val base = i * COSMIC_BOKEH_STRIDE
        san_jing[base] = sin_t * cos(phi) * rad
        san_jing[base + 1] = u * rad
        san_jing[base + 2] = sin_t * sin(phi) * rad
        san_jing[base + 3] = rgb[0]; san_jing[base + 4] = rgb[1]; san_jing[base + 5] = rgb[2]
        san_jing[base + 6] = 0.55f + sui_ji.nextFloat() * 0.90f
        san_jing[base + 7] = sui_ji.nextFloat() * 2f * PI.toFloat()
    }

    return CosmicGalaxyModel(
        seed = seed,
        maxStars = shu_liang,
        stars = xing_chen,
        heroStars = zhu_xing,
        heroCount = COSMIC_HERO_COUNT,
        clouds = xing_yun,
        cloudCount = COSMIC_CLOUD_COUNT,
        bokeh = san_jing,
        bokehCount = COSMIC_BOKEH_COUNT,
    )
}

/** 帧率无关的移动端音乐律动、径向引力波与物理流星状态机（零每帧堆分配）。 */
internal class CosmicAudioMotionState {
    var phase: Float = 0f; private set
    var nebulaBreath: Float = 0f; private set
    var clusterGlow: Float = 0f; private set
    var sparkleExcite: Float = 0f; private set
    var kickPulse: Float = 0f; private set
    var cameraYaw: Float = 0f; private set
    var cameraPitch: Float = 0f; private set
    var cameraScale: Float = 1f; private set
    val accentRgb = floatArrayOf(0.36f, 0.58f, 0.78f)
    private val mu_biao_se = floatArrayOf(0.36f, 0.58f, 0.78f)

    val waveUniforms = FloatArray(COSMIC_MAX_WAVES * 4)
    val meteorInstances = FloatArray(COSMIC_MAX_METEORS * COSMIC_METEOR_STRIDE)
    var activeMeteorCount: Int = 0; private set

    private val bo_wen_huo_yue = BooleanArray(COSMIC_MAX_WAVES)
    private val bo_wen_ox = FloatArray(COSMIC_MAX_WAVES)
    private val bo_wen_oy = FloatArray(COSMIC_MAX_WAVES)
    private val bo_wen_age = FloatArray(COSMIC_MAX_WAVES)
    private val bo_wen_amp = FloatArray(COSMIC_MAX_WAVES)
    private val bo_wen_spd = FloatArray(COSMIC_MAX_WAVES)

    private val liu_huo_yue = BooleanArray(COSMIC_MAX_METEORS)
    private val liu_sx = FloatArray(COSMIC_MAX_METEORS)
    private val liu_sy = FloatArray(COSMIC_MAX_METEORS)
    private val liu_vx = FloatArray(COSMIC_MAX_METEORS)
    private val liu_vy = FloatArray(COSMIC_MAX_METEORS)
    private val liu_age = FloatArray(COSMIC_MAX_METEORS)
    private val liu_dur = FloatArray(COSMIC_MAX_METEORS)
    private val liu_len = FloatArray(COSMIC_MAX_METEORS)
    private val liu_wid = FloatArray(COSMIC_MAX_METEORS)
    private val liu_tmp = FloatArray(COSMIC_MAX_METEORS)

    private var sui_ji = Wei_sui_ji_qi(0x20261227)
    private var shang_ci_bo_wen = -10f
    private var shang_ci_liu_xing = 0f
    private var xia_ci_liu_xing_jian_ge = 15f
    private var shang_ci_beat_serial = -1L

    fun setSeed(seed: Int) {
        sui_ji = Wei_sui_ji_qi(seed xor 0x9e3779b9.toInt())
        phase = 0f
        shang_ci_bo_wen = -10f
        shang_ci_liu_xing = 0f
        xia_ci_liu_xing_jian_ge = 12f + sui_ji.nextFloat() * 14f
        shang_ci_beat_serial = -1L
        bo_wen_huo_yue.fill(false)
        liu_huo_yue.fill(false)
        waveUniforms.fill(0f)
        activeMeteorCount = 0
    }

    fun setTargetAccent(argb: Int, immediate: Boolean = false) {
        val norm = normalizeCosmicAccentArgb(argb)
        for (i in 0..2) {
            mu_biao_se[i] = norm[i]
            if (immediate) accentRgb[i] = norm[i]
        }
    }

    private fun ping_hua(cur: Float, target: Float, dt: Float, tau: Float): Float {
        val alpha = 1f - exp(-dt.coerceAtLeast(0f) / tau.coerceAtLeast(0.005f))
        return cur + (target - cur) * alpha
    }

    private fun chu_fa_bo_wen(qiang_du: Float) {
        var slot = bo_wen_huo_yue.indexOfFirst { !it }
        if (slot < 0) slot = 0
        bo_wen_huo_yue[slot] = true
        bo_wen_ox[slot] = (sui_ji.nextFloat() - 0.5f) * 0.5f
        bo_wen_oy[slot] = (sui_ji.nextFloat() - 0.5f) * 0.35f
        bo_wen_age[slot] = 0f
        bo_wen_amp[slot] = qiang_du.coerceIn(0.25f, 1f)
        bo_wen_spd[slot] = 0.68f + sui_ji.nextFloat() * 0.28f
    }

    private fun chu_fa_liu_xing() {
        val slot = liu_huo_yue.indexOfFirst { !it }
        if (slot < 0) return
        val zuo_dao_you = sui_ji.nextFloat() > 0.35f
        val qx = if (zuo_dao_you) -0.92f + sui_ji.nextFloat() * 0.9f else 0.1f + sui_ji.nextFloat() * 0.85f
        val qy = 0.44f + sui_ji.nextFloat() * 0.48f
        val jiao = if (zuo_dao_you) -0.40f - sui_ji.nextFloat() * 0.34f else PI.toFloat() + 0.40f + sui_ji.nextFloat() * 0.34f
        val su = 1.0f + sui_ji.nextFloat() * 0.65f
        liu_huo_yue[slot] = true
        liu_sx[slot] = qx; liu_sy[slot] = qy
        liu_vx[slot] = cos(jiao) * su; liu_vy[slot] = sin(jiao) * su
        liu_age[slot] = 0f
        liu_dur[slot] = 0.58f + sui_ji.nextFloat() * 0.50f
        liu_len[slot] = 0.16f + sui_ji.nextFloat() * 0.18f
        liu_wid[slot] = 1.6f + sui_ji.nextFloat() * 1.1f
        liu_tmp[slot] = sui_ji.nextFloat() * 0.55f
    }

    fun step(
        dtSec: Float,
        audio: AudioMotion,
        fx: ReactiveVisuals,
        playing: Boolean,
        backgroundMotion: Boolean,
        visualEffectsEnabled: Boolean,
        starPulseEnabled: Boolean,
        meteorsAllowed: Boolean = true,
    ) {
        val dt = if (dtSec.isFinite()) dtSec.coerceIn(0f, 0.05f) else 0f
        val xiang_ying = visualEffectsEnabled && playing && starPulseEnabled && audio.available
        val qiang_du = fx.intensity.coerceIn(0f, 2f)

        if (playing && backgroundMotion && visualEffectsEnabled) {
            phase += dt * fx.speed.coerceIn(0f, 3f)
        }
        for (c in 0..2) {
            accentRgb[c] = ping_hua(accentRgb[c], mu_biao_se[c], dt, 0.72f)
        }

        val mu_di = if (xiang_ying) (audio.bass * fx.bassWeight * qiang_du).coerceIn(0f, 1.4f) else 0f
        val mu_zhong = if (xiang_ying) (audio.mid * fx.midWeight * qiang_du).coerceIn(0f, 1.4f) else 0f
        val mu_gao = if (xiang_ying) (audio.treble * fx.trebleWeight * qiang_du).coerceIn(0f, 1.4f) else 0f
        val mu_kick = if (xiang_ying) (audio.beat * fx.bassWeight * qiang_du).coerceIn(0f, 1.5f) else 0f

        nebulaBreath = ping_hua(nebulaBreath, mu_di, dt, if (mu_di > nebulaBreath) 0.48f else 1.45f)
        clusterGlow = ping_hua(clusterGlow, mu_zhong, dt, if (mu_zhong > clusterGlow) 0.08f else 0.45f)
        sparkleExcite = ping_hua(sparkleExcite, mu_gao, dt, if (mu_gao > sparkleExcite) 0.035f else 0.26f)
        kickPulse = ping_hua(kickPulse, mu_kick, dt, if (mu_kick > kickPulse) 0.018f else 0.22f)

        val cam = stageCamera(audio, fx, xiang_ying)
        cameraYaw = ping_hua(cameraYaw, cam.yaw, dt, 0.52f)
        cameraPitch = ping_hua(cameraPitch, cam.pitch, dt, 0.52f)
        cameraScale = ping_hua(cameraScale, cam.scale, dt, 0.36f)

        val xin_gu_dian = xiang_ying && (
            (audio.beatSerial > 0L && audio.beatSerial != shang_ci_beat_serial && mu_kick > 0.28f) ||
            mu_kick > 0.45f
        )
        if (audio.beatSerial > 0L) shang_ci_beat_serial = audio.beatSerial
        if (xin_gu_dian && phase - shang_ci_bo_wen > 0.45f) {
            shang_ci_bo_wen = phase
            chu_fa_bo_wen(mu_kick * 0.80f)
        }

        for (i in 0 until COSMIC_MAX_WAVES) {
            if (bo_wen_huo_yue[i]) {
                bo_wen_age[i] += dt
                val decay = exp(-bo_wen_age[i] * 1.55f)
                if (bo_wen_age[i] > 2.6f || decay < 0.01f) bo_wen_huo_yue[i] = false
            }
            val b = i * 4
            if (bo_wen_huo_yue[i]) {
                waveUniforms[b] = bo_wen_ox[i]
                waveUniforms[b + 1] = bo_wen_oy[i]
                waveUniforms[b + 2] = bo_wen_age[i] * bo_wen_spd[i]
                waveUniforms[b + 3] = bo_wen_amp[i] * exp(-bo_wen_age[i] * 1.55f)
            } else {
                waveUniforms[b] = 0f; waveUniforms[b + 1] = 0f; waveUniforms[b + 2] = 0f; waveUniforms[b + 3] = 0f
            }
        }

        val liu_xing_yun_xu = meteorsAllowed && visualEffectsEnabled && playing && backgroundMotion && fx.starRiver
        if (liu_xing_yun_xu) {
            val ju_shang_ci = phase - shang_ci_liu_xing
            val gao_chao = mu_kick > 0.48f && ju_shang_ci > 5.0f && sui_ji.nextFloat() < dt * 0.38f
            if (ju_shang_ci >= xia_ci_liu_xing_jian_ge || gao_chao) {
                shang_ci_liu_xing = phase
                xia_ci_liu_xing_jian_ge = 18f + sui_ji.nextFloat() * 22f
                chu_fa_liu_xing()
            }
        }

        var huo_yue_shu = 0
        for (i in 0 until COSMIC_MAX_METEORS) {
            if (!liu_huo_yue[i]) continue
            liu_age[i] += dt
            val prog = liu_age[i] / liu_dur[i]
            if (prog >= 1f) {
                liu_huo_yue[i] = false
                continue
            }
            val x = liu_sx[i] + liu_vx[i] * liu_age[i]
            val y = liu_sy[i] + liu_vy[i] * liu_age[i]
            val magV = hypot(liu_vx[i], liu_vy[i]).coerceAtLeast(0.001f)
            val env = sin(prog * PI.toFloat()) * (1f - prog * 0.25f)
            val base = huo_yue_shu * COSMIC_METEOR_STRIDE
            meteorInstances[base] = x
            meteorInstances[base + 1] = y
            meteorInstances[base + 2] = liu_vx[i] / magV
            meteorInstances[base + 3] = liu_vy[i] / magV
            meteorInstances[base + 4] = liu_len[i] * (0.45f + 0.75f * env)
            meteorInstances[base + 5] = liu_wid[i]
            meteorInstances[base + 6] = env
            meteorInstances[base + 7] = liu_tmp[i]
            huo_yue_shu++
        }
        activeMeteorCount = huo_yue_shu

        if (!xiang_ying) {
            if (nebulaBreath < 0.002f) nebulaBreath = 0f
            if (clusterGlow < 0.002f) clusterGlow = 0f
            if (sparkleExcite < 0.002f) sparkleExcite = 0f
            if (kickPulse < 0.002f) kickPulse = 0f
            if (abs(cameraYaw) < 0.01f) cameraYaw = 0f
            if (abs(cameraPitch) < 0.01f) cameraPitch = 0f
            if (abs(cameraScale - 1f) < 0.0005f) cameraScale = 1f
        }
    }

    fun isSettled(): Boolean {
        if (nebulaBreath > 0f || clusterGlow > 0f || sparkleExcite > 0f || kickPulse > 0f) return false
        if (cameraYaw != 0f || cameraPitch != 0f || cameraScale != 1f) return false
        for (c in 0..2) if (abs(accentRgb[c] - mu_biao_se[c]) > 0.004f) return false
        if (bo_wen_huo_yue.any { it } || liu_huo_yue.any { it }) return false
        return true
    }
}
