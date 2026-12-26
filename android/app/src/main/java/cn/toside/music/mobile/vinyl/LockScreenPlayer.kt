package cn.toside.music.mobile.vinyl

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Portrait record + multiple lyric lines, independent of the in-app page/chrome preference. */
@Composable
internal fun LockScreenPlayer(state: VinylPlayerState, clock: VinylRotationClock, onDismiss: () -> Unit) {
    val ben_di_display = state.copy(lyricsVisible = false, lyricDisplayMode = "multiple", lyricAlign = "center",
        lyricFontSize = state.lyricFontSize.coerceAtMost(28f), positionDrivenLyrics = true)
    val zi_ding_yi_bi_zhi = hasPlayerWallpaper(ben_di_display)
    val ben_di_environment = rememberImmersiveEnvironment()
    val suo_ping_pei_zhi = visualConfigForState(ben_di_display)
    val ben_di_policy = resolveAmbientPolicy(suo_ping_pei_zhi, ben_di_environment, ben_di_display.hasTrack)
    val tuo_zhuai = remember(ben_di_display.trackId) { LyricStageDrag() }
    val xiang_wei = rememberAmbientPhase(ben_di_display.trackId, ben_di_policy.animate && ben_di_display.isPlaying && !zi_ding_yi_bi_zhi, ben_di_display.reactiveVisuals.speed)
    val yin_pin = rememberAudioMotion(ben_di_display.trackId, ben_di_policy.colorMotion, ben_di_display.isPlaying, ben_di_display.reactiveVisuals, ben_di_display.seekRevision)
    val feng_mian = rememberPlayerArtwork(ben_di_display)
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        if (zi_ding_yi_bi_zhi) {
            PlayerWallpaper(ben_di_display)
            // Keep metadata and the quiet lyric rows readable over busy or bright media.
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(
                Color.Black.copy(alpha = .12f), Color.Black.copy(alpha = .18f), Color.Black.copy(alpha = .60f)))))
            if (ben_di_display.immersiveVisualsEnabled && ben_di_display.reactiveVisuals.backgroundDim > 0f)
                Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = ben_di_display.reactiveVisuals.backgroundDim * .5f)))
        } else {
            CosmicStarfieldHost(
                trackId = ben_di_display.trackId,
                visualConfig = suo_ping_pei_zhi,
                environment = ben_di_environment,
                stageVisible = ben_di_display.hasTrack,
                playing = ben_di_display.isPlaying,
                lyricColor = Color(lyricColorArgb(ben_di_display.lyricColor)),
                phase = xiang_wei,
                drag = tuo_zhuai,
                audio = yin_pin,
                fx = ben_di_display.reactiveVisuals,
                policy = ben_di_policy,
                readRegion = CosmicReadRegion.LockScreen,
                lockScreen = true,
            )
        }
        if (ben_di_policy.colorMotion) ReactiveSoundscape(yin_pin, xiang_wei, ben_di_display.reactiveVisuals, Color(lyricColorArgb(ben_di_display.lyricColor)))
        Column(Modifier.fillMaxSize().padding(start = ben_di_display.startInset.dp, end = ben_di_display.endInset.dp,
            top = ben_di_display.topInset.dp, bottom = ben_di_display.bottomInset.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            if (ben_di_display.demo) PageText("界面测试 · 无音频", style = TextStyle(color = Color.Gray, fontSize = 12.sp))
            Spacer(Modifier.height(4.dp))
            Box(Modifier.fillMaxWidth()) {
                Column(Modifier.fillMaxWidth().padding(horizontal = 56.dp, vertical = 6.dp),
                    horizontalAlignment = Alignment.CenterHorizontally) {
                    PageText(ben_di_display.title, maxLines = 2, overflow = TextOverflow.Ellipsis,
                        style = TextStyle(color = Color.White, fontSize = 20.sp, lineHeight = 27.sp,
                            fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center))
                    if (ben_di_display.artist.isNotBlank()) PageText(ben_di_display.artist,
                        modifier = Modifier.padding(top = 6.dp), maxLines = 1, overflow = TextOverflow.Ellipsis,
                        style = TextStyle(color = Color.White.copy(alpha = .62f), fontSize = 14.sp,
                            textAlign = TextAlign.Center))
                }
                Box(Modifier.align(Alignment.CenterStart).size(48.dp)
                    .clickable(role = Role.Button, onClickLabel = "返回系统锁屏", onClick = onDismiss)
                    .semantics { contentDescription = "返回系统锁屏" }, contentAlignment = Alignment.Center) {
                    PageText("‹", style = TextStyle(color = Color.White.copy(alpha = .65f), fontSize = 30.sp))
                }
            }
            BoxWithConstraints(Modifier.weight(.85f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                val ben_di_diameter = minOf(maxWidth * .88f, maxHeight - 8.dp).coerceAtLeast(48.dp)
                VinylRecord(ben_di_display, ben_di_diameter, clock, feng_mian)
            }
            Spacer(Modifier.height(8.dp))
            ImmersiveLyricStage(ben_di_display, tuo_zhuai, ben_di_policy.lyricMotion, Modifier.weight(1.15f).fillMaxWidth(),
                yin_pin, xiang_wei, pulseEnabled = ben_di_policy.lyricPulse)
            Spacer(Modifier.height(4.dp))
        }
    }
}
