package cn.toside.music.mobile.vinyl

import kotlin.math.floor

internal fun lyricScrollWindow(cursor: Float, count: Int, radius: Int = 4): IntRange {
    if (count <= 0) return IntRange.EMPTY
    val center = floor(if (cursor.isFinite()) cursor else 0f).toInt().coerceIn(0, count - 1)
    val boundedRadius = radius.coerceIn(4, 16)
    return (center - boundedRadius).coerceAtLeast(0)..(center + boundedRadius).coerceAtMost(count - 1)
}

internal fun lyricRowCenters(heights: IntArray, gap: Float): FloatArray {
    var top = 0f
    return FloatArray(heights.size) { index ->
        val height = heights[index].coerceAtLeast(0)
        val center = top + height / 2f
        top += height + gap
        center
    }
}

/** Interpolate measured centers, including wrapped lines and their translations. */
internal fun lyricCameraCenter(cursor: Float, firstIndex: Int, centers: FloatArray): Float {
    if (centers.isEmpty()) return 0f
    val local = (if (cursor.isFinite()) cursor else firstIndex.toFloat()) - firstIndex
    val lower = floor(local).toInt().coerceIn(0, centers.lastIndex)
    val upper = (lower + 1).coerceAtMost(centers.lastIndex)
    if (local < 0f) return centers.first() + local * ((centers.getOrNull(1) ?: (centers[0] + 80f)) - centers[0])
    if (local > centers.lastIndex) return centers.last() + (local - centers.lastIndex) *
        (centers.last() - (centers.getOrNull(centers.lastIndex - 1) ?: (centers.last() - 80f)))
    return centers[lower] + (centers[upper] - centers[lower]) * (local - lower).coerceIn(0f, 1f)
}

/** Inverse of the measured camera geometry; upward drags browse later lines. */
internal fun lyricDragCursor(cursor: Float, deltaY: Float, count: Int, firstIndex: Int,
    centers: FloatArray, fallbackSpacing: Float): Float {
    if (count <= 0) return 0f
    val current = (if (cursor.isFinite()) cursor else 0f).coerceIn(0f, (count - 1).toFloat())
    if (!deltaY.isFinite()) return current
    val spacing = fallbackSpacing.takeIf { it.isFinite() && it > 0f } ?: 80f
    if (centers.size < 2) return (current - deltaY / spacing).coerceIn(0f, (count - 1).toFloat())
    val target = lyricCameraCenter(current, firstIndex, centers) - deltaY
    val lower = when {
        target < centers.first() -> 0
        target >= centers.last() -> centers.lastIndex - 1
        else -> (0 until centers.lastIndex).first { target < centers[it + 1] }
    }
    val step = (centers[lower + 1] - centers[lower]).coerceAtLeast(1f)
    return (firstIndex + lower + (target - centers[lower]) / step).coerceIn(0f, (count - 1).toFloat())
}
