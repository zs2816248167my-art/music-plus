package cn.toside.music.mobile.vinyl

import org.junit.Assert.*
import org.junit.Test

class LyricScrollGeometryTest {
    @Test fun wrappedAndTranslatedRowsKeepTheirMeasuredCenters() {
        val centers = lyricRowCenters(intArrayOf(40, 120, 60), 20f)
        assertArrayEquals(floatArrayOf(20f, 120f, 230f), centers, .001f)
        assertEquals(120f, lyricCameraCenter(6f, 5, centers), .001f)
        assertEquals(175f, lyricCameraCenter(6.5f, 5, centers), .001f)
    }

    @Test fun movingWindowDoesNotJumpAtTheVirtualizationBoundary() {
        val heights = IntArray(30) { if (it % 3 == 0) 120 else 40 }
        fun position(cursor: Float): Float {
            val window = lyricScrollWindow(cursor, heights.size)
            val centers = lyricRowCenters(window.map { heights[it] }.toIntArray(), 20f)
            return centers[10 - window.first] - lyricCameraCenter(cursor, window.first, centers)
        }
        assertEquals(position(9.99999f), position(10f), .01f)
        assertEquals(position(10f), position(10.00001f), .01f)
    }

    @Test fun windowsStayBoundedForSeeksAndTrackEdges() {
        assertEquals(6..14, lyricScrollWindow(10.4f, 5000))
        assertEquals(0..4, lyricScrollWindow(-1f, 30))
        assertEquals(25..29, lyricScrollWindow(29f, 30))
        assertTrue(lyricScrollWindow(0f, 0).isEmpty())
        assertEquals(0..0, lyricScrollWindow(Float.NaN, 1))
        assertEquals(0f, lyricCameraCenter(3f, 0, floatArrayOf()), 0f)
    }

    @Test fun tallViewportsCanRenderMoreContextWithoutUnboundedWork() {
        assertEquals(2..18, lyricScrollWindow(10f, 100, 8))
        assertEquals(34..66, lyricScrollWindow(50f, 5000, 1000))
    }

    @Test fun draggingUsesMeasuredWrappedAndTranslatedRowSpacing() {
        val centers = lyricRowCenters(intArrayOf(40, 120, 60), 20f)
        // A translated middle row has different spacing before and after it.
        assertEquals(6.5f, lyricDragCursor(6f, -55f, 30, 5, centers, 80f), .001f)
        assertEquals(5.5f, lyricDragCursor(6f, 50f, 30, 5, centers, 80f), .001f)
        assertEquals(6f, lyricDragCursor(6.5f, 55f, 30, 5, centers, 80f), .001f)
        assertEquals(5f, lyricDragCursor(6f, 100f, 30, 5, centers, 80f), .001f)
    }

    @Test fun draggingRemainsContinuousWhenTheMeasuredWindowChanges() {
        val heights = IntArray(40) { if (it % 3 == 0) 120 else 40 }
        fun drag(first: Int): Float {
            val centers = lyricRowCenters((first..first + 8).map { heights[it] }.toIntArray(), 20f)
            return lyricDragCursor(10.25f, -37f, heights.size, first, centers, 80f)
        }
        assertEquals(drag(5), drag(6), .001f)
        assertEquals(drag(6), drag(7), .001f)
    }

    @Test fun fastDragsCanAdvanceBeyondBothSidesOfTheLastMeasuredWindow() {
        val centers = lyricRowCenters(intArrayOf(40, 120, 60), 20f)
        val later = lyricDragCursor(11f, -330f, 30, 10, centers, 80f)
        assertEquals(14f, later, .001f)
        // More input can arrive before Compose has measured the new window.
        assertEquals(15f, lyricDragCursor(later, -110f, 30, 10, centers, 80f), .001f)
        val earlier = lyricDragCursor(11f, 300f, 30, 10, centers, 80f)
        assertEquals(8f, earlier, .001f)
        assertEquals(7f, lyricDragCursor(earlier, 100f, 30, 10, centers, 80f), .001f)
    }

    @Test fun dragsStopAtFirstAndLastLyricsWithoutAccumulatingOverscroll() {
        val centers = lyricRowCenters(intArrayOf(40, 120, 60), 20f)
        assertEquals(0f, lyricDragCursor(0f, 10_000f, 3, 0, centers, 80f), 0f)
        assertEquals(2f, lyricDragCursor(2f, -10_000f, 3, 0, centers, 80f), 0f)
        assertEquals(.5f, lyricDragCursor(0f, -50f, 3, 0, centers, 80f), .001f)
        assertEquals(1.5f, lyricDragCursor(2f, 55f, 3, 0, centers, 80f), .001f)
    }

    @Test fun missingMeasurementsUseSpacingAndInvalidInputDoesNotMoveTheViewport() {
        assertEquals(5.5f, lyricDragCursor(5f, -40f, 20, 0, floatArrayOf(), 80f), .001f)
        assertEquals(6f, lyricDragCursor(5.5f, -40f, 20, 5, floatArrayOf(60f), 80f), .001f)
        for (spacing in listOf(0f, -1f, Float.NaN, Float.POSITIVE_INFINITY)) {
            assertEquals(6f, lyricDragCursor(5f, -80f, 20, 0, floatArrayOf(), spacing), .001f)
        }
        for (delta in listOf(Float.NaN, Float.POSITIVE_INFINITY, Float.NEGATIVE_INFINITY)) {
            assertEquals(5f, lyricDragCursor(5f, delta, 20, 0, floatArrayOf(), 80f), 0f)
        }
        assertEquals(1f, lyricDragCursor(Float.NaN, -80f, 20, 0, floatArrayOf(), 80f), .001f)
        assertEquals(0f, lyricDragCursor(Float.POSITIVE_INFINITY, 0f, 20, 0, floatArrayOf(), 80f), 0f)
    }

    @Test fun emptyAndSingleLineLyricsAlwaysStayAtZero() {
        for (count in listOf(-1, 0, 1)) {
            for (delta in listOf(-1_000f, 0f, 1_000f)) {
                assertEquals(0f, lyricDragCursor(0f, delta, count, 0, floatArrayOf(), 80f), 0f)
                assertEquals(0f, lyricDragCursor(0f, delta, count, 0, floatArrayOf(60f), 80f), 0f)
            }
        }
    }

    @Test fun horizontalTextDragsKeepTheCursorEvenAcrossStaleMeasurements() {
        val centers = lyricRowCenters(intArrayOf(40, 120, 60), 20f)
        for (cursor in listOf(2.5f, 5f, 6.4f, 7f, 10.5f)) {
            assertEquals(cursor, lyricDragCursor(cursor, 0f, 30, 5, centers, 80f), .001f)
            assertEquals(cursor, lyricDragCursor(cursor, 0f, 30, 0, floatArrayOf(), 80f), .001f)
        }
    }
}
