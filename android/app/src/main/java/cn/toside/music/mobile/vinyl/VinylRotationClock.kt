package cn.toside.music.mobile.vinyl

/** 纯单调递增旋转时钟；暂停仅丢弃帧间隔，绝不清空已累计的旋转角度。 */
class VinylRotationClock(initialAngle: Double = 0.0) {
    var angle: Double = initialAngle
        private set
    private var shang_ci_zhen_shi_jian: Long? = null

    fun pause() { shang_ci_zhen_shi_jian = null }

    fun frame(timeNanos: Long): Float {
        shang_ci_zhen_shi_jian?.let { shang_yi_zhen_na_miao ->
            val jing_guo_na_miao = (timeNanos - shang_yi_zhen_na_miao).coerceAtLeast(0L)
            angle = (angle + jing_guo_na_miao / 1_000_000_000.0 * 30.0) % 360.0
        }
        shang_ci_zhen_shi_jian = timeNanos
        return angle.toFloat()
    }
}
