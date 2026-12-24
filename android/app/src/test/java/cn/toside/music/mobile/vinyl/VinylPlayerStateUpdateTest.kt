package cn.toside.music.mobile.vinyl

import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Test

class VinylPlayerStateUpdateTest {
    @Test fun frequentPlaybackUpdatesReuseLyricsButTrackChangesClearTheOldLyrics() {
        // 验证频繁播放进度更新复用既有歌词，而切歌时清空旧歌歌词并正确衔接先后到达的新歌词
        val ge_ci_lie_biao = listOf(VinylLyricLine(1200.0, "测试歌词", words = listOf(VinylLyricWord(0, 2, 1200.0, 1800.0))))
        val dang_qian_zhuang_tai = VinylPlayerState(trackId = "track", lyrics = ge_ci_lie_biao, lyricTrackId = "track")
        val jin_du_geng_xin_zhuang_tai = VinylPlayerState(trackId = "track", position = 3.0, activeLyric = 0)

        val he_bing_hou_zhuang_tai = mergeVinylPlayerUpdate(dang_qian_zhuang_tai, jin_du_geng_xin_zhuang_tai)

        assertSame(ge_ci_lie_biao, he_bing_hou_zhuang_tai.lyrics)
        assertEquals(3.0, he_bing_hou_zhuang_tai.position, 0.0)
        assertEquals("测试歌词", he_bing_hou_zhuang_tai.lyrics.single().text)

        val qie_ge_hou_zhuang_tai = mergeVinylPlayerUpdate(he_bing_hou_zhuang_tai, VinylPlayerState(trackId = "next", position = 0.0))
        assertEquals(emptyList<VinylLyricLine>(), qie_ge_hou_zhuang_tai.lyrics)

        val xia_yi_shou_ge_ci = listOf(VinylLyricLine(2400.0, "下一首歌词"))
        val zhuang_tai_xian_dao_jie_guo = mergeVinylPlayerUpdate(
            he_bing_hou_zhuang_tai,
            VinylPlayerState(trackId = "next", position = 0.0),
        )
        val ge_ci_xian_dao_jie_guo = mergeVinylPlayerUpdate(
            he_bing_hou_zhuang_tai,
            VinylPlayerState(trackId = "next", position = 0.0),
            VinylLyricsUpdate("next", xia_yi_shou_ge_ci),
        )
        val ge_ci_hou_dao_jie_guo = mergeVinylPlayerUpdate(
            zhuang_tai_xian_dao_jie_guo,
            zhuang_tai_xian_dao_jie_guo,
            VinylLyricsUpdate("next", xia_yi_shou_ge_ci),
        )
        assertSame(xia_yi_shou_ge_ci, ge_ci_xian_dao_jie_guo.lyrics)
        assertSame(xia_yi_shou_ge_ci, ge_ci_hou_dao_jie_guo.lyrics)
    }
}
