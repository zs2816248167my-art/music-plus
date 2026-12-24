package cn.toside.music.mobile.vinyl

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import kotlin.math.*

/** 32 logarithmic PCM bands form a perspective grid. No procedural replacement for missing audio. */
@Composable
internal fun ReactiveSoundscape(audio: State<AudioMotion>, phase: State<Double>, fx: ReactiveVisuals, tint: Color) {
    if (!fx.spectrumEnabled && !fx.terrainEnabled) return
    Box(Modifier.fillMaxSize().clearAndSetSemantics { }.drawWithCache {
        val lu_jing = Path()
        val yan_se = stageColor(tint, fx.colorTension)
        onDrawBehind {
            val zhen = audio.value
            fun band(index: Int): Float {
                val quan_zhong = when { index < 11 -> fx.bassWeight; index < 25 -> fx.midWeight; else -> fx.trebleWeight }
                return (zhen.spectrum.getOrElse(index) { 0f } * quan_zhong).coerceIn(0f, 1.5f)
            }
            val alpha = (1f - fx.backgroundDim * .85f)
            if (fx.terrainEnabled) {
                val ji_chu_zong_zuo_biao = size.height * fx.terrainOffset
                val shen_du = size.height * (.08f + fx.terrainDepth * .26f)
                val ben_di_travel = (phase.value * .25 % 1.0).toFloat()
                for (row in 0..12) {
                    val tou_shi = ((row + ben_di_travel) / 13f).coerceIn(0f, 1f)
                    val width = size.width * (.25f + tou_shi * 1.1f)
                    val y = ji_chu_zong_zuo_biao - shen_du + shen_du * tou_shi * tou_shi
                    lu_jing.reset()
                    for (i in 0..31) {
                        val x = size.width * .5f + (i / 31f - .5f) * width
                        val height = band(i) * size.height * .10f * fx.terrainHeight * (.25f + tou_shi * .75f)
                        if (i == 0) lu_jing.moveTo(x, y - height) else lu_jing.lineTo(x, y - height)
                    }
                    if (fx.particleGlow && fx.bloom > 0f) drawPath(lu_jing, yan_se.copy(alpha = .07f * alpha * fx.bloom), style = Stroke(5.dp.toPx()))
                    drawPath(lu_jing, yan_se.copy(alpha = (.08f + tou_shi * .32f) * alpha), style = Stroke((.5f + tou_shi * .7f).dp.toPx()))
                }
            }
            if (fx.spectrumEnabled) {
                val width = size.width * .68f
                val di_bu = size.height * .78f
                val jian_ju = width / 32f
                for (i in 0..31) {
                    val x = (size.width - width) * .5f + jian_ju * (i + .5f)
                    val height = band(i) * size.height * .047f
                    if (height > .1f) drawLine(yan_se.copy(alpha = .48f * alpha), Offset(x, di_bu), Offset(x, di_bu - height), jian_ju * .36f, StrokeCap.Round)
                }
            }
        }
    })
}
