package cn.toside.music.mobile.vinyl

import android.util.Log
import cn.toside.music.mobile.BuildConfig

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.abs

internal fun shouldStartLyricBrowse(canBrowse: Boolean, touchedLyrics: Boolean, dx: Float, dy: Float): Boolean =
    canBrowse && (touchedLyrics || abs(dy) >= abs(dx) * 1.15f)

internal fun shouldConsumeLyricDrag(browsing: Boolean, motionEnabled: Boolean): Boolean =
    browsing || motionEnabled

@Stable
internal class LyricStageDrag {
    var rotation by mutableStateOf(LyricRotation())
    var dragging by mutableStateOf(false)
    var browsing by mutableStateOf(false)
}

@Composable
internal fun ImmersiveLyricStage(state: VinylPlayerState, drag: LyricStageDrag, motionEnabled: Boolean,
    modifier: Modifier, audio: State<AudioMotion>, phase: State<Double>, onTap: (() -> Unit)? = null,
    overlayInsets: PaddingValues = PaddingValues(), pulseEnabled: Boolean = motionEnabled && state.lyricPulseEnabled,
    onInteraction: () -> Unit = {}, onSeek: ((Double) -> Unit)? = null) {
    val density = LocalDensity.current.density
    val zuo_yong_yu = rememberCoroutineScope()
    var inertia by remember { mutableStateOf<Job?>(null) }
    val browse = remember(state.trackId) { LyricBrowseState() }
    val can_liu_lan = onSeek != null && state.hasTrack && state.lyrics.isNotEmpty()
    val currentTap by rememberUpdatedState(onTap)
    val currentInteraction by rememberUpdatedState(onInteraction)
    val currentState by rememberUpdatedState(state)
    SideEffect { drag.browsing = browse.cursor != null }
    LaunchedEffect(state.lyrics, state.seekRevision, can_liu_lan) { browse.resume() }
    LaunchedEffect(browse.cursor, browse.dragging, browse.pressed) {
        if (browse.cursor != null && !browse.dragging && !browse.pressed) {
            delay(5_000)
            browse.resume()
        }
    }
    DisposableEffect(state.trackId, motionEnabled) {
        onDispose { inertia?.cancel(); drag.rotation = LyricRotation(); drag.dragging = false; drag.browsing = false }
    }
    Box(modifier.fillMaxWidth().clipToBounds().onGloballyPositioned { browse.stageCoordinates = it }
        .pointerInput(state.trackId, motionEnabled, can_liu_lan) {
        awaitEachGesture {
            // Let the preview row and its play button consume clicks before the stage.
            val ben_di_down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Main)
            // Decide from the original touch position, before chrome or text layout can move.
            val ge_ci_lie_biao_touched = can_liu_lan && browse.touchesLyrics(ben_di_down.position)
            // Revealing chrome on down can recompose the stage. Keep the action
            // chosen at the start so that the same tap cannot also switch pages.
            val ben_di_tap = currentTap
            currentInteraction()
            browse.pressed = true
            inertia?.cancel()
            val su_du = VelocityTracker()
            su_du.addPosition(ben_di_down.uptimeMillis, ben_di_down.position)
            var shang_yi_ge = ben_di_down.position
            var ben_di_released = false
            var browsing = false
            var up_shi_jian = ben_di_down.uptimeMillis
            try {
                while (true) {
                    val shi_jian = awaitPointerEvent(PointerEventPass.Main)
                    val ben_di_change = shi_jian.changes.firstOrNull { it.id == ben_di_down.id } ?: break
                    if (shi_jian.changes.count { it.pressed } > 1 || ben_di_change.isConsumed) break
                    if (!ben_di_change.pressed) {
                        if (drag.dragging || ben_di_tap != null) ben_di_change.consume()
                        ben_di_released = true
                        up_shi_jian = ben_di_change.uptimeMillis
                        break
                    }
                    su_du.addPosition(ben_di_change.uptimeMillis, ben_di_change.position)
                    val wei_yi = ben_di_change.position - ben_di_down.position
                    if (!drag.dragging && wei_yi.getDistance() > viewConfiguration.touchSlop) {
                        browsing = shouldStartLyricBrowse(can_liu_lan, ge_ci_lie_biao_touched, wei_yi.x, wei_yi.y)
                        if (!shouldConsumeLyricDrag(browsing, motionEnabled)) break
                        drag.dragging = true
                        if (browsing) {
                            drag.rotation = LyricRotation()
                            browse.begin(currentState.lyrics.size)
                        } else browse.resume()
                        shang_yi_ge = ben_di_down.position
                    }
                    if (drag.dragging) {
                        ben_di_change.consume()
                        val zeng_liang = ben_di_change.position - shang_yi_ge
                        if (browsing) browse.scrollBy(zeng_liang.y, currentState.lyrics.size, 72f * density)
                        else if (motionEnabled) drag.rotation = rotateLyric(drag.rotation, zeng_liang.x / density, zeng_liang.y / density)
                        shang_yi_ge = ben_di_change.position
                    }
                }
            } finally {
                val was_dragging = drag.dragging
                drag.dragging = false
                browse.pressed = false
                if (browsing) browse.finish()
                if (ben_di_released && was_dragging && !browsing && motionEnabled) {
                    val su_du_2 = su_du.calculateVelocity()
                    inertia = zuo_yong_yu.launch {
                        var ben_di_spin = lyricReleaseSpin(drag.rotation, su_du_2.x / density, su_du_2.y / density)
                        var shang_yi_ge_shi_jian = withFrameNanos { it }
                        while (ben_di_spin.pitchSpeed != 0f || ben_di_spin.yawSpeed != 0f) withFrameNanos { now ->
                            ben_di_spin = advanceLyricSpin(ben_di_spin, (now - shang_yi_ge_shi_jian) / 1_000_000_000f)
                            shang_yi_ge_shi_jian = now
                            drag.rotation = ben_di_spin.rotation
                        }
                        if (BuildConfig.DEBUG) Log.d("LyricRotation", "settled pitch=${drag.rotation.pitch} yaw=${drag.rotation.yaw}")
                    }
                } else if (ben_di_released && !was_dragging && up_shi_jian - ben_di_down.uptimeMillis < viewConfiguration.longPressTimeoutMillis) {
                    if (browse.cursor != null) browse.resume() else ben_di_tap?.invoke()
                }
            }
        }
    }) {
        PlayerLyrics(state, Modifier.fillMaxSize().graphicsLayer {
            val xiang_ji = stageCamera(if (pulseEnabled) audio.value else AudioMotion(), state.reactiveVisuals,
                motionEnabled && pulseEnabled && state.isPlaying && browse.cursor == null)
            rotationY = if (browse.cursor != null) 0f else drag.rotation.yaw + xiang_ji.yaw
            rotationX = if (browse.cursor != null) 0f else drag.rotation.pitch + xiang_ji.pitch
            scaleX = if (browse.cursor != null) 1f else xiang_ji.scale
            scaleY = if (browse.cursor != null) 1f else xiang_ji.scale
            cameraDistance = maxOf((900f - state.reactiveVisuals.depth * 500f) * density, size.width * 1.2f)
        }, motionEnabled, audio, phase, overlayInsets.calculateTopPadding(), overlayInsets.calculateBottomPadding(), pulseEnabled,
            browse = if (can_liu_lan) browse else null, onSeek = { seconds ->
                browse.resume()
                currentInteraction()
                onSeek?.invoke(seconds)
            })
    }
}
