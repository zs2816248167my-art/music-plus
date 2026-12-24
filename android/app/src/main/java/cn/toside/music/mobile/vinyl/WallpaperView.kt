package cn.toside.music.mobile.vinyl

import android.content.Context
import android.content.ContextWrapper
import android.net.Uri
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp
import java.io.File
import java.util.LinkedHashSet

private object WallpaperPlaybackRegistry {
    private val ben_di_views = LinkedHashSet<WallpaperView>()

    fun attach(view: WallpaperView) {
        ben_di_views.remove(view)
        ben_di_views.add(view)
        refresh()
    }

    fun detach(view: WallpaperView) {
        ben_di_views.remove(view)
        refresh()
    }

    fun refresh() {
        val huo_yue = ben_di_views.filter { it.canPlayVideo }.maxByOrNull { it.playbackPriority }
        ben_di_views.forEach { it.setPlaybackEnabled(it === huo_yue) }
    }
}

/** Media3-backed view used for imported video wallpapers. */
class WallpaperView(context: Context) : FrameLayout(context) {
    private val player = ExoPlayer.Builder(context.applicationContext).build()
    private val bo_fang_qi_shi_tu = PlayerView(context).apply {
        useController = false
        resizeMode = AspectRatioFrameLayout.RESIZE_MODE_ZOOM
        setShutterBackgroundColor(android.graphics.Color.TRANSPARENT)
        player = this@WallpaperView.player
        layoutParams = LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    }
    private var dang_qian_lu_jing = ""
    private var dang_qian_lei_xing = "none"
    private var yi_jia_zai_lu_jing = ""
    private var ben_di_attached = false
    private var host_resumed = true
    private var ben_di_released = false
    internal var playbackPriority = 0
        set(value) { field = value; WallpaperPlaybackRegistry.refresh() }
    internal val canPlayVideo: Boolean get() = ben_di_attached && host_resumed && dang_qian_lei_xing == "video" && dang_qian_lu_jing.isNotBlank()
    private val lifecycle_owner = findLifecycleOwner(context)
    private val lifecycle_observer = LifecycleEventObserver { _, _ ->
        host_resumed = lifecycle_owner?.lifecycle?.currentState?.isAtLeast(Lifecycle.State.RESUMED) ?: true
        WallpaperPlaybackRegistry.refresh()
    }

    init {
        addView(bo_fang_qi_shi_tu)
        player.repeatMode = Player.REPEAT_MODE_ALL
        player.volume = 0f
    }

    private fun refreshWallpaper() {
        if (dang_qian_lei_xing != "video" || dang_qian_lu_jing.isBlank()) {
            player.pause()
            WallpaperPlaybackRegistry.refresh()
            return
        }
        if (yi_jia_zai_lu_jing == dang_qian_lu_jing) {
            WallpaperPlaybackRegistry.refresh()
            return
        }
        yi_jia_zai_lu_jing = dang_qian_lu_jing
        val di_zhi = if (dang_qian_lu_jing.startsWith("/")) Uri.fromFile(File(dang_qian_lu_jing)) else Uri.parse(dang_qian_lu_jing)
        player.setMediaItem(MediaItem.fromUri(di_zhi))
        player.prepare()
        WallpaperPlaybackRegistry.refresh()
    }

    fun setPath(path: String) {
        if (path == dang_qian_lu_jing) return
        dang_qian_lu_jing = path
        refreshWallpaper()
    }

    fun setKind(kind: String) {
        if (kind == dang_qian_lei_xing) return
        dang_qian_lei_xing = kind
        refreshWallpaper()
    }

    internal fun setPlaybackEnabled(enabled: Boolean) {
        if (ben_di_released) return
        player.playWhenReady = enabled
    }

    fun release() {
        if (ben_di_released) return
        ben_di_released = true
        WallpaperPlaybackRegistry.detach(this)
        lifecycle_owner?.lifecycle?.removeObserver(lifecycle_observer)
        bo_fang_qi_shi_tu.player = null
        player.release()
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        ben_di_attached = true
        host_resumed = lifecycle_owner?.lifecycle?.currentState?.isAtLeast(Lifecycle.State.RESUMED) ?: true
        lifecycle_owner?.lifecycle?.addObserver(lifecycle_observer)
        WallpaperPlaybackRegistry.attach(this)
    }

    override fun onDetachedFromWindow() {
        ben_di_attached = false
        lifecycle_owner?.lifecycle?.removeObserver(lifecycle_observer)
        WallpaperPlaybackRegistry.detach(this)
        player.pause()
        super.onDetachedFromWindow()
    }
}

private fun findLifecycleOwner(context: Context): LifecycleOwner? {
    var dang_qian: Context? = context
    while (dang_qian != null) {
        if (dang_qian is LifecycleOwner) return dang_qian
        dang_qian = (dang_qian as? ContextWrapper)?.baseContext
    }
    return null
}

class WallpaperViewManager : SimpleViewManager<WallpaperView>() {
    override fun getName() = "LXWallpaperView"
    override fun createViewInstance(context: ThemedReactContext) = WallpaperView(context)

    @ReactProp(name = "path")
    fun setPath(view: WallpaperView, path: String?) = view.setPath(path ?: "")

    @ReactProp(name = "kind")
    fun setKind(view: WallpaperView, kind: String?) = view.setKind(kind ?: "none")

    override fun onDropViewInstance(view: WallpaperView) { view.release(); super.onDropViewInstance(view) }
}
