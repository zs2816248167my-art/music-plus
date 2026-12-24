package cn.toside.music.mobile.vinyl

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.clickable
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.font.FontSynthesis
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.sp
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.roundToInt

private val LyricEase = CubicBezierEasing(.22f, 1f, .36f, 1f)
private fun lyricAlignment(value: String) = when (value) { "left" -> TextAlign.Left; "right" -> TextAlign.Right; else -> TextAlign.Center }

@Composable
internal fun PlayerLyrics(state: VinylPlayerState, modifier: Modifier,
    motionEnabled: Boolean, audio: State<AudioMotion>, phase: State<Double>, overlayTop: Dp = 0.dp, overlayBottom: Dp = 0.dp,
    pulseEnabled: Boolean = motionEnabled && state.lyricPulseEnabled,
    browse: LyricBrowseState? = null, onSeek: (Double) -> Unit = {}) = key(state.trackId) {
    // Center within the actual lyric viewport instead of fading future rows behind the dock.
    Box(modifier.padding(top = overlayTop, bottom = overlayBottom)) {
        val shi_kou = Modifier.fillMaxSize()
        if ((state.lyricDisplayMode == "multiple" || browse?.cursor != null) && state.lyrics.isNotEmpty()) {
            MultiplePlayerLyrics(state, shi_kou, motionEnabled, pulseEnabled, audio, phase, browse, onSeek)
        } else {
            SideEffect {
                browse?.displayedCursor = state.activeLyric.coerceIn(0, state.lyrics.lastIndex.coerceAtLeast(0)).toFloat()
                browse?.measuredCenters = floatArrayOf()
            }
            SinglePlayerLyrics(state, shi_kou, motionEnabled, pulseEnabled, audio, phase, browse)
        }
    }
}

@Composable
private fun SinglePlayerLyrics(state: VinylPlayerState, modifier: Modifier,
    motionEnabled: Boolean, pulseEnabled: Boolean, audio: State<AudioMotion>, phase: State<Double>, browse: LyricBrowseState?) {
    val fx = lyricVisuals(state)
    val color = stageColor(Color(lyricColorArgb(state.lyricColor)), fx.colorTension)
    val zi_ti_zu = lyricFontFamily(state.lyricFontFamily)
    val ben_di_synthesis = if (state.lyricFontFamily == "system") FontSynthesis.All else FontSynthesis.None
    val ben_di_measurer = rememberTextMeasurer()
    val wei_zhi = rememberLyricPlaybackPosition(state)
    val mi_du = LocalDensity.current
    BoxWithConstraints(modifier.fillMaxWidth().onGloballyPositioned { browse?.viewportCoordinates = it }, contentAlignment = Alignment.Center) {
        val ben_di_typography = lyricViewportTypography((maxWidth - 56.dp).value, maxHeight.value,
            state.lyricFontSize, mi_du.fontScale, multiple = false)
        val slide_ju_li = with(mi_du) { 26.dp.roundToPx() }
        val hang_suo_yin = state.activeLyric.takeIf { it in state.lyrics.indices } ?: -1
        AnimatedContent(targetState = hang_suo_yin, contentAlignment = Alignment.Center,
            // A fixed stage avoids a size animation when the incoming sentence wraps differently.
            modifier = Modifier.fillMaxSize().padding(horizontal = 28.dp),
            transitionSpec = {
                val fang_xiang = if (targetState >= initialState) 1 else -1
                if (!motionEnabled) fadeIn(tween(0)) togetherWith fadeOut(tween(0))
                else ((fadeIn(tween(380, 60, LyricEase)) +
                    slideInVertically(tween(640, easing = LyricEase)) { fang_xiang * slide_ju_li } +
                    scaleIn(tween(640, easing = LyricEase), .96f)) togetherWith
                    (fadeOut(tween(240)) +
                        slideOutVertically(tween(480, easing = LyricEase)) { -fang_xiang * slide_ju_li } +
                        scaleOut(tween(480, easing = LyricEase), .98f))).using(SizeTransform(clip = false))
            }, label = "lyric depth dissolve") { index ->
            val hang = state.lyrics.getOrNull(index)
            val current = index == hang_suo_yin
            val wen_ben_mu_biao = rememberLyricTouchTarget(browse.takeIf { current && hang != null })
            val fu_yang_jiao = transition.animateFloat(transitionSpec = { tween(if (motionEnabled) 640 else 0, easing = LyricEase) }, label = "lyric depth pitch") {
                when (it) { EnterExitState.PreEnter -> 8f; EnterExitState.Visible -> 0f; EnterExitState.PostExit -> -6f }
            }
            val text = hang?.text?.takeIf { it.isNotBlank() } ?:
                if (state.lyrics.isEmpty()) { if (state.hasTrack) "暂无歌词" else "选择歌曲后显示歌词" } else "♪"
            val yi_wen_zi_ti = ben_di_typography.translationSp
            val font = remember(text, hang?.translation, ben_di_typography, zi_ti_zu, maxWidth, maxHeight, mi_du.fontScale) {
                var ben_di_fitted = ben_di_typography.fontSp
                val kuan_du = with(mi_du) { (maxWidth - 56.dp).roundToPx() }.coerceAtLeast(1)
                val yi_wen_gao_du = if (hang?.translation.isNullOrBlank()) 0 else ben_di_measurer.measure(hang!!.translation,
                    TextStyle(fontFamily = zi_ti_zu, fontSynthesis = ben_di_synthesis, fontSize = yi_wen_zi_ti.sp,
                        lineHeight = (yi_wen_zi_ti * 1.5f).sp), maxLines = 2, constraints = Constraints(maxWidth = kuan_du)).size.height +
                    with(mi_du) { 16.dp.roundToPx() }
                val ke_yong = (with(mi_du) { (maxHeight * .9f).toPx() } - yi_wen_gao_du).coerceAtLeast(1f)
                while (ben_di_fitted > 12f) {
                    val ben_di_measured = ben_di_measurer.measure(text, TextStyle(fontFamily = zi_ti_zu, fontSynthesis = ben_di_synthesis, fontSize = ben_di_fitted.sp, lineHeight = (ben_di_fitted * 1.4f).sp,
                        fontWeight = FontWeight.SemiBold), constraints = Constraints(maxWidth = kuan_du))
                    if (ben_di_measured.size.height <= ke_yong) break
                    ben_di_fitted = (ben_di_fitted - 1f).coerceAtLeast(12f)
                }
                ben_di_fitted
            }
            Column(Modifier.fillMaxWidth().graphicsLayer {
                val enabled = current && state.isPlaying && pulseEnabled
                val ben_di_sound = if (enabled) audio.value else AudioMotion()
                val ben_di_amount = lyricTextPulse(0.0, ben_di_sound.beat * state.reactiveVisuals.bassWeight,
                    weightedAudioEnergy(ben_di_sound, state.reactiveVisuals), enabled) * state.reactiveVisuals.intensity
                scaleX = 1f + ben_di_amount
                scaleY = 1f + ben_di_amount * .8f
                rotationX = fu_yang_jiao.value
                cameraDistance = 1000.dp.toPx()
            }.semantics {
                if (current) { liveRegion = LiveRegionMode.Polite; contentDescription = text }
                else invisibleToUser()
            }, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                ReactiveLyricText(text, modifier = Modifier.fillMaxWidth().lyricTouchTarget(wen_ben_mu_biao), fx = fx, audio = audio,
                    onTextLayout = { wen_ben_mu_biao?.layout = it },
                    reactive = current && state.isPlaying && pulseEnabled, tint = color,
                    highlightProgress = { lyricHighlightProgress(state.lyrics, index, wei_zhi.value, state.duration, hang_suo_yin) },
                    style = TextStyle(fontFamily = zi_ti_zu, fontSynthesis = ben_di_synthesis,
                    brush = Brush.verticalGradient(listOf(lerp(color, Color.White, .85f), lerp(color, Color.White, .55f))),
                    fontSize = font.sp, lineHeight = (font * 1.4f).sp, fontWeight = FontWeight.SemiBold,
                    textAlign = lyricAlignment(state.lyricAlign), shadow = Shadow(color.copy(alpha = .38f), Offset.Zero, 18f)))
                if (!hang?.translation.isNullOrBlank()) {
                    val yi_wen_mu_biao = rememberLyricTouchTarget(browse.takeIf { current })
                    Box(Modifier.fillMaxWidth().padding(top = 16.dp)) {
                        BasicText(hang!!.translation, maxLines = 2, overflow = TextOverflow.Ellipsis,
                            onTextLayout = { yi_wen_mu_biao?.layout = it },
                            modifier = Modifier.fillMaxWidth().lyricTouchTarget(yi_wen_mu_biao),
                            style = TextStyle(fontFamily = zi_ti_zu, fontSynthesis = ben_di_synthesis, color = VinylPalette.White.copy(alpha = .68f),
                                fontSize = yi_wen_zi_ti.sp, lineHeight = (yi_wen_zi_ti * 1.5f).sp, textAlign = lyricAlignment(state.lyricAlign)))
                    }
                }
            }
        }
    }
}

@Composable
private fun MultiplePlayerLyrics(state: VinylPlayerState, modifier: Modifier, motionEnabled: Boolean,
    pulseEnabled: Boolean, audio: State<AudioMotion>, phase: State<Double>, browse: LyricBrowseState?, onSeek: (Double) -> Unit) {
    val wei_zhi = rememberLyricPlaybackPosition(state)
    val active by remember(state.trackId, state.lyrics, state.positionDrivenLyrics, state.activeLyric, wei_zhi) {
        derivedStateOf {
            if (state.positionDrivenLyrics) lyricIndexAtPosition(state.lyrics, wei_zhi.value)
            else state.activeLyric.coerceIn(-1, state.lyrics.lastIndex)
        }
    }
    val ben_di_browsing = browse?.cursor != null
    val mu_biao = browse?.cursor ?: active.toFloat()
    val xiang_ji = remember { Animatable(active.toFloat()) }
    LaunchedEffect(mu_biao, motionEnabled, state.seekRevision, browse?.dragging) {
        // Seek directly to distant lines; adjacent lines keep their velocity on interruption.
        if (browse?.dragging == true || !motionEnabled || abs(mu_biao - xiang_ji.value) > 3f) xiang_ji.snapTo(mu_biao)
        else xiang_ji.animateTo(mu_biao, spring(dampingRatio = 1f, stiffness = 95f, visibilityThreshold = .001f))
    }
    val fx = lyricVisuals(state)
    val color = stageColor(Color(lyricColorArgb(state.lyricColor)), fx.colorTension)
    val zi_ti_zu = lyricFontFamily(state.lyricFontFamily)
    val ben_di_synthesis = if (state.lyricFontFamily == "system") FontSynthesis.All else FontSynthesis.None
    val mi_du = LocalDensity.current
    BoxWithConstraints(modifier.clipToBounds().onGloballyPositioned { browse?.viewportCoordinates = it }
        .semantics {
            contentDescription = "多排歌词区域"
            if (ben_di_browsing) customActions = listOf(CustomAccessibilityAction("回到当前歌词") { browse?.resume(); true })
        }, contentAlignment = Alignment.Center) {
        val ben_di_typography = lyricViewportTypography((maxWidth - 48.dp).value, maxHeight.value,
            state.lyricFontSize, mi_du.fontScale, multiple = true)
        val font = ben_di_typography.fontSp
        val jian_ju = ben_di_typography.gapDp.dp
        val yi_wen_zi_ti = ben_di_typography.translationSp
        val ban_jing = ceil(maxHeight.value / (font * mi_du.fontScale * 1.38f + ben_di_typography.gapDp) / 2f).toInt() + 1
        val window by remember(state.lyrics.size, ban_jing) {
            derivedStateOf { lyricScrollWindow(xiang_ji.value, state.lyrics.size, ban_jing) }
        }
        Layout(modifier = Modifier.fillMaxSize().padding(horizontal = 24.dp), content = {
            for (index in window) key(index) {
                val hang = state.lyrics[index]
                val wen_ben_mu_biao = rememberLyricTouchTarget(browse)
                val shi_fou_yi_xuan = ben_di_browsing && index == browse?.selectedIndex
                val tiao_zhuan = lyricSeekAtIndex(state.lyrics, index, state.duration, state.hasTrack)
                val textColor by animateColorAsState(if (if (ben_di_browsing) shi_fou_yi_xuan else index == active) Color.White else color,
                    tween(if (motionEnabled) 420 else 0), label = "lyric focus color")
                val ben_di_selection = if (shi_fou_yi_xuan) Modifier
                    .clickable(enabled = tiao_zhuan != null, role = Role.Button, onClickLabel = "从这一句播放") { tiao_zhuan?.let(onSeek) }
                    else Modifier
                Box(Modifier.fillMaxWidth().then(ben_di_selection).semantics {
                    if (ben_di_browsing) selected = shi_fou_yi_xuan
                    if (!ben_di_browsing && index == active) { liveRegion = LiveRegionMode.Polite; contentDescription = hang.text }
                }) {
                    Column(Modifier.fillMaxWidth().padding(horizontal = if (ben_di_browsing) 48.dp else 0.dp),
                        horizontalAlignment = Alignment.CenterHorizontally) {
                        // Emphasis changes layers, never typography/layout, so rows do not reflow.
                        ReactiveLyricText(hang.text.ifBlank { "♪" }, modifier = Modifier.fillMaxWidth().lyricTouchTarget(wen_ben_mu_biao), maxLines = 4,
                            onTextLayout = { wen_ben_mu_biao?.layout = it },
                            fx = fx, audio = audio, reactive = !ben_di_browsing && index == active && state.isPlaying && pulseEnabled, tint = color,
                            highlightProgress = { if (ben_di_browsing) 0f else lyricHighlightProgress(state.lyrics, index, wei_zhi.value, state.duration, active) },
                            overflow = TextOverflow.Ellipsis, style = TextStyle(fontFamily = zi_ti_zu, fontSynthesis = ben_di_synthesis, color = textColor,
                                fontSize = font.sp, lineHeight = (font * 1.38f).sp,
                                fontWeight = FontWeight.Bold, textAlign = lyricAlignment(state.lyricAlign),
                                shadow = Shadow(color.copy(alpha = .25f), Offset.Zero, 12f)))
                        if (hang.translation.isNotBlank()) {
                            val yi_wen_mu_biao = rememberLyricTouchTarget(browse)
                            Box(Modifier.fillMaxWidth().padding(top = 8.dp)) {
                                BasicText(hang.translation, maxLines = 2, onTextLayout = { yi_wen_mu_biao?.layout = it },
                                    overflow = TextOverflow.Ellipsis, modifier = Modifier.fillMaxWidth().lyricTouchTarget(yi_wen_mu_biao),
                                    style = TextStyle(fontFamily = zi_ti_zu, fontSynthesis = ben_di_synthesis, color = color.copy(alpha = .62f), fontSize = yi_wen_zi_ti.sp,
                                        lineHeight = (yi_wen_zi_ti * 1.5f).sp, textAlign = lyricAlignment(state.lyricAlign)))
                            }
                        }
                    }
                    if (shi_fou_yi_xuan) Box(Modifier.matchParentSize()) {
                        BasicText(formatPlayerTime(hang.time / 1000.0), modifier = Modifier.align(Alignment.CenterStart).padding(start = 8.dp),
                            style = TextStyle(color = Color.White.copy(alpha = .8f), fontSize = 11.sp))
                        PlayerIconButton(PlayerIcon.Play, "从这一句播放", size = 20, enabled = tiao_zhuan != null,
                            modifier = Modifier.align(Alignment.CenterEnd)) { tiao_zhuan?.let(onSeek) }
                    }
                }
            }
        }) { measurables, constraints ->
            val hang_lie_biao = measurables.map { it.measure(constraints.copy(minHeight = 0, maxHeight = Constraints.Infinity)) }
            val ben_di_centers = lyricRowCenters(hang_lie_biao.map { it.height }.toIntArray(), jian_ju.toPx())
            layout(constraints.maxWidth, constraints.maxHeight) {
                val cursor = xiang_ji.value
                browse?.displayedCursor = cursor
                browse?.firstMeasuredIndex = window.first
                browse?.measuredCenters = ben_di_centers
                val xiang_ji_zong_zuo_biao = lyricCameraCenter(cursor, window.first, ben_di_centers)
                hang_lie_biao.forEachIndexed { slot, row ->
                    val ju_li = abs(window.first + slot - cursor)
                    val ju_jiao = (1f - ju_li).coerceIn(0f, 1f)
                    val y = constraints.maxHeight * .5f + ben_di_centers[slot] - xiang_ji_zong_zuo_biao
                    val bian_yuan = (minOf(y + row.height / 2f, constraints.maxHeight - y + row.height / 2f) /
                        row.height.coerceAtLeast(1)).coerceIn(0f, 1f)
                    row.placeRelativeWithLayer(0, (y - row.height / 2f).roundToInt()) {
                        val enabled = !ben_di_browsing && state.isPlaying && pulseEnabled
                        val ben_di_sound = if (enabled) audio.value else AudioMotion()
                        val ben_di_amount = lyricTextPulse(0.0, ben_di_sound.beat * state.reactiveVisuals.bassWeight,
                            weightedAudioEnergy(ben_di_sound, state.reactiveVisuals), enabled) * ju_jiao * state.reactiveVisuals.intensity
                        alpha = (.62f + ju_jiao * .38f) * bian_yuan
                        scaleX = .90f + ju_jiao * .10f + ben_di_amount
                        scaleY = .90f + ju_jiao * .10f + ben_di_amount * .8f
                        rotationX = if (motionEnabled && !ben_di_browsing) ((window.first + slot - cursor) * -3f).coerceIn(-9f, 9f) else 0f
                        cameraDistance = 1000.dp.toPx()
                    }
                }
            }
        }
    }
}
