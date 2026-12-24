package cn.toside.music.mobile.vinyl

import android.view.View
import android.widget.FrameLayout
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.platform.ViewCompositionStrategy
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.setViewTreeLifecycleOwner
import androidx.savedstate.SavedStateRegistryOwner
import androidx.savedstate.setViewTreeSavedStateRegistryOwner
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.uimanager.events.RCTEventEmitter

/** 在 React Navigation 临时移除或重建播放器界面时保留黑胶旋转角度。 */
private object hei_jiao_shi_jue_ji_yi {
    val xuan_zhuan_shi_zhong = VinylRotationClock()
}

class VinylPlayerView(context: ThemedReactContext) : FrameLayout(context) {
    private val bo_fang_qi_zhuang_tai = mutableStateOf(VinylPlayerState())
    private var dai_chu_li_ge_ci: VinylLyricsUpdate? = null
    private val compose_shi_tu = ComposeView(context).apply {
        setViewCompositionStrategy(ViewCompositionStrategy.DisposeOnDetachedFromWindow)
        setContent {
            PageTypographyScope(bo_fang_qi_zhuang_tai.value) {
                PlayerScreen(bo_fang_qi_zhuang_tai.value, hei_jiao_shi_jue_ji_yi.xuan_zhuan_shi_zhong) { dong_zuo_ming, dong_zuo_zhi ->
                    val shi_jian_shu_ju = Arguments.createMap().apply {
                        putString("action", dong_zuo_ming)
                        putDouble("value", dong_zuo_zhi)
                    }
                    (context as ReactContext).getJSModule(RCTEventEmitter::class.java)
                        .receiveEvent(this@VinylPlayerView.id, "topPlayerAction", shi_jian_shu_ju)
                }
            }
        }
    }

    init {
        registerLyricPreviewFonts(context)
        // React Navigation 持有 Activity；此处向 Compose 显式绑定生命周期与状态注册所有者。
        (context.currentActivity as? LifecycleOwner)?.let { sheng_ming_zhou_qi_suo_you_zhe ->
            setViewTreeLifecycleOwner(sheng_ming_zhou_qi_suo_you_zhe)
        }
        (context.currentActivity as? SavedStateRegistryOwner)?.let { zhuang_tai_zhu_ce_suo_you_zhe ->
            setViewTreeSavedStateRegistryOwner(zhuang_tai_zhu_ce_suo_you_zhe)
        }
        addView(compose_shi_tu, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        ViewCompat.setOnApplyWindowInsetsListener(this) { _, chuang_kou_nei_bian_ju ->
            geng_xin_an_quan_qu_yu(chuang_kou_nei_bian_ju)
            chuang_kou_nei_bian_ju
        }
    }

    fun updatePlayer(map: ReadableMap?) {
        if (map == null) return
        val shang_yi_zhuang_tai = bo_fang_qi_zhuang_tai.value
        val zui_xin_zhuang_tai = decodeVinylPlayerState(map)
        bo_fang_qi_zhuang_tai.value = mergeVinylPlayerUpdate(shang_yi_zhuang_tai, zui_xin_zhuang_tai, dai_chu_li_ge_ci)
        if (shang_yi_zhuang_tai.trackId != zui_xin_zhuang_tai.trackId || dai_chu_li_ge_ci?.trackId == zui_xin_zhuang_tai.trackId) {
            dai_chu_li_ge_ci = null
        }
        geng_xin_an_quan_qu_yu()
    }

    fun updateLyrics(payload: ReadableMap?) {
        if (payload == null) return
        val ge_ci_geng_xin = VinylLyricsUpdate(
            trackId = if (payload.hasKey("trackId") && !payload.isNull("trackId")) payload.getString("trackId") ?: "" else "",
            lines = decodeVinylLyrics(if (payload.hasKey("lines") && !payload.isNull("lines")) payload.getArray("lines") else null),
        )
        if (bo_fang_qi_zhuang_tai.value.trackId == ge_ci_geng_xin.trackId) {
            bo_fang_qi_zhuang_tai.value = bo_fang_qi_zhuang_tai.value.copy(
                lyrics = ge_ci_geng_xin.lines,
                lyricTrackId = ge_ci_geng_xin.trackId,
            )
            dai_chu_li_ge_ci = null
        } else {
            dai_chu_li_ge_ci = ge_ci_geng_xin
        }
    }

    // RN 0.73 会缓存 StatusBar.currentHeight；在屏幕密度或刘海区域变化后改用当前窗口几何尺寸。
    // RNN 可能已经排除了底部导航栏区域。
    private fun geng_xin_an_quan_qu_yu(chuang_kou_nei_bian_ju: WindowInsetsCompat? = ViewCompat.getRootWindowInsets(this)) {
        if (chuang_kou_nei_bian_ju == null || width == 0 || height == 0) return
        val xi_tong_lan_bian_ju = chuang_kou_nei_bian_ju.getInsets(
            WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
        )
        val wen_ding_xi_tong_lan_bian_ju = chuang_kou_nei_bian_ju.getInsetsIgnoringVisibility(
            WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
        )
        // RNN 在屏幕方向切换期间可能会消费状态栏内边距。
        // 其窗口本身保持状态栏可见；保留系统平台高度作为兜底，再减去当前视图在窗口中的实际偏移。
        val zhuang_tai_lan_gao_du_zi_yuan_id = resources.getIdentifier("status_bar_height", "dimen", "android")
        val zhuang_tai_lan_gao_du =
            if (zhuang_tai_lan_gao_du_zi_yuan_id != 0) resources.getDimensionPixelSize(zhuang_tai_lan_gao_du_zi_yuan_id) else 0
        val shi_tu_chuang_kou_wei_zhi = IntArray(2)
        val gen_shi_tu_chuang_kou_wei_zhi = IntArray(2)
        getLocationInWindow(shi_tu_chuang_kou_wei_zhi)
        rootView.getLocationInWindow(gen_shi_tu_chuang_kou_wei_zhi)
        val ping_mu_mi_du = resources.displayMetrics.density
        val ding_bu_nei_bian_ju =
            (gen_shi_tu_chuang_kou_wei_zhi[1] + maxOf(xi_tong_lan_bian_ju.top, wen_ding_xi_tong_lan_bian_ju.top, zhuang_tai_lan_gao_du) - shi_tu_chuang_kou_wei_zhi[1])
                .coerceAtLeast(0) / ping_mu_mi_du
        val di_bu_nei_bian_ju =
            (shi_tu_chuang_kou_wei_zhi[1] + height - (gen_shi_tu_chuang_kou_wei_zhi[1] + rootView.height - xi_tong_lan_bian_ju.bottom))
                .coerceAtLeast(0) / ping_mu_mi_du
        val qi_shi_nei_bian_ju =
            (gen_shi_tu_chuang_kou_wei_zhi[0] + xi_tong_lan_bian_ju.left - shi_tu_chuang_kou_wei_zhi[0])
                .coerceAtLeast(0) / ping_mu_mi_du
        val jie_shu_nei_bian_ju =
            (shi_tu_chuang_kou_wei_zhi[0] + width - (gen_shi_tu_chuang_kou_wei_zhi[0] + rootView.width - xi_tong_lan_bian_ju.right))
                .coerceAtLeast(0) / ping_mu_mi_du
        if (bo_fang_qi_zhuang_tai.value.topInset != ding_bu_nei_bian_ju ||
            bo_fang_qi_zhuang_tai.value.bottomInset != di_bu_nei_bian_ju ||
            bo_fang_qi_zhuang_tai.value.startInset != qi_shi_nei_bian_ju ||
            bo_fang_qi_zhuang_tai.value.endInset != jie_shu_nei_bian_ju) {
            bo_fang_qi_zhuang_tai.value = bo_fang_qi_zhuang_tai.value.copy(
                topInset = ding_bu_nei_bian_ju,
                bottomInset = di_bu_nei_bian_ju,
                startInset = qi_shi_nei_bian_ju,
                endInset = jie_shu_nei_bian_ju,
            )
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        ViewCompat.requestApplyInsets(this)
    }

    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
        compose_shi_tu.measure(
            View.MeasureSpec.makeMeasureSpec(right - left, View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(bottom - top, View.MeasureSpec.EXACTLY),
        )
        compose_shi_tu.layout(0, 0, right - left, bottom - top)
        geng_xin_an_quan_qu_yu()
    }

    fun dispose() { compose_shi_tu.disposeComposition() }
}

class VinylPlayerViewManager : SimpleViewManager<VinylPlayerView>() {
    override fun getName() = "LXVinylPlayer"
    override fun createViewInstance(context: ThemedReactContext) = VinylPlayerView(context)
    @ReactProp(name = "playerState")
    fun setPlayerState(view: VinylPlayerView, state: ReadableMap?) = view.updatePlayer(state)
    @ReactProp(name = "lyrics")
    fun setLyrics(view: VinylPlayerView, lyrics: ReadableMap?) = view.updateLyrics(lyrics)
    override fun getExportedCustomDirectEventTypeConstants(): MutableMap<String, Any> =
        mutableMapOf("topPlayerAction" to mapOf("registrationName" to "onPlayerAction"))
    override fun onDropViewInstance(view: VinylPlayerView) { view.dispose(); super.onDropViewInstance(view) }
}
