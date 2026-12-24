package cn.toside.music.mobile.vinyl

import android.app.ActivityManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.database.ContentObserver
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner

internal enum class ParticleQuality { Auto, Low, High, Off }

/** RN settings are normalized here; old bridge payloads retain safe defaults. */
internal data class ImmersiveVisualConfig(
    val visualEffectsEnabled: Boolean = true,
    val lyricMotionEnabled: Boolean = true,
    val respectReducedMotion: Boolean = true,
    val backgroundMotion: Boolean = true,
    val particleQuality: ParticleQuality = ParticleQuality.Auto,
    val lyricPulseEnabled: Boolean = true,
    val starPulseEnabled: Boolean = true,
)

internal data class ImmersiveEnvironment(val foreground: Boolean = false, val systemMotion: Boolean = true,
    val lowRam: Boolean = false, val powerSave: Boolean = false)

internal data class AmbientPolicy(val animate: Boolean, val particleCount: Int, val lyricMotion: Boolean, val colorMotion: Boolean,
    val lyricPulse: Boolean = false, val starPulse: Boolean = false)

internal fun resolveAmbientPolicy(config: ImmersiveVisualConfig, environment: ImmersiveEnvironment, stageVisible: Boolean): AmbientPolicy {
    val ben_di_allowed = config.visualEffectsEnabled && environment.foreground &&
        (!config.respectReducedMotion || environment.systemMotion) && !environment.powerSave
    val shu_liang = if (!ben_di_allowed || !stageVisible) 0 else when {
        config.particleQuality == ParticleQuality.Off -> 0
        config.particleQuality == ParticleQuality.Low -> 1200
        config.particleQuality == ParticleQuality.High -> MAX_AMBIENT_STARS
        environment.lowRam -> 1200
        else -> 3600
    }
    return AmbientPolicy(ben_di_allowed && stageVisible && config.backgroundMotion,
        shu_liang, ben_di_allowed && config.lyricMotionEnabled, ben_di_allowed,
        ben_di_allowed && config.lyricPulseEnabled, ben_di_allowed && config.starPulseEnabled)
}

@Composable
internal fun rememberImmersiveEnvironment(): ImmersiveEnvironment {
    val shang_xia_wen = LocalContext.current.applicationContext
    val ben_di_resolver = shang_xia_wen.contentResolver
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    var environment by remember { mutableStateOf(ImmersiveEnvironment()) }
    DisposableEffect(lifecycle, ben_di_resolver) {
        fun refresh() {
            environment = ImmersiveEnvironment(
                foreground = lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED),
                systemMotion = Settings.Global.getFloat(ben_di_resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0f,
                lowRam = (shang_xia_wen.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager)?.isLowRamDevice == true,
                powerSave = (shang_xia_wen.getSystemService(Context.POWER_SERVICE) as? PowerManager)?.isPowerSaveMode == true,
            )
        }
        val lifecycle_observer = LifecycleEventObserver { _, _ -> refresh() }
        val settings_observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) = refresh()
        }
        val mi_zhi_receiver = object : BroadcastReceiver() {
            override fun onReceive(shang_xia_wen: Context?, intent: Intent?) = refresh()
        }
        refresh()
        lifecycle.addObserver(lifecycle_observer)
        ben_di_resolver.registerContentObserver(Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), false, settings_observer)
        val guo_lv = IntentFilter(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED)
        if (Build.VERSION.SDK_INT >= 33) shang_xia_wen.registerReceiver(mi_zhi_receiver, guo_lv, Context.RECEIVER_NOT_EXPORTED)
        else shang_xia_wen.registerReceiver(mi_zhi_receiver, guo_lv)
        onDispose {
            lifecycle.removeObserver(lifecycle_observer)
            ben_di_resolver.unregisterContentObserver(settings_observer)
            shang_xia_wen.unregisterReceiver(mi_zhi_receiver)
        }
    }
    return environment
}

internal fun visualConfigForState(state: VinylPlayerState) = ImmersiveVisualConfig(
    visualEffectsEnabled = state.immersiveVisualsEnabled,
    lyricMotionEnabled = state.lyricMotionEnabled,
    respectReducedMotion = state.respectReducedMotion,
    backgroundMotion = state.backgroundMotion,
    lyricPulseEnabled = state.lyricPulseEnabled,
    starPulseEnabled = state.starPulseEnabled,
    particleQuality = when (state.particleQuality) {
        "low" -> ParticleQuality.Low
        "high" -> ParticleQuality.High
        "off" -> ParticleQuality.Off
        else -> ParticleQuality.Auto
    },
)
