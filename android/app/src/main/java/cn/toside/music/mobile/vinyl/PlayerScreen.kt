package cn.toside.music.mobile.vinyl

import android.util.Log
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import cn.toside.music.mobile.vinyl.PageText as BasicText
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.text.TextStyle
import kotlinx.coroutines.delay
import cn.toside.music.mobile.BuildConfig
import coil.compose.AsyncImagePainter
import kotlin.math.max
import kotlin.math.min
import kotlin.math.abs
import kotlin.math.roundToInt

@Composable
internal fun PlayerScreen(state: VinylPlayerState, clock: VinylRotationClock = remember { VinylRotationClock() },
    visualConfig: ImmersiveVisualConfig = visualConfigForState(state), onAction: PlayerAction = { _, _ -> }) {
    val record_tuo_zhuai = remember(state.trackId) { LyricStageDrag() }
    val ge_ci_tuo_zhuai = remember(state.trackId) { LyricStageDrag() }
    val tuo_zhuai = if (state.lyricsVisible) ge_ci_tuo_zhuai else record_tuo_zhuai
    val ben_di_environment = rememberImmersiveEnvironment()
    val policy = resolveAmbientPolicy(visualConfig, ben_di_environment, state.hasTrack)
    LaunchedEffect(policy, state.lyricsVisible) {
        if (BuildConfig.DEBUG) Log.d("ImmersivePolicy", "lyrics=${state.lyricsVisible} animate=${policy.animate} particles=${policy.particleCount} lyricMotion=${policy.lyricMotion}")
    }
    val feng_mian = rememberPlayerArtwork(state)
    val zi_ding_yi_bi_zhi = hasPlayerWallpaper(state)
    val ben_di_fx = state.reactiveVisuals
    val xiang_wei = rememberAmbientPhase(state.trackId, policy.animate && state.hasTrack && !zi_ding_yi_bi_zhi && state.isPlaying, ben_di_fx.speed)
    val mai_chong = policy.lyricPulse
    val ge_ci_xiang_wei = xiang_wei
    val yin_pin = rememberAudioMotion(state.trackId, state.hasTrack && policy.colorMotion, state.isPlaying, ben_di_fx, state.seekRevision)
    var chromeVisible by remember { mutableStateOf(true) }
    var chromeLocked by remember { mutableStateOf(false) }
    var interactionVersion by remember { mutableIntStateOf(0) }
    var progressDraggingPage by remember { mutableStateOf<Boolean?>(null) }
    val progressDragging = progressDraggingPage != null
    val showChrome: () -> Unit = {
        chromeVisible = true
        interactionVersion++
        Unit
    }
    val hide_chrome: () -> Unit = {
        if (!chromeLocked) {
            chromeVisible = false
            if (BuildConfig.DEBUG) Log.d("PlayerChrome", "hidden=tap")
        }
        Unit
    }
    val switchPage = { onAction("lyrics", if (state.lyricsVisible) 0.0 else 1.0) }
    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(VinylPalette.Top, VinylPalette.Middle, VinylPalette.Bottom)))) {
        BoxWithConstraints(Modifier.fillMaxSize()) {
            val landscape = maxWidth > maxHeight
            val yue_du_qu = when {
                state.lyricsVisible && state.lyricDisplayMode == "single" -> CosmicReadRegion.FullLyricsSingle
                state.lyricsVisible -> CosmicReadRegion.FullLyricsMultiple
                landscape -> CosmicReadRegion.LandscapeRecord
                else -> CosmicReadRegion.PortraitRecord
            }
            if (zi_ding_yi_bi_zhi) {
                PlayerWallpaper(state)
                if (visualConfig.visualEffectsEnabled && ben_di_fx.backgroundDim > 0f) {
                    Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = ben_di_fx.backgroundDim * .5f)))
                }
            } else {
                CosmicStarfieldHost(
                    trackId = state.trackId,
                    visualConfig = visualConfig,
                    environment = ben_di_environment,
                    stageVisible = state.hasTrack,
                    playing = state.isPlaying,
                    lyricColor = Color(lyricColorArgb(state.lyricColor)),
                    phase = xiang_wei,
                    drag = tuo_zhuai,
                    audio = yin_pin,
                    fx = ben_di_fx,
                    policy = policy,
                    readRegion = yue_du_qu,
                    lockScreen = false,
                )
            }
            if (policy.colorMotion) ReactiveSoundscape(yin_pin, xiang_wei, ben_di_fx, Color(lyricColorArgb(state.lyricColor)))
            BoxWithConstraints(Modifier.fillMaxSize().padding(start = state.startInset.dp, end = state.endInset.dp,
                top = state.topInset.dp, bottom = state.bottomInset.dp)) {
                val innerLandscape = maxWidth > maxHeight
                val mi_du = LocalDensity.current
                var dockHeight by remember(innerLandscape) { mutableStateOf(if (innerLandscape) 112.dp else 232.dp) }
                LaunchedEffect(innerLandscape, chromeVisible, chromeLocked, interactionVersion, tuo_zhuai.browsing, tuo_zhuai.dragging, progressDragging) {
                    if (innerLandscape && chromeVisible && !chromeLocked && !tuo_zhuai.browsing && !tuo_zhuai.dragging && !progressDragging) {
                        delay(3_000)
                        if (progressDraggingPage != null) return@LaunchedEffect
                        chromeVisible = false
                        if (BuildConfig.DEBUG) Log.d("PlayerChrome", "hidden=timeout")
                    }
                }
                Box(Modifier.fillMaxSize().pointerInput(state.lyricsVisible, chromeVisible) {
                    detectTapGestures {
                        if (chromeVisible) {
                            showChrome()
                            switchPage()
                        } else showChrome()
                    }
                }.semantics {
                    onClick(if (chromeVisible) if (state.lyricsVisible) "切换到唱片" else "切换到歌词" else "显示播放控制") {
                        if (chromeVisible) switchPage() else showChrome()
                        true
                    }
                }) {
                    PlayerModeTransition(state.lyricsVisible, policy.colorMotion, Modifier.fillMaxSize()) { lyrics, current ->
                        val bodyAction: PlayerAction = { action, value -> if (current) { showChrome(); onAction(action, value) } }
                        val onScrubbingChange: (Boolean) -> Unit = { dragging ->
                            if (dragging) {
                                if (current) progressDraggingPage = lyrics
                            } else if (progressDraggingPage == lyrics) {
                                progressDraggingPage = null
                                showChrome()
                            }
                        }
                        val wu_tai_tap: () -> Unit = if (chromeVisible) {
                            { if (current) bodyAction("lyrics", if (lyrics) 0.0 else 1.0) }
                        } else {
                            { if (current) showChrome() }
                        }
                        val zheng_wen_tuo_zhuai = if (lyrics) ge_ci_tuo_zhuai else record_tuo_zhuai
                        if (lyrics) {
                            Box(Modifier.fillMaxSize()) {
                                ImmersiveLyricStage(state, zheng_wen_tuo_zhuai, policy.lyricMotion && current,
                                    Modifier.fillMaxSize(), yin_pin, ge_ci_xiang_wei,
                                    onTap = wu_tai_tap,
                                    overlayInsets = if (chromeVisible) PaddingValues(top = 56.dp, bottom = dockHeight) else PaddingValues(),
                                    pulseEnabled = mai_chong && current, onInteraction = showChrome,
                                    onSeek = { bodyAction("seekLyric", it) })
                                if (chromeVisible) Box(Modifier.align(Alignment.BottomCenter).onSizeChanged {
                                    dockHeight = with(mi_du) { it.height.toDp() }
                                }) {
                                    ImmersivePlaybackDock(state, innerLandscape, onAction = bodyAction, onBlankTap = hide_chrome,
                                        onScrubbingChange = onScrubbingChange)
                                }
                            }
                        } else Box(Modifier.fillMaxSize().padding(top = if (innerLandscape) 0.dp else 56.dp)) {
                            RecordPage(state, clock, feng_mian, innerLandscape, chromeVisible, zheng_wen_tuo_zhuai, policy.lyricMotion && current,
                                mai_chong && current, yin_pin, ge_ci_xiang_wei, bodyAction, hide_chrome, wu_tai_tap, showChrome,
                                onScrubbingChange)
                        }
                    }
                    if (chromeVisible) Box(Modifier.align(Alignment.TopCenter)) {
                        PlayerTopNavigation(state, { action, value -> showChrome(); onAction(action, value) },
                            showTitle = !innerLandscape || state.lyricsVisible, landscape = innerLandscape, locked = chromeLocked,
                            onToggleLock = { chromeLocked = !chromeLocked; showChrome() })
                    }
                }
            }
        }
    }
}

@Composable
private fun RecordPage(state: VinylPlayerState, clock: VinylRotationClock, feng_mian: AsyncImagePainter,
    landscape: Boolean, chromeVisible: Boolean, tuo_zhuai: LyricStageDrag, motion: Boolean, mai_chong: Boolean,
    yin_pin: State<AudioMotion>, xiang_wei: State<Double>, onAction: PlayerAction, onBlankTap: () -> Unit,
    onStageTap: () -> Unit, onInteraction: () -> Unit, onScrubbingChange: (Boolean) -> Unit) {
    if (landscape) {
        Row(Modifier.fillMaxSize(), verticalAlignment = Alignment.CenterVertically) {
            Layout(modifier = Modifier.weight(.43f).fillMaxHeight(), content = {
                LandscapeTrackInfo(state, onAction)
                RecordStage(state, clock, feng_mian, Modifier.fillMaxWidth(), onStageTap)
            }) { measurables, constraints ->
                val xin_xi = measurables[0].measure(constraints.copy(minHeight = 0))
                val inset_difference = (state.topInset - state.bottomInset).dp.toPx()
                // Keep the record's existing size budget; distribute the free space
                // around the complete group instead of placing it all above the title.
                val ben_di_clearance = maxOf(56.dp.roundToPx(), abs(inset_difference).roundToInt())
                val record_gao_du = minOf((constraints.maxWidth * .82f).roundToInt() + 28.dp.roundToPx(),
                    (constraints.maxHeight - xin_xi.height - ben_di_clearance).coerceAtLeast(0))
                val ben_di_record = measurables[1].measure(constraints.copy(minHeight = record_gao_du, maxHeight = record_gao_du))
                layout(constraints.maxWidth, constraints.maxHeight) {
                    val free_jian_ju = (constraints.maxHeight - xin_xi.height - ben_di_record.height).coerceAtLeast(0)
                    val top = ((free_jian_ju - inset_difference) / 2f).roundToInt().coerceIn(0, free_jian_ju)
                    xin_xi.placeRelative(0, top)
                    ben_di_record.placeRelative(0, top + xin_xi.height)
                }
            }
            Column(Modifier.weight(.57f).fillMaxHeight().padding(top = if (chromeVisible) 56.dp else 8.dp, end = 20.dp, bottom = 4.dp)) {
                ImmersiveLyricStage(state, tuo_zhuai, motion, Modifier.weight(1f), yin_pin, xiang_wei,
                    onTap = onStageTap, pulseEnabled = mai_chong, onInteraction = onInteraction,
                    onSeek = { onAction("seekLyric", it) })
                if (chromeVisible) {
                    Column(Modifier.fillMaxWidth().clickable(interactionSource = remember { MutableInteractionSource() },
                        indication = null, onClickLabel = "隐藏播放控制", onClick = onBlankTap)
                        .semantics { contentDescription = "播放控制栏" }) {
                        PlaybackProgress(state, onAction, compact = true, onDraggingChange = onScrubbingChange)
                        BasicText("${formatPlayerTime(state.position)} / ${formatPlayerTime(state.duration.takeIf { it > 0 } ?: Double.NaN)}",
                            modifier = Modifier.align(Alignment.End).padding(end = 20.dp), style = TextStyle(color = VinylPalette.Muted, fontSize = 10.sp))
                        LandscapePlaybackControls(state, onAction)
                    }
                }
            }
        }
    } else {
        Column(Modifier.fillMaxSize()) {
            RecordStage(state, clock, feng_mian, Modifier.weight(1f).fillMaxWidth(), onStageTap)
            ImmersiveLyricStage(state, tuo_zhuai, motion, Modifier.weight(.70f), yin_pin, xiang_wei,
                onTap = onStageTap, pulseEnabled = mai_chong, onInteraction = onInteraction,
                onSeek = { onAction("seekLyric", it) })
            if (chromeVisible) ImmersivePlaybackDock(state, false, onAction = onAction, onBlankTap = onBlankTap,
                onScrubbingChange = onScrubbingChange)
        }
    }
}

@Composable
private fun RecordStage(state: VinylPlayerState, clock: VinylRotationClock, feng_mian: AsyncImagePainter,
    modifier: Modifier, onTap: () -> Unit) {
    BoxWithConstraints(modifier) {
        val ben_di_diameter = min(maxWidth.value * .82f, max(80f, maxHeight.value - 28f)).dp
        Box(Modifier.align(Alignment.Center).size(ben_di_diameter + 20.dp)
            .background(Color.White.copy(alpha = .018f), CircleShape).border(1.dp, Color.White.copy(alpha = .055f), CircleShape))
        VinylRecord(state, ben_di_diameter, clock, feng_mian, Modifier.align(Alignment.Center)
            .clickable(onClick = onTap))
    }
}
