package cn.toside.music.mobile.vinyl

import android.util.Log
import androidx.compose.runtime.*
import com.guichaguri.trackplayer.service.player.ReactiveAudio
import cn.toside.music.mobile.BuildConfig
import kotlin.math.exp
import kotlin.math.sin
import kotlin.math.cos

internal data class AudioMotion(val energy: Float = 0f, val bass: Float = 0f, val mid: Float = 0f, val treble: Float = 0f,
    val beat: Float = 0f, val beatSerial: Long = 0L, val spectrum: List<Float> = emptyList(),
    val available: Boolean = false, val lowHz: Float = 45f, val highHz: Float = 170f,
    val orbitYaw: Float = 0f, val orbitPitch: Float = 0f)

internal fun smoothAudioMotion(shang_yi_ge: AudioMotion, next: AudioMotion, seconds: Float): AudioMotion {
    fun smooth(from: Float, to: Float): Float {
        val target = if (to.isFinite()) to.coerceIn(0f, 1f) else 0f
        val ben_di_amount = 1f - exp(-seconds.coerceIn(0f, .1f) / if (target > from) .045f else .20f)
        return from + (target - from) * ben_di_amount
    }
    // A path advances only on observed onsets; its slow response separates lens travel from beat emphasis.
    val ben_di_orbit = if (next.available && next.beatSerial > 0) next.energy.coerceIn(0f, 1f) else 0f
    val ben_di_follow = 1f - exp(-seconds.coerceIn(0f, .1f) / .38f)
    val pian_hang_jiao = sin(next.beatSerial * .53).toFloat() * ben_di_orbit
    val fu_yang_jiao = cos(next.beatSerial * .37).toFloat() * ben_di_orbit
    return AudioMotion(smooth(shang_yi_ge.energy, next.energy), smooth(shang_yi_ge.bass, next.bass),
        smooth(shang_yi_ge.mid, next.mid), smooth(shang_yi_ge.treble, next.treble),
        smooth(shang_yi_ge.beat, next.beat), next.beatSerial,
        next.spectrum.mapIndexed { index, value -> smooth(shang_yi_ge.spectrum.getOrElse(index) { 0f }, value) },
        next.available, next.lowHz, next.highHz,
        shang_yi_ge.orbitYaw + (pian_hang_jiao - shang_yi_ge.orbitYaw) * ben_di_follow,
        shang_yi_ge.orbitPitch + (fu_yang_jiao - shang_yi_ge.orbitPitch) * ben_di_follow)
}

@Composable
internal fun rememberAudioMotion(trackId: String, enabled: Boolean, playing: Boolean,
    settings: ReactiveVisuals = ReactiveVisuals(), seekRevision: Int = 0): State<AudioMotion> {
    val yun_dong = remember(trackId, seekRevision) { mutableStateOf(AudioMotion()) }
    DisposableEffect(trackId, seekRevision, enabled, settings.kickAuto, settings.kickLowHz, settings.kickHighHz, settings.kickSensitivity) {
        if (enabled) {
            ReactiveAudio.configure(settings.kickAuto, settings.kickLowHz, settings.kickHighHz, settings.kickSensitivity)
            ReactiveAudio.resetAnalysis()
            ReactiveAudio.acquire()
        }
        onDispose { if (enabled) ReactiveAudio.release() }
    }
    LaunchedEffect(trackId, seekRevision, enabled, playing) {
        yun_dong.value = AudioMotion()
        if (!enabled || !playing) return@LaunchedEffect
        var shang_yi_ge = withFrameNanos { it }
        var shang_ci_ri_zhi = 0L
        while (true) withFrameNanos { now ->
            val frame = ReactiveAudio.frame()
            val target = if (frame.positionUs != Long.MIN_VALUE)
                AudioMotion(frame.energy, frame.bass, frame.mid, frame.treble, frame.beat, frame.beatSerial,
                    frame.spectrum.toList(), true, frame.lowHz, frame.highHz) else AudioMotion()
            yun_dong.value = smoothAudioMotion(yun_dong.value, target, (now - shang_yi_ge) / 1_000_000_000f)
            if (BuildConfig.DEBUG && now - shang_ci_ri_zhi > 2_000_000_000L) {
                Log.d("MusicPlusAudio", "energy=${target.energy} bass=${target.bass} mid=${target.mid} treble=${target.treble} kick=${target.beat} beats=${target.beatSerial} available=${target.available} hz=${target.lowHz}-${target.highHz} lagUs=${frame.positionUs}")
                shang_ci_ri_zhi = now
            }
            shang_yi_ge = now
        }
    }
    return yun_dong
}
