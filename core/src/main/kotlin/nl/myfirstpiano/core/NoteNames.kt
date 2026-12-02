package nl.myfirstpiano.core

/**
 * Note names the way Dutch music teaching spells them:
 * sharps end in -is (Cis, Fis), flats in -es (Bes, Es, As).
 * Octave numbers follow scientific pitch notation, so middle C (MIDI 60) is C4.
 */
object NoteNames {
    private val sharpNames = listOf("C", "Cis", "D", "Dis", "E", "F", "Fis", "G", "Gis", "A", "Ais", "B")
    private val flatNames = listOf("C", "Des", "D", "Es", "E", "F", "Ges", "G", "As", "A", "Bes", "B")

    fun dutch(midi: Int, preferFlats: Boolean = false): String {
        require(midi in 0..127) { "MIDI note out of range: $midi" }
        val pc = midi % 12
        return if (preferFlats) flatNames[pc] else sharpNames[pc]
    }

    fun dutchWithOctave(midi: Int, preferFlats: Boolean = false): String =
        dutch(midi, preferFlats) + octave(midi)

    fun octave(midi: Int): Int = midi / 12 - 1

    fun isBlackKey(midi: Int): Boolean = (midi % 12) in setOf(1, 3, 6, 8, 10)

    /**
     * Diatonic step relative to C4 (0 = C4, 1 = D4, 7 = C5, -1 = B3).
     * A black key gets the step of the white key below it (sharp spelling).
     */
    fun diatonicStep(midi: Int): Int {
        val stepInOctave = intArrayOf(0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6)[midi % 12]
        return (octave(midi) - 4) * 7 + stepInOctave
    }
}
