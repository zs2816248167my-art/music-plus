package cn.toside.music.mobile.vinyl

import androidx.compose.ui.graphics.Color

/** 由现有播放器提供的状态值；当前界面从不自行创建音频引擎。 */
data class VinylPlayerState(
    val trackId: String = "",
    val title: String = "还没有播放的歌曲",
    val artist: String = "从搜索或我的音乐中选择一首歌曲",
    val artwork: String? = null,
    val artworkUserAgent: String = "",
    val isPlaying: Boolean = false,
    val hasTrack: Boolean = false,
    val isStopped: Boolean = true,
    val position: Double = 0.0,
    val duration: Double = 0.0,
    val playbackRate: Double = 1.0,
    val favorite: Boolean = false,
    val status: String = "选择歌曲后即可播放",
    val topInset: Float = 0f,
    val bottomInset: Float = 0f,
    val startInset: Float = 0f,
    val endInset: Float = 0f,
    val demo: Boolean = false,
    val lyricsVisible: Boolean = false,
    val lyrics: List<VinylLyricLine> = emptyList(),
    val activeLyric: Int = -1,
    val positionDrivenLyrics: Boolean = false,
    val seekRevision: Int = 0,
    val immersiveVisualsEnabled: Boolean = true,
    val reactiveVisuals: ReactiveVisuals = ReactiveVisuals(),
    val particleQuality: String = "auto",
    val lyricMotionEnabled: Boolean = true,
    val lyricPulseEnabled: Boolean = true,
    val starPulseEnabled: Boolean = true,
    val lyricDisplayMode: String = "single",
    val lyricColor: String = "#A8F6FF",
    val lyricFontSize: Float = 40f,
    val lyricFontFamily: String = "system",
    val pageFontFamily: String = "system",
    val pageFontColor: String = "",
    val lyricAlign: String = "center",
    val backgroundMotion: Boolean = true,
    val respectReducedMotion: Boolean = true,
    val wallpaperPath: String = "",
    val wallpaperKind: String = "none",
    val wallpaperScope: String = "all",
    val playMode: String = "listLoop",
    val lyricTrackId: String = "",
)

data class VinylLyricWord(val start: Int, val end: Int, val startTime: Double, val endTime: Double)
data class VinylLyricLine(val time: Double, val text: String, val translation: String = "", val words: List<VinylLyricWord> = emptyList())
data class VinylLyricsUpdate(val trackId: String, val lines: List<VinylLyricLine>)

internal fun mergeVinylPlayerUpdate(
    previous: VinylPlayerState,
    updated: VinylPlayerState,
    pendingLyrics: VinylLyricsUpdate? = null,
): VinylPlayerState {
    val dang_qian_zhuang_tai = if (previous.trackId == updated.trackId) {
        updated.copy(lyrics = previous.lyrics, lyricTrackId = previous.lyricTrackId)
    } else {
        updated.copy(lyrics = emptyList(), lyricTrackId = updated.trackId)
    }
    val pi_pei_ge_ci = pendingLyrics?.takeIf { dai_chu_li_ge_ci -> dai_chu_li_ge_ci.trackId == updated.trackId }
        ?: return dang_qian_zhuang_tai
    return dang_qian_zhuang_tai.copy(lyrics = pi_pei_ge_ci.lines, lyricTrackId = pi_pei_ge_ci.trackId)
}

object VinylPalette {
    val Top = Color(0xFF625D65)
    val Middle = Color(0xFF49464D)
    val Bottom = Color(0xFF2A292D)
    val White = Color(0xFFF3F4F6)
    val Muted = Color(0xFFAAA6AD)
    val Red = Color(0xFFFF4055)
}

typealias PlayerAction = (action: String, value: Double) -> Unit
