package cn.toside.music.mobile.vinyl

internal data class LyricViewportTypography(val fontSp: Float, val gapDp: Float) {
    val translationSp: Float get() = (fontSp * .52f).coerceIn(10f, 22f)
}

/** Sizes use the unobscured viewport and the user's preferred font size. */
internal fun lyricViewportTypography(widthDp: Float, heightDp: Float, preferredFontSp: Float,
    fontScale: Float, multiple: Boolean): LyricViewportTypography {
    val suo_fang = fontScale.coerceAtLeast(.5f)
    val kuan_du = widthDp.coerceAtLeast(1f)
    val gao_du = heightDp.coerceAtLeast(1f)
    val ben_di_preferred = preferredFontSp.coerceIn(12f, 80f)
    val zi_ti = if (multiple) {
        // About seven ordinary rows; wrapped/translated rows retain their measured height.
        minOf(ben_di_preferred, kuan_du / (9f * suo_fang), gao_du / (12f * suo_fang)).coerceAtLeast(12f)
    } else minOf(ben_di_preferred * (gao_du / 240f).coerceIn(.7f, 1.2f), kuan_du / (7f * suo_fang)).coerceAtLeast(12f)
    val jian_ju = if (multiple) ((gao_du - 7f * zi_ti * suo_fang * 1.38f) / 6f).coerceIn(4f, 24f) else 0f
    return LyricViewportTypography(zi_ti, jian_ju)
}
