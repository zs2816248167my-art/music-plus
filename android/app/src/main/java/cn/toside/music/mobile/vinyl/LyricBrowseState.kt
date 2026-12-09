package cn.toside.music.mobile.vinyl

import androidx.compose.runtime.Stable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.dp
import kotlin.math.roundToInt

/** Browsing moves the lyric viewport without changing the audio position. */
@Stable
internal class LyricBrowseState {
    var cursor by mutableStateOf<Float?>(null)
        private set
    var dragging by mutableStateOf(false)
        private set
    var pressed by mutableStateOf(false)
    val selectedIndex: Int? get() = cursor?.roundToInt()

    // Measurements are read by the gesture handler, not observed as composition state.
    var displayedCursor = 0f
    var firstMeasuredIndex = 0
    var measuredCenters = floatArrayOf()
    var stageCoordinates: LayoutCoordinates? = null
    var viewportCoordinates: LayoutCoordinates? = null
    val touchTargets = mutableSetOf<LyricTouchTarget>()

    fun touchesLyrics(position: Offset): Boolean {
        val stage = stageCoordinates?.takeIf { it.isAttached } ?: return false
        val viewport = viewportCoordinates?.takeIf { it.isAttached } ?: return false
        val local = viewport.localPositionOf(stage, position)
        if (local.x !in 0f..viewport.size.width.toFloat() || local.y !in 0f..viewport.size.height.toFloat()) return false
        return touchTargets.any { it.contains(stage, position) }
    }

    fun begin(count: Int) {
        if (count <= 0) return
        cursor = displayedCursor.coerceIn(0f, (count - 1).toFloat())
        dragging = true
    }

    fun scrollBy(deltaY: Float, count: Int, fallbackSpacing: Float) {
        val current = cursor ?: return
        cursor = lyricDragCursor(current, deltaY, count, firstMeasuredIndex, measuredCenters, fallbackSpacing)
    }

    fun finish() {
        cursor = cursor?.roundToInt()?.toFloat()
        dragging = false
    }

    fun resume() {
        cursor = null
        dragging = false
    }
}

/** Each wrapped text row contributes its actual bounds, leaving side margins and gaps free. */
internal class LyricTouchTarget(val padding: Float) {
    var coordinates: LayoutCoordinates? = null
    var layout: TextLayoutResult? = null

    fun contains(stage: LayoutCoordinates, position: Offset): Boolean {
        val text = coordinates?.takeIf { it.isAttached } ?: return false
        val measured = layout ?: return false
        val local = text.localPositionOf(stage, position)
        return (0 until measured.lineCount).any { row ->
            measured.getLineEnd(row, visibleEnd = true) > measured.getLineStart(row) &&
                local.x >= measured.getLineLeft(row) - padding && local.x <= measured.getLineRight(row) + padding &&
                local.y >= measured.getLineTop(row) - padding && local.y <= measured.getLineBottom(row) + padding
        }
    }
}

@Composable
internal fun rememberLyricTouchTarget(browse: LyricBrowseState?): LyricTouchTarget? {
    if (browse == null) return null
    val padding = with(LocalDensity.current) { 6.dp.toPx() }
    val target = remember(browse, padding) { LyricTouchTarget(padding) }
    DisposableEffect(browse, target) {
        browse.touchTargets.add(target)
        onDispose { browse.touchTargets.remove(target) }
    }
    return target
}

internal fun Modifier.lyricTouchTarget(target: LyricTouchTarget?): Modifier =
    if (target == null) this else onGloballyPositioned { target.coordinates = it }
