package nl.myfirstpiano.app

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import nl.myfirstpiano.core.NoteNames

/** A small piano keyboard drawn on screen, for trying the app without a real keyboard. */
@Composable
fun OnScreenKeyboard(lowest: Int, highest: Int, onPress: (Int) -> Unit, modifier: Modifier = Modifier) {
    val whites = (lowest..highest).filterNot(NoteNames::isBlackKey)
    val blacks = (lowest..highest).filter(NoteNames::isBlackKey)

    fun layout(size: Size): List<Pair<Int, Rect>> {
        val ww = size.width / whites.size
        val whiteRects = whites.mapIndexed { i, p -> p to Rect(i * ww, 0f, (i + 1) * ww, size.height) }
        val blackRects = blacks.map { p ->
            val left = whites.indexOf(p - 1) // a black key sits on the right edge of the white key below it
            val cx = (left + 1) * ww
            p to Rect(cx - ww * 0.3f, 0f, cx + ww * 0.3f, size.height * 0.6f)
        }
        return blackRects + whiteRects // black first: they win the hit test
    }

    Canvas(
        modifier.pointerInput(lowest, highest) {
            val scope = this // inside onPress, `this` is the PressGestureScope, which has no size
            detectTapGestures(onPress = { pos ->
                val size = Size(scope.size.width.toFloat(), scope.size.height.toFloat())
                layout(size).firstOrNull { (_, r) -> r.contains(pos) }?.let { (p, _) -> onPress(p) }
            })
        },
    ) {
        val keys = layout(size)
        keys.asReversed().forEach { (pitch, r) ->
            if (NoteNames.isBlackKey(pitch)) {
                drawRect(Color(0xFF1B1B1F), topLeft = r.topLeft, size = r.size)
            } else {
                drawRect(Color.White, topLeft = r.topLeft, size = r.size)
                drawRect(Color(0xFF5F6368), topLeft = r.topLeft, size = r.size, style = Stroke(width = 2f))
            }
        }
        // Marks middle C so learners can find it, as on a real keyboard sticker.
        keys.firstOrNull { it.first == 60 }?.let { (_, r) ->
            drawCircle(Color(0xFF1E66D0), radius = r.width * 0.08f, center = Offset(r.center.x, r.bottom - r.width * 0.25f))
        }
    }
}
