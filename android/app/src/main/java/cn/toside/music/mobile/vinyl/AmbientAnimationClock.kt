package cn.toside.music.mobile.vinyl

/** 仅用于氛围视觉动画计时；绝不用于音频播放进度或当前激活歌词判定。 */
internal class AmbientAnimationClock {
    var seconds = 0.0
        private set
    private var shang_ci_zhen_shi_jian: Long? = null
    fun pause() { shang_ci_zhen_shi_jian = null }
    fun frame(timeNanos: Long, speed: Double = 1.0): Double {
        shang_ci_zhen_shi_jian?.let { shang_yi_zhen_na_miao ->
            seconds += ((timeNanos - shang_yi_zhen_na_miao).coerceAtLeast(0L) / 1_000_000_000.0)
                .coerceAtMost(.05) * speed.coerceIn(0.0, 3.0)
        }
        shang_ci_zhen_shi_jian = timeNanos
        return seconds
    }
}
