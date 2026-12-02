package nl.myfirstpiano.app

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import nl.myfirstpiano.core.MidiEvent
import nl.myfirstpiano.core.NoteNames
import nl.myfirstpiano.core.Hand
import nl.myfirstpiano.core.Song
import nl.myfirstpiano.core.SongNote
import nl.myfirstpiano.core.WaitModeSession

private val Ink = Color(0xFF1B1B1F)
private val Current = Color(0xFF1E66D0)
private val Played = Color(0xFF9AA0A6)
private val Wrong = Color(0xFFC62828)

/** Snapshot of the session for the UI, so Compose recomposes on every key press. */
private data class PracticeUi(
    val stepIndex: Int = 0,
    val correct: Int = 0,
    val wrong: Int = 0,
    val finished: Boolean = false,
    val stars: Int = 0,
    val lastWrongPitch: Int? = null,
    val lastWasGood: Boolean = false,
    /** Step on which the learner played a wrong note, for "light after a mistake". */
    val mistakeOnStep: Int? = null,
)

/** When the keyboard's lighted keys show the next note. Default: only after a mistake, so the learner reads first. */
enum class KeyLightHint(val label: Int) {
    AFTER_MISTAKE(R.string.lights_after_mistake),
    ALWAYS(R.string.lights_always),
    OFF(R.string.lights_off),
}

@Composable
fun PracticeScreen(song: Song, midi: MidiConnection) {
    val session = remember(song) { WaitModeSession(song) }
    var ui by remember(song) { mutableStateOf(PracticeUi()) }
    var showNames by remember { mutableStateOf(false) }
    var lightHint by remember { mutableStateOf(KeyLightHint.AFTER_MISTAKE) }

    fun press(pitch: Int) {
        val result = session.onNoteOn(pitch)
        if (result == WaitModeSession.Result.IGNORED) return
        ui = PracticeUi(
            stepIndex = session.stepIndex,
            correct = session.correctCount,
            wrong = session.wrongCount,
            finished = session.isFinished,
            stars = session.stars(),
            lastWrongPitch = if (result == WaitModeSession.Result.WRONG) pitch else null,
            lastWasGood = result == WaitModeSession.Result.STEP_DONE,
            mistakeOnStep = when (result) {
                WaitModeSession.Result.WRONG -> session.stepIndex
                WaitModeSession.Result.PARTIAL -> ui.mistakeOnStep
                else -> null
            },
        )
    }

    fun restart() {
        session.restart()
        ui = PracticeUi()
    }

    LaunchedEffect(midi, session) {
        midi.events.collect {
            // Ignore anything on the navigate channels, in case the keyboard echoes the light notes back.
            if (it is MidiEvent.NoteOn && it.channel != MidiConnection.RIGHT_HAND_NAVIGATE_CHANNEL &&
                it.channel != MidiConnection.LEFT_HAND_NAVIGATE_CHANNEL
            ) press(it.note)
        }
    }

    // Light the keys of the current note on the keyboard (Casio LK "navigate" channels).
    LaunchedEffect(ui, lightHint) {
        val show = !ui.finished && when (lightHint) {
            KeyLightHint.ALWAYS -> true
            KeyLightHint.AFTER_MISTAKE -> ui.mistakeOnStep == ui.stepIndex
            KeyLightHint.OFF -> false
        }
        val remaining = session.remaining
        midi.setKeyLights(
            if (!show) emptyMap()
            else session.currentStep.filter { it.pitch in remaining }.associate { note ->
                note.pitch to if (note.hand == Hand.LEFT) MidiConnection.LEFT_HAND_NAVIGATE_CHANNEL
                else MidiConnection.RIGHT_HAND_NAVIGATE_CHANNEL
            },
        )
    }
    DisposableEffect(midi) { onDispose { midi.clearKeyLights() } }

    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(song.title, style = MaterialTheme.typography.headlineMedium)
                Text(song.composer, style = MaterialTheme.typography.bodyMedium, color = Played)
            }
            Text(stringResource(R.string.show_note_names))
            Switch(checked = showNames, onCheckedChange = { showNames = it }, modifier = Modifier.padding(start = 8.dp))
            TextButton(onClick = {
                lightHint = KeyLightHint.entries[(lightHint.ordinal + 1) % KeyLightHint.entries.size]
            }) { Text(stringResource(lightHint.label)) }
            TextButton(onClick = ::restart) { Text(stringResource(R.string.restart)) }
        }

        Staff(
            song = song,
            stepIndex = ui.stepIndex,
            wrongPitch = ui.lastWrongPitch,
            showNames = showNames,
            modifier = Modifier.fillMaxWidth().height(260.dp),
        )

        val message = when {
            ui.lastWrongPitch != null -> stringResource(R.string.practice_wrong, NoteNames.dutch(ui.lastWrongPitch!!))
            ui.lastWasGood -> stringResource(R.string.practice_good)
            else -> stringResource(R.string.practice_hint)
        }
        Text(message, style = MaterialTheme.typography.titleMedium, color = if (ui.lastWrongPitch != null) Wrong else Ink)
        Text(
            stringResource(R.string.practice_progress, minOf(ui.stepIndex + 1, song.steps.size), song.steps.size),
            color = Played,
        )

        if (ui.finished) {
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(stringResource(R.string.done_title), style = MaterialTheme.typography.headlineSmall)
                    Text("★".repeat(ui.stars) + "☆".repeat(3 - ui.stars), style = MaterialTheme.typography.displaySmall, color = Current)
                    Text(stringResource(R.string.done_score, ui.correct, ui.wrong))
                    Button(onClick = ::restart) { Text(stringResource(R.string.again)) }
                }
            }
        }

        // On-screen keys: for testing without a keyboard. Sends the note to the keyboard too, if connected.
        OnScreenKeyboard(
            lowest = 60,
            highest = 72,
            onPress = { pitch -> midi.playNote(pitch); press(pitch) },
            modifier = Modifier.fillMaxWidth().weight(1f, fill = false).height(160.dp),
        )
    }
}

/**
 * A minimal treble staff for beginner music: note heads, stems, dots, single flags,
 * bar lines, finger numbers and one ledger line for middle C. Scrolls to keep the
 * current note in the left third.
 */
@Composable
private fun Staff(song: Song, stepIndex: Int, wrongPitch: Int?, showNames: Boolean, modifier: Modifier) {
    val currentBeat = song.steps.getOrNull(stepIndex)?.first()?.beat ?: song.lengthBeats
    val playedBeats = song.steps.take(stepIndex).map { it.first().beat }.toSet()
    val scrollBeat by animateFloatAsState(targetValue = currentBeat.toFloat(), label = "scroll")

    Canvas(modifier) {
        val gap = size.height / 12f // distance between staff lines
        val half = gap / 2f
        val bottomLineY = size.height * 0.62f
        fun yOf(step: Int) = bottomLineY - (step - 2) * half // step 2 = E4 = bottom line
        val clefWidth = gap * 4f
        val beatWidth = gap * 4.5f
        val origin = clefWidth + gap * 2f
        val scroll = maxOf(0f, scrollBeat * beatWidth - (size.width - origin) / 3f)
        fun xOf(beat: Double) = origin + beat.toFloat() * beatWidth - scroll

        for (line in 0 until 5) {
            val y = yOf(2 + line * 2)
            drawLine(Ink, Offset(0f, y), Offset(size.width, y), strokeWidth = 2f)
        }

        // Bar lines
        var bar = song.beatsPerMeasure.toDouble()
        while (bar <= song.lengthBeats) {
            val x = xOf(bar) - beatWidth * 0.35f
            if (x > clefWidth && x < size.width) drawLine(Ink, Offset(x, yOf(10)), Offset(x, yOf(2)), strokeWidth = 2f)
            bar += song.beatsPerMeasure
        }

        song.notes.forEach { note ->
            val x = xOf(note.beat)
            if (x < clefWidth || x > size.width + gap) return@forEach
            val color = when {
                note.beat == currentBeat -> Current
                note.beat in playedBeats -> Played
                else -> Ink
            }
            drawNote(note, x, yOf(NoteNames.diatonicStep(note.pitch)), gap, color, ::yOf)
            note.finger?.let { drawLabel(it.toString(), x, yOf(12) - gap * 0.6f, gap * 1.1f, color) }
            if (showNames) drawLabel(NoteNames.dutch(note.pitch), x, yOf(-4) + gap, gap * 1.1f, color)
        }

        // A red ghost note where the wrong key would sit, so the learner sees the difference.
        if (wrongPitch != null && stepIndex < song.steps.size) {
            val x = xOf(currentBeat) + gap * 1.8f
            val step = NoteNames.diatonicStep(wrongPitch)
            drawOval(Wrong.copy(alpha = 0.6f), topLeft = Offset(x - gap * 0.65f, yOf(step) - half), size = Size(gap * 1.3f, gap))
            drawLedgerLines(step, x, gap, Wrong.copy(alpha = 0.6f), ::yOf)
        }

        // Clef drawn last over a white panel, so notes scroll "under" it.
        drawRect(Color.White, size = Size(clefWidth + gap, size.height))
        for (line in 0 until 5) {
            val y = yOf(2 + line * 2)
            drawLine(Ink, Offset(0f, y), Offset(clefWidth + gap, y), strokeWidth = 2f)
        }
        drawLabel("𝄞", clefWidth / 2f + gap * 0.3f, yOf(2) + gap * 0.9f, gap * 6.5f, Ink)
    }
}

private fun DrawScope.drawNote(note: SongNote, x: Float, y: Float, gap: Float, color: Color, yOf: (Int) -> Float) {
    val step = NoteNames.diatonicStep(note.pitch)
    val hollow = note.duration >= 2.0
    val w = gap * 1.3f
    val h = gap
    rotate(-20f, pivot = Offset(x, y)) {
        if (hollow) {
            drawOval(color, topLeft = Offset(x - w / 2, y - h / 2), size = Size(w, h), style = Stroke(width = gap * 0.22f))
        } else {
            drawOval(color, topLeft = Offset(x - w / 2, y - h / 2), size = Size(w, h))
        }
    }
    drawLedgerLines(step, x, gap, color, yOf)

    val whole = note.duration >= 4.0
    if (!whole) {
        val stemUp = step < 6
        val stemX = if (stemUp) x + w / 2 - 1.5f else x - w / 2 + 1.5f
        val stemEnd = if (stemUp) y - gap * 3.5f else y + gap * 3.5f
        drawLine(color, Offset(stemX, y), Offset(stemX, stemEnd), strokeWidth = gap * 0.14f)
        if (note.duration == 0.5 || note.duration == 0.75) { // eighth note (plain or dotted): one flag
            val dir = if (stemUp) 1f else -1f
            drawLine(color, Offset(stemX, stemEnd), Offset(stemX + gap * 0.9f, stemEnd + dir * gap * 1.4f), strokeWidth = gap * 0.22f)
        }
    }
    val dotted = note.duration == 1.5 || note.duration == 3.0 || note.duration == 0.75
    if (dotted) drawCircle(color, radius = gap * 0.16f, center = Offset(x + w * 0.85f, y - if (step % 2 == 0) gap * 0.5f else 0f))
}

private fun DrawScope.drawLedgerLines(step: Int, x: Float, gap: Float, color: Color, yOf: (Int) -> Float) {
    val ledgers = when {
        step <= 0 -> (step..0).filter { it % 2 == 0 }
        step >= 12 -> (12..step).filter { it % 2 == 0 }
        else -> emptyList()
    }
    ledgers.forEach { s ->
        val y = yOf(s)
        drawLine(color, Offset(x - gap * 1.1f, y), Offset(x + gap * 1.1f, y), strokeWidth = 2f)
    }
}

private fun DrawScope.drawLabel(text: String, x: Float, baselineY: Float, textSize: Float, color: Color) {
    val paint = android.graphics.Paint().apply {
        isAntiAlias = true
        this.textSize = textSize
        this.color = android.graphics.Color.argb(
            (color.alpha * 255).toInt(), (color.red * 255).toInt(), (color.green * 255).toInt(), (color.blue * 255).toInt(),
        )
        textAlign = android.graphics.Paint.Align.CENTER
    }
    drawContext.canvas.nativeCanvas.drawText(text, x, baselineY, paint)
}
