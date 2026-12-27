package cn.toside.music.mobile.vinyl

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.util.Log
import android.view.View
import android.widget.RemoteViews
import androidx.media.session.MediaButtonReceiver
import android.support.v4.media.session.PlaybackStateCompat
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.Collections
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.roundToInt
import cn.toside.music.mobile.R

internal data class MusicWidgetState(
    val trackId: String = "",
    val title: String = "",
    val artist: String = "",
    val artwork: String = "",
    val artworkUserAgent: String = "",
    val favoritesArtwork: String = "",
    val recentArtwork: String = "",
    val recommendationArtwork: String = "",
    val reportArtwork: String = "",
    val hasTrack: Boolean = false,
    val isPlaying: Boolean = false,
    val position: Double = 0.0,
    val duration: Double = 0.0,
    val seekRevision: Int = 0,
) {
    fun progress() = if (duration > 0.0) (position / duration).coerceIn(0.0, 1.0) else 0.0
}

private data class WidgetShortcutView(
    val viewId: Int,
    val artworkViewId: Int,
    val scrimViewId: Int,
    val iconViewId: Int,
    val labelViewId: Int,
    val artwork: String,
    val route: String,
    val label: String,
    val fallbackColor: Int,
)

internal object HomeWidgetController {
    private const val PREFS = "music_home_widget_state"
    private const val PROGRESS_REFRESH_SECONDS = 15.0
    @Volatile private var latest_zhuang_tai: MusicWidgetState? = null
    @Volatile private var rendered_zhuang_tai: MusicWidgetState? = null

    @Synchronized
    fun update(context: Context, state: MusicWidgetState) {
        val ying_yong_shang_xia_wen = context.applicationContext
        val shang_yi_ge = rendered_zhuang_tai ?: readState(ying_yong_shang_xia_wen)
        latest_zhuang_tai = state
        if (shang_yi_ge != null && !requiresRender(shang_yi_ge, state)) return
        rendered_zhuang_tai = state
        writeState(ying_yong_shang_xia_wen, state)
        updateAll(ying_yong_shang_xia_wen)
    }

    @Synchronized
    fun updatePlayer(context: Context, state: MusicWidgetState) {
        val ying_yong_shang_xia_wen = context.applicationContext
        val shang_yi_ge = latest_zhuang_tai ?: readState(ying_yong_shang_xia_wen) ?: MusicWidgetState()
        update(ying_yong_shang_xia_wen, state.copy(
            favoritesArtwork = shang_yi_ge.favoritesArtwork,
            recentArtwork = shang_yi_ge.recentArtwork,
            recommendationArtwork = shang_yi_ge.recommendationArtwork,
            reportArtwork = shang_yi_ge.reportArtwork,
        ))
    }

    @Synchronized
    fun updateShortcutArtworks(context: Context, artworks: Map<String, String>, userAgent: String?) {
        val ying_yong_shang_xia_wen = context.applicationContext
        val shang_yi_ge = latest_zhuang_tai ?: readState(ying_yong_shang_xia_wen) ?: MusicWidgetState()
        val state = shang_yi_ge.copy(
            artworkUserAgent = userAgent ?: shang_yi_ge.artworkUserAgent,
            favoritesArtwork = artworks["favorites"] ?: shang_yi_ge.favoritesArtwork,
            recentArtwork = artworks["recent"] ?: shang_yi_ge.recentArtwork,
            recommendationArtwork = artworks["recommendation"] ?: shang_yi_ge.recommendationArtwork,
            reportArtwork = artworks["report"] ?: shang_yi_ge.reportArtwork,
        )
        if (state == shang_yi_ge) return
        latest_zhuang_tai = state
        rendered_zhuang_tai = state
        writeState(ying_yong_shang_xia_wen, state)
        updateAll(ying_yong_shang_xia_wen)
    }

    fun updateAll(context: Context) {
        val ying_yong_shang_xia_wen = context.applicationContext
        val state = latest_zhuang_tai ?: readState(ying_yong_shang_xia_wen) ?: MusicWidgetState()
        latest_zhuang_tai = state
        val guan_li_qi = AppWidgetManager.getInstance(ying_yong_shang_xia_wen)
        updateProvider(ying_yong_shang_xia_wen, guan_li_qi, CompactMusicWidgetProvider::class.java, R.layout.widget_music_compact, state)
        updateProvider(ying_yong_shang_xia_wen, guan_li_qi, FeatureMusicWidgetProvider::class.java, R.layout.widget_music_feature, state)
    }

    fun updateProvider(context: Context, guan_li_qi: AppWidgetManager, layout: Int, ben_di_ids: IntArray) {
        val state = latest_zhuang_tai ?: readState(context.applicationContext) ?: MusicWidgetState()
        ben_di_ids.forEach { id -> guan_li_qi.updateAppWidget(id, createRemoteViews(context, id, layout, state)) }
    }

    private fun updateProvider(context: Context, guan_li_qi: AppWidgetManager, provider: Class<out AppWidgetProvider>, layout: Int, state: MusicWidgetState) {
        val ben_di_ids = guan_li_qi.getAppWidgetIds(ComponentName(context, provider))
        ben_di_ids.forEach { id -> guan_li_qi.updateAppWidget(id, createRemoteViews(context, id, layout, state)) }
    }

    private fun requiresRender(shang_yi_ge: MusicWidgetState, next: MusicWidgetState): Boolean =
        shang_yi_ge.trackId != next.trackId || shang_yi_ge.title != next.title || shang_yi_ge.artist != next.artist ||
            shang_yi_ge.artwork != next.artwork || shang_yi_ge.hasTrack != next.hasTrack || shang_yi_ge.isPlaying != next.isPlaying ||
            shang_yi_ge.favoritesArtwork != next.favoritesArtwork || shang_yi_ge.recentArtwork != next.recentArtwork ||
            shang_yi_ge.recommendationArtwork != next.recommendationArtwork || shang_yi_ge.reportArtwork != next.reportArtwork ||
            shang_yi_ge.artworkUserAgent != next.artworkUserAgent ||
            shang_yi_ge.seekRevision != next.seekRevision || abs(shang_yi_ge.position - next.position) >= PROGRESS_REFRESH_SECONDS ||
            shang_yi_ge.duration != next.duration

    private fun writeState(context: Context, state: MusicWidgetState) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString("trackId", state.trackId)
            .putString("title", state.title)
            .putString("artist", state.artist)
            .putString("artwork", state.artwork)
            .putString("artworkUserAgent", state.artworkUserAgent)
            .putString("favoritesArtwork", state.favoritesArtwork)
            .putString("recentArtwork", state.recentArtwork)
            .putString("recommendationArtwork", state.recommendationArtwork)
            .putString("reportArtwork", state.reportArtwork)
            .putBoolean("hasTrack", state.hasTrack)
            .putBoolean("isPlaying", state.isPlaying)
            .putFloat("position", state.position.toFloat())
            .putFloat("duration", state.duration.toFloat())
            .putInt("seekRevision", state.seekRevision)
            .apply()
    }

    private fun readState(context: Context): MusicWidgetState? {
        val pian_hao_she_zhi = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (!pian_hao_she_zhi.contains("hasTrack")) return null
        return MusicWidgetState(
            trackId = pian_hao_she_zhi.getString("trackId", "").orEmpty(),
            title = pian_hao_she_zhi.getString("title", "").orEmpty(),
            artist = pian_hao_she_zhi.getString("artist", "").orEmpty(),
            artwork = pian_hao_she_zhi.getString("artwork", "").orEmpty(),
            artworkUserAgent = pian_hao_she_zhi.getString("artworkUserAgent", "").orEmpty(),
            favoritesArtwork = pian_hao_she_zhi.getString("favoritesArtwork", "").orEmpty(),
            recentArtwork = pian_hao_she_zhi.getString("recentArtwork", "").orEmpty(),
            recommendationArtwork = pian_hao_she_zhi.getString("recommendationArtwork", "").orEmpty(),
            reportArtwork = pian_hao_she_zhi.getString("reportArtwork", "").orEmpty(),
            hasTrack = pian_hao_she_zhi.getBoolean("hasTrack", false),
            isPlaying = pian_hao_she_zhi.getBoolean("isPlaying", false),
            position = pian_hao_she_zhi.getFloat("position", 0f).toDouble(),
            duration = pian_hao_she_zhi.getFloat("duration", 0f).toDouble(),
            seekRevision = pian_hao_she_zhi.getInt("seekRevision", 0),
        )
    }
}

private fun createRemoteViews(context: Context, widgetId: Int, layout: Int, state: MusicWidgetState): RemoteViews {
    val ben_di_views = RemoteViews(context.packageName, layout)
    val hasTrack = state.hasTrack
    ben_di_views.setTextViewText(R.id.widget_title, if (hasTrack) state.title.ifBlank { "未知歌曲" } else "Auralis · 星聆")
    ben_di_views.setTextViewText(R.id.widget_artist, if (hasTrack) state.artist.ifBlank { "未知歌手" } else "选择歌曲开始播放")
    ben_di_views.setContentDescription(R.id.widget_artwork, if (hasTrack) "专辑封面：${state.title}" else "Auralis · 星聆")
    ben_di_views.setContentDescription(R.id.widget_root, "Auralis · 星聆 音乐播放器")
    ben_di_views.setContentDescription(R.id.widget_previous, "上一首")
    ben_di_views.setContentDescription(R.id.widget_play, if (state.isPlaying) "暂停" else "播放")
    ben_di_views.setContentDescription(R.id.widget_next, "下一首")
    ben_di_views.setViewVisibility(R.id.widget_progress, if (hasTrack && state.duration > 0.0) View.VISIBLE else View.INVISIBLE)
    ben_di_views.setProgressBar(R.id.widget_progress, 1000, (state.progress() * 1000).roundToInt(), false)
    ben_di_views.setImageViewResource(R.id.widget_play, if (state.isPlaying) R.drawable.ic_widget_pause else R.drawable.ic_widget_play)
    listOf(R.id.widget_previous, R.id.widget_play, R.id.widget_next).forEach {
        ben_di_views.setBoolean(it, "setEnabled", hasTrack)
        ben_di_views.setFloat(it, "setAlpha", if (hasTrack) 1f else .45f)
    }
    ben_di_views.setOnClickPendingIntent(R.id.widget_previous, mediaButton(context, PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS))
    ben_di_views.setOnClickPendingIntent(R.id.widget_play, mediaButton(context, PlaybackStateCompat.ACTION_PLAY_PAUSE))
    ben_di_views.setOnClickPendingIntent(R.id.widget_next, mediaButton(context, PlaybackStateCompat.ACTION_SKIP_TO_NEXT))
    ben_di_views.setOnClickPendingIntent(R.id.widget_root, shortcut(context, widgetId, "home"))

    if (layout == R.layout.widget_music_feature) {
        listOf(
            WidgetShortcutView(R.id.shortcut_favorites, R.id.shortcut_favorites_artwork, R.id.shortcut_favorites_scrim, R.id.shortcut_favorites_icon, R.id.shortcut_favorites_label, state.favoritesArtwork, "nav_love", "喜欢", Color.parseColor("#FF3D3348")),
            WidgetShortcutView(R.id.shortcut_recent, R.id.shortcut_recent_artwork, R.id.shortcut_recent_scrim, R.id.shortcut_recent_icon, R.id.shortcut_recent_label, state.recentArtwork, "nav_love_recent", "最近播放", Color.parseColor("#FF30474F")),
            WidgetShortcutView(R.id.shortcut_recommend, R.id.shortcut_recommend_artwork, R.id.shortcut_recommend_scrim, R.id.shortcut_recommend_icon, R.id.shortcut_recommend_label, state.recommendationArtwork, "nav_search", "今日推荐", Color.parseColor("#FF584727")),
            WidgetShortcutView(R.id.shortcut_report, R.id.shortcut_report_artwork, R.id.shortcut_report_scrim, R.id.shortcut_report_icon, R.id.shortcut_report_label, state.reportArtwork, "nav_report", "听歌报告", Color.parseColor("#FF344B35")),
        ).forEach { tile ->
            ben_di_views.setOnClickPendingIntent(tile.viewId, shortcut(context, widgetId, tile.route))
            ben_di_views.setContentDescription(tile.viewId, tile.label)
            val tile_feng_mian = WidgetArtworkCache.get(context, tile.artwork, state.artworkUserAgent) { HomeWidgetController.updateAll(context) }
            val has_feng_mian = tile_feng_mian != null
            ben_di_views.setViewVisibility(tile.artworkViewId, if (has_feng_mian) View.VISIBLE else View.GONE)
            ben_di_views.setViewVisibility(tile.scrimViewId, if (has_feng_mian) View.VISIBLE else View.GONE)
            if (tile_feng_mian != null) ben_di_views.setImageViewBitmap(tile.artworkViewId, tile_feng_mian)
            val ben_di_foreground = if (has_feng_mian) Color.WHITE else tile.fallbackColor
            ben_di_views.setTextColor(tile.labelViewId, ben_di_foreground)
            ben_di_views.setInt(tile.iconViewId, "setColorFilter", ben_di_foreground)
        }
    }

    val feng_mian = WidgetArtworkCache.get(context, state.artwork, state.artworkUserAgent) { HomeWidgetController.updateAll(context) }
    if (feng_mian != null) ben_di_views.setImageViewBitmap(R.id.widget_artwork, feng_mian)
    else ben_di_views.setImageViewResource(R.id.widget_artwork, R.drawable.ic_widget_music)
    return ben_di_views
}

private fun mediaButton(context: Context, action: Long): PendingIntent? =
    MediaButtonReceiver.buildMediaButtonPendingIntent(context, action)

private fun shortcut(context: Context, widgetId: Int, route: String): PendingIntent {
    val yi_tu = Intent(context, WidgetNavigationReceiver::class.java)
        .setAction("cn.toside.music.mobile.WIDGET_ROUTE.$route")
        .putExtra(WidgetNavigationReceiver.EXTRA_ROUTE, route)
    val ben_di_flags = PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0
    return PendingIntent.getBroadcast(context, widgetId * 31 + route.hashCode(), yi_tu, ben_di_flags)
}

private object WidgetArtworkCache {
    private const val MAX_DOWNLOAD_BYTES = 8 * 1024 * 1024
    private const val MAX_DIMENSION = 256
    private val ben_di_executor = Executors.newSingleThreadExecutor()
    private val huan_cun = ConcurrentHashMap<String, Bitmap>()
    private val dai_chu_li = Collections.newSetFromMap(ConcurrentHashMap<String, Boolean>())

    fun get(context: Context, source: String, userAgent: String, onReady: () -> Unit): Bitmap? {
        if (source.isBlank()) return null
        huan_cun[source]?.let { return it }
        if (dai_chu_li.add(source)) {
            ben_di_executor.execute {
                try {
                    val zi_jie_shu = readArtwork(context.applicationContext, source, userAgent) ?: return@execute
                    val bian_jie = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                    BitmapFactory.decodeByteArray(zi_jie_shu, 0, zi_jie_shu.size, bian_jie)
                    var cai_yang = 1
                    while (max(bian_jie.outWidth, bian_jie.outHeight) / cai_yang > MAX_DIMENSION) cai_yang *= 2
                    val wei_tu = BitmapFactory.decodeByteArray(zi_jie_shu, 0, zi_jie_shu.size, BitmapFactory.Options().apply { inSampleSize = cai_yang })
                    if (wei_tu != null) {
                        huan_cun[source] = wei_tu
                        onReady()
                    }
                } catch (error: Exception) {
                    Log.w("MusicHomeWidget", "Unable to load widget artwork", error)
                } finally {
                    dai_chu_li.remove(source)
                }
            }
        }
        return null
    }

    private fun readArtwork(context: Context, source: String, userAgent: String): ByteArray? {
        val di_zhi = Uri.parse(source)
        val shu_ru = when (di_zhi.scheme?.lowercase()) {
            "file" -> di_zhi.path?.let { FileInputStream(File(it)) }
            "content", "android.resource" -> context.contentResolver.openInputStream(di_zhi)
            "http", "https" -> {
                val lian_jie = URL(source).openConnection() as HttpURLConnection
                lian_jie.connectTimeout = 5000
                lian_jie.readTimeout = 7000
                lian_jie.setRequestProperty("User-Agent", userAgent.ifBlank { "MUSIC++ Android Widget" })
                lian_jie.connect()
                lian_jie.inputStream
            }
            else -> null
        } ?: return null
        return shu_ru.use { stream ->
            val shu_chu = ByteArrayOutputStream()
            val huan_chong = ByteArray(16 * 1024)
            var zong_shu = 0
            while (true) {
                val shu_liang = stream.read(huan_chong)
                if (shu_liang < 0) break
                zong_shu += shu_liang
                if (zong_shu > MAX_DOWNLOAD_BYTES) return@use null
                shu_chu.write(huan_chong, 0, shu_liang)
            }
            shu_chu.toByteArray()
        }
    }
}

class CompactMusicWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, guan_li_qi: AppWidgetManager, ben_di_ids: IntArray) {
        HomeWidgetController.updateProvider(context, guan_li_qi, R.layout.widget_music_compact, ben_di_ids)
    }
}

class FeatureMusicWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, guan_li_qi: AppWidgetManager, ben_di_ids: IntArray) {
        HomeWidgetController.updateProvider(context, guan_li_qi, R.layout.widget_music_feature, ben_di_ids)
    }
}

class WidgetNavigationReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, yi_tu: Intent) {
        VinylNavigation.open(context, yi_tu.getStringExtra(EXTRA_ROUTE).orEmpty())
    }

    companion object { const val EXTRA_ROUTE = "widget_route" }
}
