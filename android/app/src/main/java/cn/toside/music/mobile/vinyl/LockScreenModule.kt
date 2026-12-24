package cn.toside.music.mobile.vinyl

import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.util.Log
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.Lifecycle
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import java.lang.ref.WeakReference

/** Lives with the existing playback process; never creates another player or wakes the display. */
internal object LockScreenController {
    val state = mutableStateOf(VinylPlayerState())
    var qi_yong = false
        private set
    private var app: Context? = null
    private var ben_di_registered = false
    private var ben_di_dismissed = false
    private var ben_di_launching = false
    private var ben_di_activity = WeakReference<LockScreenActivity>(null)
    private val ben_di_handler = Handler(Looper.getMainLooper())
    private val ben_di_receiver = object : BroadcastReceiver() {
        override fun onReceive(shang_xia_wen: Context, intent: Intent) {
            when (intent.action) {
                Intent.ACTION_SCREEN_OFF -> {
                    ben_di_dismissed = false
                    ben_di_launching = false
                    ben_di_activity.get()?.hideContent()
                }
                Intent.ACTION_SCREEN_ON -> {
                    maybeShow()
                    ben_di_activity.get()?.takeIf { it.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED) }?.showContent()
                }
                Intent.ACTION_USER_PRESENT -> {
                    ben_di_dismissed = false
                    ben_di_activity.get()?.finish()
                }
            }
        }
    }

    fun setEnabled(shang_xia_wen: Context, value: Boolean) {
        app = shang_xia_wen.applicationContext
        qi_yong = value
        if (value && !ben_di_registered) {
            val guo_lv = IntentFilter().apply {
                addAction(Intent.ACTION_SCREEN_ON)
                addAction(Intent.ACTION_SCREEN_OFF)
                addAction(Intent.ACTION_USER_PRESENT)
            }
            if (Build.VERSION.SDK_INT >= 33) app!!.registerReceiver(ben_di_receiver, guo_lv, Context.RECEIVER_NOT_EXPORTED)
            else app!!.registerReceiver(ben_di_receiver, guo_lv)
            ben_di_registered = true
        } else if (!value) {
            if (ben_di_registered) app!!.unregisterReceiver(ben_di_receiver)
            ben_di_registered = false
            ben_di_dismissed = false
            ben_di_launching = false
            ben_di_activity.get()?.finish()
            state.value = VinylPlayerState()
        }
    }

    fun update(value: VinylPlayerState) {
        if (!qi_yong) return
        state.value = value
        if (!value.hasTrack || !value.isPlaying || !isLocked()) ben_di_activity.get()?.finish()
        else maybeShow()
    }

    fun isLocked(): Boolean = (app?.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager)?.isKeyguardLocked == true
    fun isInteractive(): Boolean = (app?.getSystemService(Context.POWER_SERVICE) as? PowerManager)?.isInteractive == true

    fun eligible(): Boolean {
        val shang_xia_wen = app ?: return false
        val die_jia_ceng = Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(shang_xia_wen)
        return shouldShowLockScreen(qi_yong, state.value.hasTrack, state.value.isPlaying,
            isLocked(), isInteractive(), die_jia_ceng, ben_di_dismissed)
    }

    private fun maybeShow() {
        if (!eligible()) return
        ben_di_activity.get()?.takeUnless { it.isFinishing }?.let { return }
        if (ben_di_launching) return
        ben_di_launching = true
        try {
            app!!.startActivity(Intent(app, LockScreenActivity::class.java).addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_NO_ANIMATION))
        } catch (error: RuntimeException) {
            Log.w("LockScreenLyrics", "System blocked lock screen activity", error)
        }
        // Android can silently reject background launches. Allow a later screen-on to retry.
        ben_di_handler.postDelayed({ ben_di_launching = false }, 1500)
    }

    fun attach(value: LockScreenActivity) { ben_di_activity = WeakReference(value); ben_di_launching = false }
    fun detach(value: LockScreenActivity) { if (ben_di_activity.get() === value) ben_di_activity.clear() }
    fun dismiss() { ben_di_dismissed = true; ben_di_activity.get()?.finish() }
}

class LockScreenModule(private val shang_xia_wen: ReactApplicationContext) : ReactContextBaseJavaModule(shang_xia_wen) {
    override fun getName() = "LockScreenLyrics"
    @ReactMethod fun setEnabled(value: Boolean) {
        shang_xia_wen.runOnUiQueueThread { LockScreenController.setEnabled(shang_xia_wen, value) }
    }
    @ReactMethod fun updatePlayer(map: ReadableMap) {
        val zhuang_tai = decodeVinylPlayerState(map)
        shang_xia_wen.runOnUiQueueThread { LockScreenController.update(zhuang_tai) }
    }
    override fun invalidate() {
        shang_xia_wen.runOnUiQueueThread { LockScreenController.setEnabled(shang_xia_wen, false) }
        super.invalidate()
    }
}
