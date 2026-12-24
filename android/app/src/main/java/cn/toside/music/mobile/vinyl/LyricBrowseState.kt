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

/** 歌词浏览仅移动歌词视口位置，不会直接修改音频播放进度。 */
@Stable
internal class LyricBrowseState {
    var cursor by mutableStateOf<Float?>(null)
        private set
    var dragging by mutableStateOf(false)
        private set
    var pressed by mutableStateOf(false)
    val selectedIndex: Int? get() = cursor?.roundToInt()

    // 测量数据由手势处理器直接读取，不作为重组观察状态。
    var displayedCursor = 0f
    var firstMeasuredIndex = 0
    var measuredCenters = floatArrayOf()
    var stageCoordinates: LayoutCoordinates? = null
    var viewportCoordinates: LayoutCoordinates? = null
    val touchTargets = mutableSetOf<LyricTouchTarget>()

    fun touchesLyrics(position: Offset): Boolean {
        val wu_tai_zuo_biao = stageCoordinates?.takeIf { zuo_biao -> zuo_biao.isAttached } ?: return false
        val shi_kou_zuo_biao = viewportCoordinates?.takeIf { zuo_biao -> zuo_biao.isAttached } ?: return false
        val ju_bu_wei_zhi = shi_kou_zuo_biao.localPositionOf(wu_tai_zuo_biao, position)
        if (ju_bu_wei_zhi.x !in 0f..shi_kou_zuo_biao.size.width.toFloat() ||
            ju_bu_wei_zhi.y !in 0f..shi_kou_zuo_biao.size.height.toFloat()) {
            return false
        }
        return touchTargets.any { chu_kong_mu_biao -> chu_kong_mu_biao.contains(wu_tai_zuo_biao, position) }
    }

    fun begin(count: Int) {
        if (count <= 0) return
        cursor = displayedCursor.coerceIn(0f, (count - 1).toFloat())
        dragging = true
    }

    fun scrollBy(deltaY: Float, count: Int, fallbackSpacing: Float) {
        val dang_qian_you_biao = cursor ?: return
        cursor = lyricDragCursor(dang_qian_you_biao, deltaY, count, firstMeasuredIndex, measuredCenters, fallbackSpacing)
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

/** 每一折行文本均贡献其真实排版边界，从而留出两侧边距与行间空白供其他手势穿透。 */
internal class LyricTouchTarget(val padding: Float) {
    var coordinates: LayoutCoordinates? = null
    var layout: TextLayoutResult? = null

    fun contains(stage: LayoutCoordinates, position: Offset): Boolean {
        val wen_ben_zuo_biao = coordinates?.takeIf { zuo_biao -> zuo_biao.isAttached } ?: return false
        val ce_liang_bu_ju = layout ?: return false
        val ju_bu_wei_zhi = wen_ben_zuo_biao.localPositionOf(stage, position)
        return (0 until ce_liang_bu_ju.lineCount).any { hang_hao ->
            ce_liang_bu_ju.getLineEnd(hang_hao, visibleEnd = true) > ce_liang_bu_ju.getLineStart(hang_hao) &&
                ju_bu_wei_zhi.x >= ce_liang_bu_ju.getLineLeft(hang_hao) - padding &&
                ju_bu_wei_zhi.x <= ce_liang_bu_ju.getLineRight(hang_hao) + padding &&
                ju_bu_wei_zhi.y >= ce_liang_bu_ju.getLineTop(hang_hao) - padding &&
                ju_bu_wei_zhi.y <= ce_liang_bu_ju.getLineBottom(hang_hao) + padding
        }
    }
}

@Composable
internal fun rememberLyricTouchTarget(browse: LyricBrowseState?): LyricTouchTarget? {
    if (browse == null) return null
    val chu_kong_nei_bian_ju = with(LocalDensity.current) { 6.dp.toPx() }
    val chu_kong_mu_biao = remember(browse, chu_kong_nei_bian_ju) { LyricTouchTarget(chu_kong_nei_bian_ju) }
    DisposableEffect(browse, chu_kong_mu_biao) {
        browse.touchTargets.add(chu_kong_mu_biao)
        onDispose { browse.touchTargets.remove(chu_kong_mu_biao) }
    }
    return chu_kong_mu_biao
}

internal fun Modifier.lyricTouchTarget(target: LyricTouchTarget?): Modifier =
    if (target == null) this else onGloballyPositioned { bu_ju_zuo_biao -> target.coordinates = bu_ju_zuo_biao }
