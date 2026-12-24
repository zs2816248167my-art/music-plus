package cn.toside.music.mobile.vinyl

import android.graphics.Paint
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import kotlin.math.*
import kotlin.random.Random

internal const val STAR_BUCKETS = 24
internal const val MAX_AMBIENT_STARS = 6400
internal data class AmbientStar(val x: Float, val y: Float, val z: Float, val bucket: Int,
    val velocityX: Float, val velocityY: Float, val velocityZ: Float)

/** Two uneven, narrow ribbons in a sparse volume. Positions are sampled once,
 * not randomized each frame. Quality changes preserve the existing population. */
internal fun createAmbientStars(seed: Int, count: Int): List<AmbientStar> {
    val random = Random(seed)
    return List(count.coerceIn(0, MAX_AMBIENT_STARS)) { index ->
        val u = random.nextFloat() * 2f - 1f
        val v = random.nextFloat()
        val w = random.nextFloat()
        val scatter = (random.nextFloat() + random.nextFloat() + random.nextFloat() - 1.5f)
        val ben_di_ribbon = index % 10 < 7
        val chang_bi = index % 2
        val x = u * 1.65f
        val y = if (ben_di_ribbon) -.40f * u + sin(u * 3.1f + chang_bi * .9f) * .22f +
            (chang_bi - .5f) * .10f + scatter * (.025f + v * .10f)
            else (v - .5f) * 2.3f
        val z = if (ben_di_ribbon) cos(u * 2.7f + chang_bi) * .34f + (chang_bi - .5f) * .35f + (w - .5f) * .16f
            else (w - .5f) * 1.7f
        val ben_di_magnitude = random.nextFloat()
        val chi_cun = when { ben_di_magnitude < .74f -> 0; ben_di_magnitude < .96f -> 1; else -> 2 }
        val zhuo_se = random.nextInt(4)
        val liang_du = if (random.nextFloat() < .66f) 0 else 1
        val fang_xiang = random.nextFloat() * (2f * PI.toFloat())
        val su_du = .012f + random.nextFloat() * .025f
        AmbientStar(x, y, z, chi_cun * 8 + zhuo_se * 2 + liang_du,
            cos(fang_xiang) * su_du, sin(fang_xiang) * su_du, (random.nextFloat() - .5f) * .018f)
    }
}

/** Shared camera and caller-owned point buffers: no per-star allocations or trig per frame. */
internal fun projectAmbientStars(xing_chen_lie_biao: List<AmbientStar>, width: Float, height: Float,
    yaw: Float, pitch: Float, dian_lie_biao: Array<FloatArray>, ben_di_used: IntArray, elapsedSeconds: Double = 0.0,
    fx: ReactiveVisuals = ReactiveVisuals(), audio: AudioMotion = AudioMotion()) {
    ben_di_used.fill(0)
    if (width <= 0f || height <= 0f || !yaw.isFinite() || !pitch.isFinite()) return
    val ben_di_cy = cos(yaw); val sy = sin(yaw); val cp = cos(pitch); val sp = sin(pitch)
    val unit = minOf(width, height)
    val ben_di_focal = unit * (3.2f - fx.depth * 2f)
    val shi_jian = if (elapsedSeconds.isFinite()) elapsedSeconds else 0.0
    val ben_di_sway = sin(shi_jian * .45).toFloat() * .65f
    val twist = fx.twist * (.25f + sin(shi_jian * .07).toFloat() * .15f)
    val ben_di_expansion = 1f + fx.scatter * .85f + audio.beat * fx.intensity * fx.bassWeight * .045f
    fun drift(position: Float, velocity: Float, extent: Float): Float {
        val kua_du = extent * 2.0
        return (((position + velocity * shi_jian + extent) % kua_du + kua_du) % kua_du - extent).toFloat()
    }
    for (star in xing_chen_lie_biao) {
        val x = (drift(star.x, star.velocityX, 1.8f) + star.velocityY * ben_di_sway + star.z * twist) * width * .38f * ben_di_expansion
        val y = (drift(star.y, star.velocityY, 1.3f) + star.velocityX * ben_di_sway + star.x * twist * .3f + star.velocityY * fx.scatter * 12f) * height * .68f * ben_di_expansion
        val z = drift(star.z, star.velocityZ, 1f) * unit * (.5f + fx.depth * 1.5f)
        val ben_di_rx = x * ben_di_cy + z * sy
        val ben_di_rz = z * ben_di_cy - x * sy
        val ben_di_ry = y * cp - ben_di_rz * sp
        val depth = y * sp + ben_di_rz * cp
        if (ben_di_focal + depth < ben_di_focal * .25f) continue
        val tou_shi = ben_di_focal / (ben_di_focal + depth)
        val xiang_su = width * .5f + ben_di_rx * tou_shi
        val ben_di_py = height * .48f + ben_di_ry * tou_shi
        if (xiang_su < -4f || xiang_su > width + 4f || ben_di_py < -4f || ben_di_py > height + 4f) continue
        val bucket = star.bucket
        val pian_yi = ben_di_used[bucket]
        dian_lie_biao[bucket][pian_yi] = xiang_su
        dian_lie_biao[bucket][pian_yi + 1] = ben_di_py
        ben_di_used[bucket] = pian_yi + 2
    }
}

internal fun ambientStarBuffers(xing_chen_lie_biao: List<AmbientStar>): Array<FloatArray> {
    val ben_di_sizes = IntArray(STAR_BUCKETS)
    for (star in xing_chen_lie_biao) ben_di_sizes[star.bucket] += 2
    return Array(STAR_BUCKETS) { FloatArray(ben_di_sizes[it]) }
}

@Composable
internal fun AmbientParticles(trackId: String, count: Int, phase: State<Double>, drag: LyricStageDrag,
    audio: State<AudioMotion>, fx: ReactiveVisuals, reactive: Boolean) {
    if (count == 0 || !fx.starRiver) return
    val xing_chen_lie_biao = remember(trackId, count) { createAmbientStars(trackId.hashCode(), count) }
    Box(Modifier.fillMaxSize().clipToBounds().clearAndSetSemantics { }.drawWithCache {
        val dian_lie_biao = ambientStarBuffers(xing_chen_lie_biao)
        val ben_di_used = IntArray(STAR_BUCKETS)
        val yan_se_lie_biao = intArrayOf(0xFF6F889F.toInt(), 0xFF92A4BB.toInt(), 0xFF9FBAC8.toInt(), 0xFFBCD0DD.toInt())
        val ben_di_paints = Array(STAR_BUCKETS) { bucket -> Paint(Paint.ANTI_ALIAS_FLAG).apply {
            val ji_chu = androidx.compose.ui.graphics.Color(yan_se_lie_biao[(bucket % 8) / 2])
            color = stageColor(ji_chu, fx.colorTension).toArgb()
            strokeCap = Paint.Cap.ROUND
            strokeWidth = (when (bucket / 8) { 0 -> .50.dp.toPx(); 1 -> .80.dp.toPx(); else -> 1.10.dp.toPx() }) * fx.particleSize
        } }
        val ben_di_glows = Array(STAR_BUCKETS) { bucket -> Paint(ben_di_paints[bucket]).apply { strokeWidth *= 4f } }
        onDrawBehind {
            val shi_jian = phase.value
            val ben_di_sound = if (reactive) audio.value else AudioMotion()
            val xiang_ji = stageCamera(ben_di_sound, fx, reactive)
            // Independent seeded velocities drift through the shared camera without per-frame randomness.
            val yaw = ((drag.rotation.yaw + xiang_ji.yaw) * PI / 180.0 + sin(shi_jian * .025) * .045).toFloat()
            val pitch = ((drag.rotation.pitch + xiang_ji.pitch) * PI / 180.0 + sin(shi_jian * .019) * .025).toFloat()
            projectAmbientStars(xing_chen_lie_biao, size.width, size.height, yaw, pitch, dian_lie_biao, ben_di_used, shi_jian, fx, ben_di_sound)
            drawIntoCanvas { canvas ->
                for (bucket in 0 until STAR_BUCKETS) {
                    val ben_di_twinkle = .96f + sin(shi_jian * .19 + bucket * 1.7).toFloat() * .035f
                    val ben_di_accent = 1f + (ben_di_sound.treble * fx.trebleWeight * .15f + ben_di_sound.beat * fx.bassWeight * .35f) * fx.intensity
                    ben_di_paints[bucket].alpha = ((if (bucket % 2 == 0) 105 else 185) * ben_di_twinkle * ben_di_accent * (1f - fx.backgroundDim * .75f)).roundToInt().coerceIn(0, 255)
                    if (ben_di_used[bucket] > 0) {
                        if (fx.particleGlow && fx.bloom > 0f) {
                            ben_di_glows[bucket].alpha = (ben_di_paints[bucket].alpha * .18f * fx.bloom).roundToInt().coerceIn(0, 255)
                            canvas.nativeCanvas.drawPoints(dian_lie_biao[bucket], 0, ben_di_used[bucket], ben_di_glows[bucket])
                        }
                        canvas.nativeCanvas.drawPoints(dian_lie_biao[bucket], 0, ben_di_used[bucket], ben_di_paints[bucket])
                    }
                }
            }
        }
    })
}
