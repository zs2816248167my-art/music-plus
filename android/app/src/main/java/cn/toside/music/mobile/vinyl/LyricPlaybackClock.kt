package cn.toside.music.mobile.vinyl

import android.os.SystemClock
import androidx.compose.runtime.*

/** 按帧插值推算平滑的歌词播放时间位置。 */
@Composable
internal fun rememberLyricPlaybackPosition(state: VinylPlayerState): State<Double> {
    val bo_fang_wei_zhi_zhuang_tai = remember(state.trackId) { mutableDoubleStateOf(state.position) }
    LaunchedEffect(state.trackId, state.position, state.isPlaying, state.playbackRate, state.seekRevision) {
        bo_fang_wei_zhi_zhuang_tai.doubleValue = state.position
        if (!state.isPlaying) return@LaunchedEffect
        val qi_shi_mao_dian_na_miao = SystemClock.elapsedRealtimeNanos()
        while (true) withFrameNanos {
            bo_fang_wei_zhi_zhuang_tai.doubleValue = lyricInterpolatedPosition(
                state.position,
                (SystemClock.elapsedRealtimeNanos() - qi_shi_mao_dian_na_miao) / 1_000_000_000.0,
                true,
                state.playbackRate,
            )
        }
    }
    return bo_fang_wei_zhi_zhuang_tai
}
