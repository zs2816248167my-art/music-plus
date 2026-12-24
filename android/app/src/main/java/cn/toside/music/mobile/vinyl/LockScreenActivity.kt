package cn.toside.music.mobile.vinyl

import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.compose.ui.platform.ComposeView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.compose.runtime.mutableStateOf

/** An isolated surface above keyguard. Closing it always returns to the system lock screen. */
class LockScreenActivity : AppCompatActivity() {
    private var content: ComposeView? = null
    private val nei_bian_ju = mutableStateOf(floatArrayOf(0f, 0f, 0f, 0f))
    private val shi_zhong = VinylRotationClock()
    // Some ROMs omit USER_PRESENT when biometric/trust unlock occludes keyguard.
    // Poll only while this small surface is resumed; never while the display sleeps.
    private val check_keyguard = object : Runnable {
        override fun run() {
            if (!LockScreenController.isLocked()) { finish(); return }
            window.decorView.postDelayed(this, 500)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (!LockScreenController.eligible()) { finish(); return }
        if (Build.VERSION.SDK_INT >= 27) setShowWhenLocked(true)
        else @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED)
        // No DISMISS_KEYGUARD, TURN_SCREEN_ON or KEEP_SCREEN_ON flags.
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT
        window.setBackgroundDrawableResource(android.R.color.black)
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }
        LockScreenController.attach(this)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = LockScreenController.dismiss()
        })
    }

    override fun onResume() {
        super.onResume()
        if (!LockScreenController.eligible()) { finish(); return }
        showContent()
        window.decorView.removeCallbacks(check_keyguard)
        window.decorView.post(check_keyguard)
    }

    override fun onPause() {
        window.decorView.removeCallbacks(check_keyguard)
        super.onPause()
    }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent) }

    fun showContent() {
        if (content != null || isFinishing || !LockScreenController.eligible()) return
        val view = ComposeView(this)
        content = view
        view.setContent {
            val pin_pu_tiao = nei_bian_ju.value
            val state = LockScreenController.state.value.copy(topInset = pin_pu_tiao[0], bottomInset = pin_pu_tiao[1],
                startInset = pin_pu_tiao[2], endInset = pin_pu_tiao[3])
            PageTypographyScope(state) { LockScreenPlayer(state, shi_zhong, LockScreenController::dismiss) }
        }
        setContentView(view)
        ViewCompat.setOnApplyWindowInsetsListener(view) { _, value ->
            val pin_pu_tiao = value.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val density = resources.displayMetrics.density
            nei_bian_ju.value = floatArrayOf(pin_pu_tiao.top / density, pin_pu_tiao.bottom / density, pin_pu_tiao.left / density, pin_pu_tiao.right / density)
            value
        }
        ViewCompat.requestApplyInsets(view)
    }

    fun hideContent() { content?.disposeComposition(); content = null }
    override fun onStop() { hideContent(); super.onStop() }
    override fun onDestroy() { hideContent(); LockScreenController.detach(this); super.onDestroy() }
}
