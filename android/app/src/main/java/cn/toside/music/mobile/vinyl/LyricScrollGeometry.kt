package cn.toside.music.mobile.vinyl

import kotlin.math.floor

internal fun lyricScrollWindow(cursor: Float, count: Int, radius: Int = 4): IntRange {
    if (count <= 0) return IntRange.EMPTY
    val zhong_xin = floor(if (cursor.isFinite()) cursor else 0f).toInt().coerceIn(0, count - 1)
    val bounded_ban_jing = radius.coerceIn(4, 16)
    return (zhong_xin - bounded_ban_jing).coerceAtLeast(0)..(zhong_xin + bounded_ban_jing).coerceAtMost(count - 1)
}

internal fun lyricRowCenters(heights: IntArray, gap: Float): FloatArray {
    var ding_bu = 0f
    return FloatArray(heights.size) { index ->
        val gao_du = heights[index].coerceAtLeast(0)
        val zhong_xin = ding_bu + gao_du / 2f
        ding_bu += gao_du + gap
        zhong_xin
    }
}

/** Interpolate measured centers, including wrapped lines and their translations. */
internal fun lyricCameraCenter(cursor: Float, firstIndex: Int, centers: FloatArray): Float {
    if (centers.isEmpty()) return 0f
    val ben_di = (if (cursor.isFinite()) cursor else firstIndex.toFloat()) - firstIndex
    val ben_di_lower = floor(ben_di).toInt().coerceIn(0, centers.lastIndex)
    val ben_di_upper = (ben_di_lower + 1).coerceAtMost(centers.lastIndex)
    if (ben_di < 0f) return centers.first() + ben_di * ((centers.getOrNull(1) ?: (centers[0] + 80f)) - centers[0])
    if (ben_di > centers.lastIndex) return centers.last() + (ben_di - centers.lastIndex) *
        (centers.last() - (centers.getOrNull(centers.lastIndex - 1) ?: (centers.last() - 80f)))
    return centers[ben_di_lower] + (centers[ben_di_upper] - centers[ben_di_lower]) * (ben_di - ben_di_lower).coerceIn(0f, 1f)
}

/** Inverse of the measured camera geometry; upward drags browse later lines. */
internal fun lyricDragCursor(cursor: Float, deltaY: Float, count: Int, firstIndex: Int,
    centers: FloatArray, fallbackSpacing: Float): Float {
    if (count <= 0) return 0f
    val dang_qian = (if (cursor.isFinite()) cursor else 0f).coerceIn(0f, (count - 1).toFloat())
    if (!deltaY.isFinite()) return dang_qian
    val jian_ju = fallbackSpacing.takeIf { it.isFinite() && it > 0f } ?: 80f
    if (centers.size < 2) return (dang_qian - deltaY / jian_ju).coerceIn(0f, (count - 1).toFloat())
    val mu_biao = lyricCameraCenter(dang_qian, firstIndex, centers) - deltaY
    val ben_di_lower = when {
        mu_biao < centers.first() -> 0
        mu_biao >= centers.last() -> centers.lastIndex - 1
        else -> (0 until centers.lastIndex).first { mu_biao < centers[it + 1] }
    }
    val bu_chang = (centers[ben_di_lower + 1] - centers[ben_di_lower]).coerceAtLeast(1f)
    return (firstIndex + ben_di_lower + (mu_biao - centers[ben_di_lower]) / bu_chang).coerceIn(0f, (count - 1).toFloat())
}
