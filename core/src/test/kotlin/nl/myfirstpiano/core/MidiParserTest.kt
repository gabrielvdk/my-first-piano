package nl.myfirstpiano.core

import kotlin.test.Test
import kotlin.test.assertEquals

class MidiParserTest {
    private fun bytes(vararg v: Int) = ByteArray(v.size) { v[it].toByte() }

    @Test
    fun noteOnAndOff() {
        val events = MidiParser().parse(bytes(0x90, 60, 100, 0x80, 60, 0))
        assertEquals(listOf(MidiEvent.NoteOn(60, 100, 0, 0), MidiEvent.NoteOff(60, 0, 0)), events)
    }

    @Test
    fun velocityZeroIsNoteOff() {
        val events = MidiParser().parse(bytes(0x90, 64, 0))
        assertEquals(listOf<MidiEvent>(MidiEvent.NoteOff(64, 0, 0)), events)
    }

    @Test
    fun runningStatusAndActiveSensingInBetween() {
        // Casio keyboards send 0xFE (active sensing) every 300 ms, even mid-message.
        val events = MidiParser().parse(bytes(0x90, 60, 90, 0xFE, 62, 0xFE, 80, 64, 70))
        assertEquals(listOf(60, 62, 64), events.filterIsInstance<MidiEvent.NoteOn>().map { it.note })
    }

    @Test
    fun messageSplitAcrossPackets() {
        val parser = MidiParser()
        assertEquals(emptyList(), parser.parse(bytes(0x91, 67)))
        assertEquals(listOf<MidiEvent>(MidiEvent.NoteOn(67, 50, 1, 0)), parser.parse(bytes(50)))
    }

    @Test
    fun skipsSysExControllersAndProgramChange() {
        val events = MidiParser().parse(bytes(0xF0, 0x44, 0x10, 0xF7, 0xB0, 64, 127, 0xC0, 5, 0x90, 72, 60))
        assertEquals(listOf<MidiEvent>(MidiEvent.NoteOn(72, 60, 0, 0)), events)
    }
}
