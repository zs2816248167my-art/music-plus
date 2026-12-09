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
    val scope = rememberCoroutineScope()
    var inertia by remember { mutableStateOf<Job?>(null) }
    val browse = remember(state.trackId) { LyricBrowseState() }
    val canBrowse = onSeek != null && state.hasTrack && state.lyrics.isNotEmpty()
    val currentTap by rememberUpdatedState(onTap)
    val currentInteraction by rememberUpdatedState(onInteraction)
    val currentState by rememberUpdatedState(state)
    SideEffect { drag.browsing = browse.cursor != null }
    LaunchedEffect(state.lyrics, state.seekRevision, canBrowse) { browse.resume() }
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
        .pointerInput(state.trackId, motionEnabled, canBrowse) {
        awaitEachGesture {
            // Let the preview row and its play button consume clicks before the stage.
            val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Main)
            // Decide from the original touch position, before chrome or text layout can move.
            val lyricsTouched = canBrowse && browse.touchesLyrics(down.position)
            // Revealing chrome on down can recompose the stage. Keep the action
            // chosen at the start so that the same tap cannot also switch pages.
            val tap = currentTap
            currentInteraction()
            browse.pressed = true
            inertia?.cancel()
            val velocity = VelocityTracker()
            velocity.addPosition(down.uptimeMillis, down.position)
            var previous = down.position
            var released = false
            var browsing = false
            var upAt = down.uptimeMillis
            try {
                while (true) {
                    val event = awaitPointerEvent(PointerEventPass.Main)
                    val change = event.changes.firstOrNull { it.id == down.id } ?: break
                    if (event.changes.count { it.pressed } > 1 || change.isConsumed) break
                    if (!change.pressed) {
                        if (drag.dragging || tap != null) change.consume()
                        released = true
                        upAt = change.uptimeMillis
                        break
                    }
                    velocity.addPosition(change.uptimeMillis, change.position)
                    if (!drag.dragging && (change.position - down.position).getDistance() > viewConfiguration.touchSlop) {
                        drag.dragging = true
                        browsing = lyricsTouched
                        if (browsing) {
                            drag.rotation = LyricRotation()
                            browse.begin(currentState.lyrics.size)
                        } else browse.resume()
                        previous = down.position
                    }
                    if (drag.dragging) {
                        change.consume()
                        val delta = change.position - previous
                        if (browsing) browse.scrollBy(delta.y, currentState.lyrics.size, 72f * density)
                        else if (motionEnabled) drag.rotation = rotateLyric(drag.rotation, delta.x / density, delta.y / density)
                        previous = change.position
                    }
                }
            } finally {
                val wasDragging = drag.dragging
                drag.dragging = false
                browse.pressed = false
                if (browsing) browse.finish()
                if (released && wasDragging && !browsing && motionEnabled) {
                    val speed = velocity.calculateVelocity()
                    inertia = scope.launch {
                        var spin = lyricReleaseSpin(drag.rotation, speed.x / density, speed.y / density)
                        var previousTime = withFrameNanos { it }
                        while (spin.pitchSpeed != 0f || spin.yawSpeed != 0f) withFrameNanos { now ->
                            spin = advanceLyricSpin(spin, (now - previousTime) / 1_000_000_000f)
                            previousTime = now
                            drag.rotation = spin.rotation
                        }
                        if (BuildConfig.DEBUG) Log.d("LyricRotation", "settled pitch=${drag.rotation.pitch} yaw=${drag.rotation.yaw}")
                    }
                } else if (released && !wasDragging && upAt - down.uptimeMillis < viewConfiguration.longPressTimeoutMillis) {
                    if (browse.cursor != null) browse.resume() else tap?.invoke()
                }
            }
        }
    }) {
        PlayerLyrics(state, Modifier.fillMaxSize().graphicsLayer {
            val camera = stageCamera(if (pulseEnabled) audio.value else AudioMotion(), state.reactiveVisuals,
                motionEnabled && pulseEnabled && state.isPlaying && browse.cursor == null)
            rotationY = if (browse.cursor != null) 0f else drag.rotation.yaw + camera.yaw
            rotationX = if (browse.cursor != null) 0f else drag.rotation.pitch + camera.pitch
            scaleX = if (browse.cursor != null) 1f else camera.scale
            scaleY = if (browse.cursor != null) 1f else camera.scale
            cameraDistance = maxOf((900f - state.reactiveVisuals.depth * 500f) * density, size.width * 1.2f)
        }, motionEnabled, audio, phase, overlayInsets.calculateTopPadding(), overlayInsets.calculateBottomPadding(), pulseEnabled,
            browse = if (canBrowse) browse else null, onSeek = { seconds ->
                browse.resume()
                currentInteraction()
                onSeek?.invoke(seconds)
            })
    }
}
