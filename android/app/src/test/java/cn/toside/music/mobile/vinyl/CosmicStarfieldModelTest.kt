package cn.toside.music.mobile.vinyl

import org.junit.Assert.*
import org.junit.Test
import kotlin.math.abs

class CosmicStarfieldModelTest {

    @Test
    fun gpuPolicyRespectsQualityLowRamPowerSaveAndLockScreen() {
        val cfg = ImmersiveVisualConfig()
        val fg = ImmersiveEnvironment(foreground = true)
        assertEquals(GPU_STAR_AUTO, gpuStarCountForPolicy(cfg, fg, stageVisible = true))
        assertEquals(GPU_STAR_LOW, gpuStarCountForPolicy(cfg.copy(particleQuality = ParticleQuality.Low), fg, stageVisible = true))
        assertEquals(GPU_STAR_HIGH, gpuStarCountForPolicy(cfg.copy(particleQuality = ParticleQuality.High), fg, stageVisible = true))
        assertEquals(0, gpuStarCountForPolicy(cfg.copy(particleQuality = ParticleQuality.Off), fg, stageVisible = true))
        assertEquals(GPU_STAR_LOW, gpuStarCountForPolicy(cfg, fg.copy(lowRam = true), stageVisible = true))
        assertEquals(GPU_STAR_LOW, gpuStarCountForPolicy(cfg, fg, stageVisible = true, lockScreen = true))
        assertEquals(0, gpuStarCountForPolicy(cfg, fg.copy(powerSave = true), stageVisible = true))
        assertEquals(0, gpuStarCountForPolicy(cfg, fg.copy(foreground = false), stageVisible = true))
        assertEquals(0, gpuStarCountForPolicy(cfg, fg, stageVisible = false))
    }

    @Test
    fun galaxyModelIsDeterministicPrefixStableAndFinite() {
        val full = createCosmicGalaxyModel(42, GPU_STAR_HIGH)
        val auto = createCosmicGalaxyModel(42, GPU_STAR_AUTO)
        val low = createCosmicGalaxyModel(42, GPU_STAR_LOW)

        assertEquals(GPU_STAR_HIGH * COSMIC_STAR_STRIDE, full.stars.size)
        assertArrayEquals(low.stars, full.stars.copyOf(low.stars.size), 0f)
        assertArrayEquals(auto.stars, full.stars.copyOf(auto.stars.size), 0f)
        assertTrue(full.stars.all { it.isFinite() })
        assertTrue(full.heroStars.all { it.isFinite() })
        assertTrue(full.clouds.all { it.isFinite() })
        assertTrue(full.bokeh.all { it.isFinite() })
        assertEquals(COSMIC_HERO_COUNT, full.heroCount)
        assertEquals(COSMIC_CLOUD_COUNT, full.cloudCount)
        assertEquals(COSMIC_BOKEH_COUNT, full.bokehCount)
    }

    @Test
    fun audioMotionStateIsFrameRateIndependentTriggersGravityWaveAndSettlesWhenPaused() {
        val fx = ReactiveVisuals()
        assertTrue(fx.particleGlow)

        val s60 = CosmicAudioMotionState().apply { setSeed(7); setTargetAccent(0xFF58A6FF.toInt(), immediate = true) }
        val s120 = CosmicAudioMotionState().apply { setSeed(7); setTargetAccent(0xFF58A6FF.toInt(), immediate = true) }
        val activeAudio = AudioMotion(
            energy = 0.7f, bass = 0.72f, mid = 0.55f, treble = 0.48f,
            beat = 0.85f, beatSerial = 1L, available = true,
        )
        repeat(30) { s60.step(1f / 60f, activeAudio, fx, playing = true, backgroundMotion = true, visualEffectsEnabled = true, starPulseEnabled = true) }
        repeat(60) { s120.step(1f / 120f, activeAudio, fx, playing = true, backgroundMotion = true, visualEffectsEnabled = true, starPulseEnabled = true) }

        assertTrue(abs(s60.nebulaBreath - s120.nebulaBreath) < 0.02f)
        assertTrue(abs(s60.clusterGlow - s120.clusterGlow) < 0.02f)
        assertTrue("强鼓点应激发径向引力波", s60.waveUniforms[3] > 0f || s60.waveUniforms[7] > 0f)

        val silent = AudioMotion()
        repeat(600) { s60.step(1f / 60f, silent, fx, playing = false, backgroundMotion = true, visualEffectsEnabled = true, starPulseEnabled = true) }
        assertTrue("暂停并衰减结束后应进入 0fps 休眠", s60.isSettled())
    }

    @Test
    fun legacyAmbientProjectionNoLongerDispersesOverTenMinutes() {
        val stars = createAmbientStars(17, 3600)
        val buffers = ambientStarBuffers(stars)
        val used = IntArray(STAR_BUCKETS)
        fun visibleAt(sec: Double): Int {
            projectAmbientStars(stars, 1080f, 2400f, 0f, 0f, buffers, used, sec)
            return used.sum() / 2
        }
        val v0 = visibleAt(0.0)
        val v60 = visibleAt(60.0)
        val v600 = visibleAt(600.0)
        assertTrue("v0=$v0", v0 > 1800)
        assertTrue("v60=$v60 should stay >= 85% of v0=$v0", v60 >= (v0 * 0.85).toInt())
        assertTrue("v600=$v600 should stay >= 85% of v0=$v0", v600 >= (v0 * 0.85).toInt())
    }

    @Test
    fun galaxyCovers360DegreesWithoutFlatPlaneOrSideGaps() {
        val model = createCosmicGalaxyModel(20261227, GPU_STAR_AUTO)
        val focal = 1.52f - 0.2f * 0.22f
        val fitX = 0.74f // 竖屏短边拟合
        fun countInView(yawDeg: Float, pitchDeg: Float): Triple<Int, Int, Int> {
            val yaw = Math.toRadians(yawDeg.toDouble()).toFloat()
            val pitch = Math.toRadians(pitchDeg.toDouble()).toFloat()
            val cy = kotlin.math.cos(yaw); val sy = kotlin.math.sin(yaw)
            val cp = kotlin.math.cos(pitch); val sp = kotlin.math.sin(pitch)
            var total = 0; var left = 0; var right = 0
            for (i in 0 until GPU_STAR_AUTO) {
                val b = i * COSMIC_STAR_STRIDE
                val px = model.stars[b]; val py = model.stars[b + 1]; val pz = model.stars[b + 2]
                val r1x = px * cy + pz * sy
                val r1z = pz * cy - px * sy
                val camY = py * cp - r1z * sp
                val camZ = py * sp + r1z * cp
                if (camZ < 0.22f) continue
                val persp = focal / camZ
                val ndcX = (r1x * persp) / fitX
                val ndcY = camY * persp
                if (abs(ndcX) <= 1f && abs(ndcY) <= 1f) {
                    total++
                    if (ndcX < -0.35f) left++
                    if (ndcX > 0.35f) right++
                }
            }
            return Triple(total, left, right)
        }
        val views = listOf(
            Triple(0f, 0f, 450 to 120),
            Triple(90f, 0f, 450 to 120),
            Triple(180f, 0f, 450 to 120),
            Triple(270f, 0f, 450 to 120),
            Triple(180f, 65f, 220 to 60),
        )
        for ((yaw, pitch, limits) in views) {
            val (total, left, right) = countInView(yaw, pitch)
            assertTrue("视角($yaw,$pitch)星数=$total", total >= limits.first)
            assertTrue("视角($yaw,$pitch)左侧星数=$left", left >= limits.second)
            assertTrue("视角($yaw,$pitch)右侧星数=$right", right >= limits.second)
        }
    }
}
