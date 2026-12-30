package cn.toside.music.mobile.vinyl

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LyricGesturePolicyTest {
    @Test fun verticalSwipeStartsBrowsingEvenOutsideLyricText() {
        assertTrue(shouldStartLyricBrowse(canBrowse = true, touchedLyrics = false, dx = 6f, dy = 28f))
        assertTrue(shouldStartLyricBrowse(canBrowse = true, touchedLyrics = false, dx = -10f, dy = -12f))
        assertFalse(shouldStartLyricBrowse(canBrowse = true, touchedLyrics = false, dx = 28f, dy = 6f))
    }

    @Test fun touchingLyricTextAllowsBrowsingRegardlessOfAxis() {
        assertTrue(shouldStartLyricBrowse(canBrowse = true, touchedLyrics = true, dx = 24f, dy = 4f))
        assertFalse(shouldStartLyricBrowse(canBrowse = false, touchedLyrics = true, dx = 0f, dy = 30f))
    }

    @Test fun dragIsNotConsumedWhenBrowsingAndMotionAreBothUnavailable() {
        assertFalse(shouldConsumeLyricDrag(browsing = false, motionEnabled = false))
        assertTrue(shouldConsumeLyricDrag(browsing = true, motionEnabled = false))
        assertTrue(shouldConsumeLyricDrag(browsing = false, motionEnabled = true))
    }
}
