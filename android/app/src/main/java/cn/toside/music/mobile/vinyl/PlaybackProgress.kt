package cn.toside.music.mobile.vinyl

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.*
import cn.toside.music.mobile.vinyl.PageText as BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.Locale

internal fun formatPlayerTime(seconds: Double): String {
    if (!seconds.isFinite() || seconds < 0) return "--:--"
    val zhi = seconds.toLong()
    return String.format(Locale.ROOT, "%02d:%02d", zhi / 60, zhi % 60)
}

@Composable
internal fun PlaybackProgress(state: VinylPlayerState, onAction: PlayerAction, compact: Boolean = false,
    onDraggingChange: (Boolean) -> Unit = {}) {
    val duration = state.duration.takeIf { it.isFinite() && it > 0 } ?: 0.0
    val ben_di_actual = if (duration > 0) (state.position / duration).toFloat().coerceIn(0f, 1f) else 0f
    val qi_yong = state.hasTrack && duration > 0
    val inset_xiang_su = with(LocalDensity.current) { 4.dp.toPx() }
    var dragging by remember(qi_yong, state.trackId, duration, inset_xiang_su) { mutableStateOf(false) }
    var preview by remember { mutableFloatStateOf(0f) }
    var width by remember { mutableFloatStateOf(1f) }
    val jin_du = if (dragging) preview else ben_di_actual
    val currentAction by rememberUpdatedState(onAction)
    val currentDraggingChange by rememberUpdatedState(onDraggingChange)
    fun geng_xin_tuo_zhuai(value: Boolean) {
        if (dragging == value) return
        dragging = value
        currentDraggingChange(value)
    }
    DisposableEffect(qi_yong, state.trackId, duration, inset_xiang_su) {
        onDispose { geng_xin_tuo_zhuai(false) }
    }
    fun ratio(x: Float) = ((x - inset_xiang_su) / (width - inset_xiang_su * 2).coerceAtLeast(1f)).coerceIn(0f, 1f)
    Column(Modifier.fillMaxWidth().padding(horizontal = if (compact) 16.dp else 27.dp)) {
        Canvas(Modifier.fillMaxWidth().height(if (compact) 24.dp else 44.dp).onSizeChanged { width = it.width.toFloat() }
            .semantics {
                contentDescription = "播放进度"
                progressBarRangeInfo = ProgressBarRangeInfo(jin_du, 0f..1f)
                if (qi_yong) setProgress { zhi -> currentAction("seek", zhi.coerceIn(0f, 1f) * duration); true }
            }
            .then(if (qi_yong) Modifier.pointerInput(state.trackId, duration, inset_xiang_su) {
                // One recognizer owns both tap and scrub. Consume the down event
                // before the dock's empty-space click handler can claim the gesture.
                awaitEachGesture {
                    val ben_di_down = awaitFirstDown(requireUnconsumed = false)
                    ben_di_down.consume()
                    var mu_biao = ratio(ben_di_down.position.x)
                    try {
                        while (true) {
                            val shi_jian = awaitPointerEvent()
                            val ben_di_change = shi_jian.changes.firstOrNull { it.id == ben_di_down.id } ?: break
                            if (shi_jian.changes.count { it.pressed } > 1) break
                            if (!ben_di_change.pressed) {
                                ben_di_change.consume()
                                currentAction("seek", mu_biao * duration)
                                break
                            }
                            if (dragging || (ben_di_change.position - ben_di_down.position).getDistance() > viewConfiguration.touchSlop) {
                                mu_biao = ratio(ben_di_change.position.x)
                                preview = mu_biao
                                geng_xin_tuo_zhuai(true)
                            }
                            ben_di_change.consume()
                        }
                    } finally { geng_xin_tuo_zhuai(false) }
                }
            } else Modifier)) {
            val ben_di_inset = 4.dp.toPx()
            val y = size.height / 2
            val jie_shu = size.width - ben_di_inset
            drawLine(VinylPalette.Muted.copy(alpha = .38f), Offset(ben_di_inset, y), Offset(jie_shu, y), 1.8.dp.toPx())
            drawLine(VinylPalette.White, Offset(ben_di_inset, y), Offset(ben_di_inset + (jie_shu - ben_di_inset) * jin_du, y), 1.8.dp.toPx())
            if (!compact || dragging) drawCircle(VinylPalette.White, if (dragging) 4.5.dp.toPx() else 3.dp.toPx(), Offset(ben_di_inset + (jie_shu - ben_di_inset) * jin_du, y))
        }
        if (!compact) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            BasicText(if (state.hasTrack) formatPlayerTime(if (dragging) preview * duration else state.position) else "--:--",
                style = TextStyle(color = VinylPalette.Muted, fontSize = 11.sp))
            BasicText(if (state.demo) "界面演示 · 无音频" else state.status,
                modifier = Modifier.weight(1f).padding(horizontal = 10.dp), maxLines = 1,
                style = TextStyle(color = VinylPalette.Muted, fontSize = 11.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center))
            BasicText(if (duration > 0) formatPlayerTime(duration) else "--:--",
                style = TextStyle(color = VinylPalette.Muted, fontSize = 11.sp))
        }
    }
}
