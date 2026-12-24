package cn.toside.music.mobile.vinyl

/** Millisecond LRC timestamps become seconds only at the existing seek action boundary. */
internal fun lyricSeekSeconds(timeMs: Double, durationSeconds: Double, hasTrack: Boolean): Double? {
    if (!hasTrack || !timeMs.isFinite() || timeMs < 0 || !durationSeconds.isFinite() || durationSeconds <= 0) return null
    val miao_shu = timeMs / 1000.0
    return miao_shu.takeIf { it <= durationSeconds }
}

internal fun lyricSeekAtIndex(lines: List<VinylLyricLine>, index: Int, duration: Double, hasTrack: Boolean): Double? =
    lines.getOrNull(index)?.let { lyricSeekSeconds(it.time, duration, hasTrack) }

/** Resolves the displayed line from player time, matching the lyric parser's 100 ms offset. */
internal fun lyricIndexAtPosition(lines: List<VinylLyricLine>, positionSeconds: Double): Int {
    if (lines.isEmpty() || !positionSeconds.isFinite() || positionSeconds < 0) return -1
    val wei_zhi_hao_miao = positionSeconds * 1000.0 + 100.0
    var huo_yue = -1
    for (index in lines.indices) {
        val time = lines[index].time
        if (time.isFinite() && time <= wei_zhi_hao_miao) huo_yue = index
    }
    return huo_yue
}

/**
 * Returns the fraction of a lyric line highlighted from left to right.
 * LRC timestamps are milliseconds; playback position and duration are seconds.
 */
internal fun lyricHighlightProgress(
    lines: List<VinylLyricLine>,
    index: Int,
    positionSeconds: Double,
    durationSeconds: Double,
    activeIndex: Int,
): Float {
    if (index !in lines.indices || !positionSeconds.isFinite() || positionSeconds < 0 ||
        activeIndex !in lines.indices) return 0f
    val hang = lines[index]
    if (hang.words.isNotEmpty() && hang.text.isNotEmpty()) {
        val dang_qian_shi_jian = positionSeconds * 1000.0
        var ben_di_characters = 0.0
        for (word in hang.words) {
            if (dang_qian_shi_jian < word.startTime) break
            if (dang_qian_shi_jian >= word.endTime) ben_di_characters = word.end.toDouble()
            else {
                ben_di_characters = word.start + (word.end - word.start) * ((dang_qian_shi_jian - word.startTime) / (word.endTime - word.startTime))
                break
            }
        }
        return (ben_di_characters / hang.text.length).toFloat().coerceIn(0f, 1f)
    }
    if (index < activeIndex) return 1f
    if (index > activeIndex) return 0f

    val start = lines[index].time
    if (!start.isFinite() || start < 0) return 0f
    val end = lines.asSequence().drop(index + 1)
        .map { it.time }
        .firstOrNull { it.isFinite() && it > start }
        ?: if (durationSeconds.isFinite() && durationSeconds * 1000.0 > start) durationSeconds * 1000.0 else return 0f
    if (end <= start) return 0f
    return (((positionSeconds * 1000.0 - start) / (end - start)).toFloat()).coerceIn(0f, 1f)
}

// Interpolate only between frequent, player-confirmed samples. A missing sample
// freezes the sweep after 650 ms; pause, buffering and seek use the anchor itself.
internal fun lyricInterpolatedPosition(position: Double, elapsedSeconds: Double, playing: Boolean, rate: Double): Double {
    if (!position.isFinite() || position < 0) return 0.0
    if (!playing || !elapsedSeconds.isFinite() || !rate.isFinite()) return position
    return position + elapsedSeconds.coerceIn(0.0, .65) * rate.coerceIn(.25, 4.0)
}
