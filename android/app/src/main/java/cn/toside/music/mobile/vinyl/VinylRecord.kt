package cn.toside.music.mobile.vinyl

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.SweepGradient
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import cn.toside.music.mobile.vinyl.PageText as BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import coil.compose.AsyncImagePainter

/** Cached once: fine concentric grooves, pressed edge and broad, low-contrast reflections. */
internal fun createVinylTexture(): Bitmap {
    val wei_tu = Bitmap.createBitmap(1024, 1024, Bitmap.Config.ARGB_8888)
    val hua_bu = Canvas(wei_tu)
    val hua_bi = Paint(Paint.ANTI_ALIAS_FLAG)
    hua_bi.shader = RadialGradient(512f, 512f, 510f,
        intArrayOf(0xFF111212.toInt(), 0xFF181919.toInt(), 0xFF090A0A.toInt(), 0xFF020303.toInt()),
        floatArrayOf(0f, .65f, .96f, 1f), Shader.TileMode.CLAMP)
    hua_bu.drawCircle(512f, 512f, 510f, hua_bi)
    hua_bi.shader = null
    hua_bi.style = Paint.Style.STROKE
    for (i in 0..157) {
        val ban_jing = 176f + i * 2.08f
        val hui_se = when (i % 7) { 0 -> 39; 1 -> 13; 2 -> 32; else -> 21 }
        hua_bi.color = android.graphics.Color.rgb(hui_se, hui_se + 1, hui_se + 1)
        hua_bi.strokeWidth = if (i % 5 == 0) 1.2f else .65f
        hua_bu.drawCircle(512f, 512f, ban_jing, hua_bi)
    }
    hua_bi.style = Paint.Style.FILL
    hua_bi.shader = SweepGradient(512f, 512f,
        intArrayOf(0x002C3032, 0x34454A4D, 0x00000000, 0x002C3032, 0x2A565B5E, 0x00000000, 0x002C3032),
        floatArrayOf(0f, .13f, .29f, .49f, .64f, .81f, 1f))
    hua_bu.drawCircle(512f, 512f, 507f, hua_bi)
    hua_bi.shader = null
    hua_bi.color = 0x5A677077
    hua_bi.style = Paint.Style.STROKE
    hua_bi.strokeWidth = 1.2f
    hua_bu.drawCircle(512f, 512f, 508f, hua_bi)
    return wei_tu
}

@Composable
internal fun VinylRecord(
    state: VinylPlayerState,
    diameter: Dp,
    clock: VinylRotationClock,
    artworkPainter: AsyncImagePainter,
    modifier: Modifier = Modifier,
) {
    val ben_di_texture = remember { createVinylTexture().asImageBitmap() }
    var angle by remember { mutableFloatStateOf(clock.angle.toFloat()) }
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    var foreground by remember { mutableStateOf(lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) }
    DisposableEffect(lifecycle) {
        val ben_di_observer = LifecycleEventObserver { _, _ ->
            foreground = lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)
        }
        lifecycle.addObserver(ben_di_observer)
        onDispose { lifecycle.removeObserver(ben_di_observer); clock.pause() }
    }
    // Progress/title updates cannot restart this effect: only actual playback/lifecycle do.
    LaunchedEffect(state.isPlaying, foreground, clock) {
        clock.pause()
        if (state.isPlaying && foreground) {
            try { while (true) withFrameNanos { angle = clock.frame(it) } }
            finally { clock.pause() }
        }
    }
    Box(modifier.size(diameter).shadow(10.dp, CircleShape).clip(CircleShape)
        .background(Color(0xFF080A0B)).border(1.dp, Color.White.copy(alpha = .09f), CircleShape)) {
        Box(Modifier.fillMaxSize().graphicsLayer { rotationZ = angle }, contentAlignment = Alignment.Center) {
            Image(ben_di_texture, contentDescription = "黑胶唱片沟槽", modifier = Modifier.fillMaxSize())
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Box(Modifier.fillMaxSize(.645f).clip(CircleShape).background(Color(0xFF36495B))
                    .border(.7.dp, Color.Black.copy(alpha = .7f), CircleShape), contentAlignment = Alignment.Center) {
                    if (state.artwork.isNullOrBlank() || artworkPainter.state is AsyncImagePainter.State.Error) {
                        BasicText("LX / MUSIC", style = TextStyle(color = VinylPalette.Muted,
                            fontSize = 16.sp, fontWeight = FontWeight.Medium, letterSpacing = 2.sp))
                    } else {
                        Image(painter = artworkPainter, contentDescription = "专辑封面", contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize())
                    }
                }
            }
        }
    }
}
