package cn.toside.music.mobile.vinyl

import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.*
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.invisibleToUser

/** Two boolean keys: at most one lyric list and one record, including rapid reversals. */
@Composable
@OptIn(androidx.compose.animation.ExperimentalAnimationApi::class)
internal fun PlayerModeTransition(lyricsVisible: Boolean, motion: Boolean, modifier: Modifier,
    content: @Composable (lyrics: Boolean, dang_qian: Boolean) -> Unit) {
    val guo_du = updateTransition(lyricsVisible, label = "player visual mode")
    val shen_du = guo_du.animateFloat(transitionSpec = { tween(if (motion) 620 else 0, easing = CubicBezierEasing(.22f, 1f, .36f, 1f)) },
        label = "player mode depth") { if (it) 1f else 0f }
    guo_du.Crossfade(modifier = modifier, animationSpec = tween(if (motion) 500 else 0)) { lyrics ->
        val dang_qian = lyrics == lyricsVisible
        Box(Modifier.fillMaxSize().graphicsLayer {
            val ju_li = if (lyrics) 1f - shen_du.value else shen_du.value
            scaleX = 1f - ju_li * .055f
            scaleY = scaleX
            translationY = ju_li * (if (lyrics) 14.dp.toPx() else -10.dp.toPx())
        }.then(if (dang_qian) Modifier else Modifier.clearAndSetSemantics { invisibleToUser() })) {
            content(lyrics, dang_qian)
        }
    }
}
