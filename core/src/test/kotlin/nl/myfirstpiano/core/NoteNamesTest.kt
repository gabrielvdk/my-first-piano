package nl.myfirstpiano.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class NoteNamesTest {
    @Test
    fun dutchNames() {
        assertEquals("C4", NoteNames.dutchWithOctave(60))
        assertEquals("Fis4", NoteNames.dutchWithOctave(66))
        assertEquals("Bes3", NoteNames.dutchWithOctave(58, preferFlats = true))
        assertEquals("Es", NoteNames.dutch(63, preferFlats = true))
    }

    @Test
    fun diatonicSteps() {
        assertEquals(0, NoteNames.diatonicStep(60)) // C4
        assertEquals(2, NoteNames.diatonicStep(64)) // E4: bottom line of the treble staff
        assertEquals(7, NoteNames.diatonicStep(72)) // C5
        assertEquals(-1, NoteNames.diatonicStep(59)) // B3
        assertEquals(3, NoteNames.diatonicStep(66)) // Fis4 sits on the F space
        assertTrue(NoteNames.isBlackKey(66))
    }
}
