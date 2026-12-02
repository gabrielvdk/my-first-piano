package nl.myfirstpiano.core

import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class WaitModeSessionTest {
    private val chordSong = Song(
        id = "t", title = "t",
        notes = listOf(
            SongNote(60, 0.0, 1.0),
            SongNote(64, 1.0, 1.0), SongNote(67, 1.0, 1.0),
        ),
    )

    @Test
    fun wrongNotesCountButDontAdvance() {
        val s = WaitModeSession(chordSong)
        assertEquals(WaitModeSession.Result.WRONG, s.onNoteOn(62))
        assertEquals(0, s.stepIndex)
        assertEquals(WaitModeSession.Result.STEP_DONE, s.onNoteOn(60))
        assertEquals(1, s.wrongCount)
    }

    @Test
    fun chordNeedsAllNotes() {
        val s = WaitModeSession(chordSong)
        s.onNoteOn(60)
        assertEquals(WaitModeSession.Result.PARTIAL, s.onNoteOn(64))
        assertEquals(WaitModeSession.Result.IGNORED, s.onNoteOn(64))
        assertEquals(setOf(67), s.remaining)
        assertEquals(WaitModeSession.Result.SONG_DONE, s.onNoteOn(67))
        assertTrue(s.isFinished)
        assertEquals(3, s.stars())
    }

    /** Checks every bundled song: parses, fits a beginner's range, and plays through cleanly. */
    @Test
    fun bundledSongsAreValid() {
        val dir = File("../app/src/main/assets/songs")
        val files = dir.listFiles { f -> f.extension == "json" }.orEmpty()
        assertTrue(files.isNotEmpty(), "no bundled songs found in ${dir.absolutePath}")
        for (file in files) {
            val song = Song.fromJson(file.readText())
            assertEquals(file.nameWithoutExtension, song.id, "file name must match song id")
            assertTrue(song.notes.all { it.pitch in 48..84 }, "${song.id}: notes outside C3..C6")
            assertTrue(song.lengthBeats % song.beatsPerMeasure == 0.0, "${song.id}: last measure is incomplete")
            val session = WaitModeSession(song)
            song.steps.forEach { step -> step.forEach { session.onNoteOn(it.pitch) } }
            assertTrue(session.isFinished, "${song.id}: could not play through")
            assertEquals(3, session.stars())
        }
    }
}
