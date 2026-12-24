package cn.toside.music.mobile.vinyl

import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableType

/** 解码 React Native 传入的逐行与逐字歌词数据。 */
internal fun decodeVinylLyrics(lines: ReadableArray?): List<VinylLyricLine> {
    if (lines == null) return emptyList()
    return (0 until lines.size()).map { hang_suo_yin ->
        val ge_ci_hang_map = if (lines.getType(hang_suo_yin) == ReadableType.Map) lines.getMap(hang_suo_yin) else null
        fun du_qu_wen_ben(jian_ming: String) =
            if (ge_ci_hang_map?.hasKey(jian_ming) == true && ge_ci_hang_map.getType(jian_ming) == ReadableType.String) {
                ge_ci_hang_map.getString(jian_ming) ?: ""
            } else {
                ""
            }
        val hang_shi_jian =
            if (ge_ci_hang_map?.hasKey("time") == true && ge_ci_hang_map.getType("time") == ReadableType.Number) {
                ge_ci_hang_map.getDouble("time")
            } else {
                Double.NaN
            }
        val ke_jian_wen_ben = du_qu_wen_ben("text")
        val zhu_zi_lie_biao = if (ge_ci_hang_map?.hasKey("words") == true && ge_ci_hang_map.getType("words") == ReadableType.Array) {
            val zhu_zi_shu_zu = ge_ci_hang_map.getArray("words")!!
            (0 until zhu_zi_shu_zu.size()).mapNotNull { zi_suo_yin ->
                val dan_ci_map = if (zhu_zi_shu_zu.getType(zi_suo_yin) == ReadableType.Map) zhu_zi_shu_zu.getMap(zi_suo_yin) else null
                fun du_qu_shu_zhi(jian_ming: String) =
                    if (dan_ci_map?.hasKey(jian_ming) == true && dan_ci_map.getType(jian_ming) == ReadableType.Number) {
                        dan_ci_map.getDouble(jian_ming)
                    } else {
                        Double.NaN
                    }
                val qi_shi_wei_zhi = du_qu_shu_zhi("start")
                val jie_shu_wei_zhi = du_qu_shu_zhi("end")
                val kai_shi_shi_jian = du_qu_shu_zhi("startTime")
                val jie_shu_shi_jian = du_qu_shu_zhi("endTime")
                if (qi_shi_wei_zhi.isFinite() && jie_shu_wei_zhi.isFinite() && qi_shi_wei_zhi >= 0 &&
                    jie_shu_wei_zhi > qi_shi_wei_zhi && jie_shu_wei_zhi <= ke_jian_wen_ben.length &&
                    kai_shi_shi_jian.isFinite() && jie_shu_shi_jian.isFinite() && jie_shu_shi_jian > kai_shi_shi_jian) {
                    VinylLyricWord(qi_shi_wei_zhi.toInt(), jie_shu_wei_zhi.toInt(), kai_shi_shi_jian, jie_shu_shi_jian)
                } else {
                    null
                }
            }
        } else {
            emptyList()
        }
        VinylLyricLine(hang_shi_jian, ke_jian_wen_ben, du_qu_wen_ben("translation"), zhu_zi_lie_biao)
    }
}

/** 解码 React Native 传入的黑胶播放器完整状态字典。 */
internal fun decodeVinylPlayerState(map: ReadableMap): VinylPlayerState {
    fun du_qu_zi_fu_chuan(jian_ming: String, mo_ren_zhi: String = "") =
        if (map.hasKey(jian_ming) && !map.isNull(jian_ming)) map.getString(jian_ming) ?: mo_ren_zhi else mo_ren_zhi
    fun du_qu_shu_zi(jian_ming: String, mo_ren_zhi: Double = 0.0) =
        if (map.hasKey(jian_ming) && !map.isNull(jian_ming)) map.getDouble(jian_ming) else mo_ren_zhi
    fun du_qu_bu_er(jian_ming: String, mo_ren_zhi: Boolean = false) =
        if (map.hasKey(jian_ming) && map.getType(jian_ming) == ReadableType.Boolean) map.getBoolean(jian_ming) else mo_ren_zhi
    val shi_jue_pei_zhi_map =
        if (map.hasKey("reactiveVisuals") && map.getType("reactiveVisuals") == ReadableType.Map) map.getMap("reactiveVisuals") else null
    fun du_qu_shi_jue_shu_zhi(jian_ming: String, mo_ren_zhi: Float, zui_xiao_zhi: Float, zui_da_zhi: Float): Float {
        val yuan_shi_zhi =
            if (shi_jue_pei_zhi_map?.hasKey(jian_ming) == true && shi_jue_pei_zhi_map.getType(jian_ming) == ReadableType.Number) {
                shi_jue_pei_zhi_map.getDouble(jian_ming).toFloat()
            } else {
                mo_ren_zhi
            }
        return if (yuan_shi_zhi.isFinite()) yuan_shi_zhi.coerceIn(zui_xiao_zhi, zui_da_zhi) else mo_ren_zhi
    }
    fun du_qu_shi_jue_bu_er(jian_ming: String, mo_ren_zhi: Boolean) =
        if (shi_jue_pei_zhi_map?.hasKey(jian_ming) == true && shi_jue_pei_zhi_map.getType(jian_ming) == ReadableType.Boolean) {
            shi_jue_pei_zhi_map.getBoolean(jian_ming)
        } else {
            mo_ren_zhi
        }
    return VinylPlayerState(
        trackId = du_qu_zi_fu_chuan("trackId"),
        title = du_qu_zi_fu_chuan("title"),
        artist = du_qu_zi_fu_chuan("artist"),
        artwork = du_qu_zi_fu_chuan("artwork").ifBlank { null },
        isPlaying = du_qu_bu_er("isPlaying"),
        artworkUserAgent = du_qu_zi_fu_chuan("artworkUserAgent"),
        hasTrack = du_qu_bu_er("hasTrack"),
        isStopped = du_qu_bu_er("isStopped"),
        position = du_qu_shu_zi("position"),
        duration = du_qu_shu_zi("duration"),
        favorite = du_qu_bu_er("favorite"),
        status = du_qu_zi_fu_chuan("status"),
        playbackRate = du_qu_shu_zi("playbackRate", 1.0).let { bei_su -> if (bei_su.isFinite()) bei_su.coerceIn(.25, 4.0) else 1.0 },
        topInset = du_qu_shu_zi("topInset").toFloat(),
        bottomInset = du_qu_shu_zi("bottomInset").toFloat(),
        lyricsVisible = du_qu_bu_er("lyricsVisible"),
        activeLyric = du_qu_shu_zi("activeLyric").toInt(),
        playMode = du_qu_zi_fu_chuan("playMode", "listLoop"),
        seekRevision = du_qu_shu_zi("seekRevision").toInt(),
        immersiveVisualsEnabled = du_qu_bu_er("immersiveVisualsEnabled", true),
        reactiveVisuals = ReactiveVisuals(
            intensity = du_qu_shi_jue_shu_zhi("intensity", 0.85f, 0.00f, 2.00f),
            depth = du_qu_shi_jue_shu_zhi("depth", 0.20f, 0.00f, 1.00f),
            coverResolution = du_qu_shi_jue_shu_zhi("coverResolution", 512.00f, 64.00f, 512.00f).toInt(),
            cinema = du_qu_shi_jue_shu_zhi("cinema", 0.50f, 0.00f, 1.50f),
            particleSize = du_qu_shi_jue_shu_zhi("particleSize", 1.00f, 0.30f, 3.00f),
            speed = du_qu_shi_jue_shu_zhi("speed", 1.00f, 0.00f, 3.00f),
            twist = du_qu_shi_jue_shu_zhi("twist", 0.00f, 0.00f, 2.00f),
            colorTension = du_qu_shi_jue_shu_zhi("colorTension", 1.10f, 0.00f, 2.00f),
            bloom = du_qu_shi_jue_shu_zhi("bloom", 0.62f, 0.00f, 1.50f),
            scatter = du_qu_shi_jue_shu_zhi("scatter", 0.00f, 0.00f, 1.00f),
            backgroundDim = du_qu_shi_jue_shu_zhi("backgroundDim", 0.20f, 0.00f, 1.00f),
            terrainHeight = du_qu_shi_jue_shu_zhi("terrainHeight", 0.55f, 0.00f, 1.50f),
            terrainDepth = du_qu_shi_jue_shu_zhi("terrainDepth", 0.60f, 0.00f, 1.00f),
            terrainOffset = du_qu_shi_jue_shu_zhi("terrainOffset", 0.78f, 0.40f, 1.00f),
            kickSensitivity = du_qu_shi_jue_shu_zhi("kickSensitivity", 1.00f, 0.40f, 2.00f),
            kickLowHz = du_qu_shi_jue_shu_zhi("kickLowHz", 45.00f, 25.00f, 110.00f),
            kickHighHz = du_qu_shi_jue_shu_zhi("kickHighHz", 170.00f, 120.00f, 300.00f),
            bassWeight = du_qu_shi_jue_shu_zhi("bassWeight", 1.00f, 0.00f, 2.00f),
            midWeight = du_qu_shi_jue_shu_zhi("midWeight", 0.65f, 0.00f, 2.00f),
            trebleWeight = du_qu_shi_jue_shu_zhi("trebleWeight", 0.45f, 0.00f, 2.00f),
            cinemaEnabled = du_qu_shi_jue_bu_er("cinemaEnabled", true),
            particleGlow = du_qu_shi_jue_bu_er("particleGlow", false),
            outlineHighlight = du_qu_shi_jue_bu_er("outlineHighlight", false),
            starRiver = du_qu_shi_jue_bu_er("starRiver", true),
            terrainEnabled = du_qu_shi_jue_bu_er("terrainEnabled", false),
            spectrumEnabled = du_qu_shi_jue_bu_er("spectrumEnabled", false),
            kickAuto = du_qu_shi_jue_bu_er("kickAuto", true),
        ),
        particleQuality = if (map.hasKey("particleQuality") && map.getType("particleQuality") == ReadableType.String) du_qu_zi_fu_chuan("particleQuality", "auto") else "auto",
        lyricMotionEnabled = du_qu_bu_er("lyricMotionEnabled", true),
        lyricPulseEnabled = du_qu_bu_er("lyricPulseEnabled", true),
        starPulseEnabled = du_qu_bu_er("starPulseEnabled", true),
        lyricDisplayMode = du_qu_zi_fu_chuan("lyricDisplayMode", "single").let { xian_shi_mo_shi -> if (xian_shi_mo_shi == "multiple") xian_shi_mo_shi else "single" },
        lyricColor = du_qu_zi_fu_chuan("lyricColor", "#A8F6FF"),
        lyricFontSize = if (map.hasKey("lyricFontSize")) du_qu_shu_zi("lyricFontSize").toFloat().let { zi_hao -> if (zi_hao.isFinite()) zi_hao.coerceIn(16f, 56f) else 40f } else 40f,
        lyricFontFamily = normalizeLyricFont(du_qu_zi_fu_chuan("lyricFontFamily", "system")),
        pageFontFamily = normalizeLyricFont(du_qu_zi_fu_chuan("pageFontFamily", "system")),
        pageFontColor = du_qu_zi_fu_chuan("pageFontColor"),
        lyricAlign = du_qu_zi_fu_chuan("lyricAlign", "center"),
        backgroundMotion = du_qu_bu_er("backgroundMotion", true),
        respectReducedMotion = du_qu_bu_er("respectReducedMotion", true),
        wallpaperPath = du_qu_zi_fu_chuan("wallpaperPath"),
        wallpaperKind = du_qu_zi_fu_chuan("wallpaperKind", "none"),
        wallpaperScope = du_qu_zi_fu_chuan("wallpaperScope", "all"),
    )
}
