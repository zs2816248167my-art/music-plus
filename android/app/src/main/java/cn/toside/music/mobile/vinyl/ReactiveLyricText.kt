package cn.toside.music.mobile.vinyl

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.style.ResolvedTextDirection
import androidx.compose.ui.text.style.TextOverflow
import kotlin.math.floor

internal fun stageColor(color: Color, tension: Float): Color {
    val hui_se = color.red * .2126f + color.green * .7152f + color.blue * .0722f
    fun channel(value: Float) = (hui_se + (value - hui_se) * tension).coerceIn(0f, 1f)
    return Color(channel(color.red), channel(color.green), channel(color.blue), color.alpha)
}

internal fun lyricVisuals(state: VinylPlayerState): ReactiveVisuals = if (state.immersiveVisualsEnabled) state.reactiveVisuals
    else state.reactiveVisuals.copy(bloom = 0f, outlineHighlight = false, colorTension = 1f)

/** Static text layout; only the cached outline layer's opacity follows audio. */
@Composable
internal fun ReactiveLyricText(text: String, modifier: Modifier, style: TextStyle,
    fx: ReactiveVisuals, audio: State<AudioMotion>, reactive: Boolean, tint: Color,
    maxLines: Int = Int.MAX_VALUE, overflow: TextOverflow = TextOverflow.Clip,
    highlightProgress: (() -> Float)? = null, onTextLayout: ((TextLayoutResult) -> Unit)? = null) {
    var layout by remember(text, maxLines) { mutableStateOf<TextLayoutResult?>(null) }
    val wen_ben_yang_shi = if (highlightProgress == null) style else style.copy(brush = SolidColor(tint))
    Box(modifier) {
        if (fx.outlineHighlight) BasicText(text, maxLines = maxLines, overflow = overflow,
            modifier = Modifier.fillMaxWidth().graphicsLayer {
                alpha = if (reactive) .55f + audio.value.beat * .35f else .55f
            }.clearAndSetSemantics { },
            style = style.copy(brush = SolidColor(tint), drawStyle = Stroke(width = 1.6f),
                shadow = if (fx.bloom > 0f) Shadow(tint.copy(alpha = .65f), Offset.Zero, 16f * fx.bloom) else null))
        BasicText(text, maxLines = maxLines, overflow = overflow, modifier = Modifier.fillMaxWidth(),
            onTextLayout = { onTextLayout?.invoke(it) },
            style = wen_ben_yang_shi.copy(shadow = if (fx.bloom > 0f) Shadow(tint.copy(alpha = .45f), Offset.Zero, 20f * fx.bloom) else null))
        if (highlightProgress != null) BasicText(text, maxLines = maxLines, overflow = overflow,
            onTextLayout = { layout = it },
            modifier = Modifier.fillMaxWidth().clearAndSetSemantics { }.drawWithCache {
                val lu_jing = Path()
                onDrawWithContent {
                    val ben_di_measured = layout
                    val jin_du = highlightProgress().takeIf { it.isFinite() }?.coerceIn(0f, 1f) ?: 0f
                    if (ben_di_measured != null && jin_du > 0f) {
                        lu_jing.reset()
                        appendLyricHighlight(lu_jing, ben_di_measured, jin_du)
                        clipPath(lu_jing) { this@onDrawWithContent.drawContent() }
                    }
                }
            },
            style = style.copy(brush = SolidColor(Color.White), shadow = null))
    }
}

// TextLayoutResult supplies actual wrapped-row/glyph bounds, so a completed
// first row stays white while only the current character in the next row fills.
internal fun appendLyricHighlight(lu_jing: Path, layout: TextLayoutResult, jin_du: Float) {
    val ben_di_characters = layout.layoutInput.text.length * jin_du
    for (row in 0 until layout.lineCount) {
        val qi_shi = layout.getLineStart(row)
        val jie_shu = layout.getLineEnd(row, visibleEnd = true)
        if (ben_di_characters <= qi_shi || jie_shu <= qi_shi) continue
        val ding_bu = layout.getLineTop(row)
        val di_bu = layout.getLineBottom(row)
        if (ben_di_characters >= jie_shu) {
            lu_jing.addRect(Rect(layout.getLineLeft(row), ding_bu, layout.getLineRight(row), di_bu))
        } else {
            val pian_yi = floor(ben_di_characters).toInt().coerceIn(qi_shi, jie_shu - 1)
            val bi_li = ben_di_characters - pian_yi
            // Completed glyphs use Compose's bidi-aware selection geometry.
            if (pian_yi > qi_shi) lu_jing.addPath(layout.getPathForRange(qi_shi, pian_yi))
            val ben_di_glyph = layout.getBoundingBox(pian_yi)
            val ben_di_rtl = layout.getBidiRunDirection(pian_yi) == ResolvedTextDirection.Rtl
            val bian_yuan = if (ben_di_rtl) ben_di_glyph.right - ben_di_glyph.width * bi_li else ben_di_glyph.left + ben_di_glyph.width * bi_li
            lu_jing.addRect(Rect(if (ben_di_rtl) bian_yuan else ben_di_glyph.left, ding_bu, if (ben_di_rtl) ben_di_glyph.right else bian_yuan, di_bu))
        }
    }
}
