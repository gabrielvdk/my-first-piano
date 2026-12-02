package nl.myfirstpiano.core

/** A key press or release coming from the keyboard. */
sealed interface MidiEvent {
    val timestampNanos: Long

    data class NoteOn(val note: Int, val velocity: Int, val channel: Int, override val timestampNanos: Long) : MidiEvent
    data class NoteOff(val note: Int, val channel: Int, override val timestampNanos: Long) : MidiEvent
}

/**
 * Turns the raw USB MIDI byte stream into note events.
 *
 * Handles running status (a status byte shared by several messages), note-on with
 * velocity 0 (which keyboards use as note-off), and skips everything a piano tutor
 * doesn't need: real-time bytes such as the "active sensing" pings many Casio
 * keyboards send every 300 ms, SysEx, controllers and pitch bend.
 *
 * Keeps state between calls because a message can be split over two packets.
 */
class MidiParser {
    private var runningStatus = 0
    private val data = IntArray(2)
    private var dataCount = 0
    private var inSysEx = false

    fun parse(bytes: ByteArray, offset: Int = 0, count: Int = bytes.size, timestampNanos: Long = 0L): List<MidiEvent> {
        val events = mutableListOf<MidiEvent>()
        for (i in offset until offset + count) {
            val b = bytes[i].toInt() and 0xFF
            when {
                b >= 0xF8 -> Unit // real-time: clock, active sensing, etc. Never affects running status.
                b == 0xF0 -> { inSysEx = true; runningStatus = 0; dataCount = 0 }
                b == 0xF7 -> inSysEx = false
                b >= 0xF1 -> { runningStatus = 0; dataCount = 0 } // system common: cancels running status
                b >= 0x80 -> { inSysEx = false; runningStatus = b; dataCount = 0 }
                inSysEx || runningStatus == 0 -> Unit // stray data byte
                else -> {
                    data[dataCount++] = b
                    if (dataCount == dataLength(runningStatus)) {
                        toEvent(runningStatus, data, timestampNanos)?.let(events::add)
                        dataCount = 0
                    }
                }
            }
        }
        return events
    }

    private fun dataLength(status: Int): Int = when (status and 0xF0) {
        0xC0, 0xD0 -> 1
        else -> 2
    }

    private fun toEvent(status: Int, d: IntArray, ts: Long): MidiEvent? {
        val channel = status and 0x0F
        return when (status and 0xF0) {
            0x90 -> if (d[1] == 0) MidiEvent.NoteOff(d[0], channel, ts) else MidiEvent.NoteOn(d[0], d[1], channel, ts)
            0x80 -> MidiEvent.NoteOff(d[0], channel, ts)
            else -> null
        }
    }
}

/** Builds the bytes for messages the app sends to the keyboard. */
object MidiMessages {
    fun noteOn(note: Int, velocity: Int = 90, channel: Int = 0): ByteArray =
        byteArrayOf((0x90 or channel).toByte(), note.toByte(), velocity.toByte())

    fun noteOff(note: Int, channel: Int = 0): ByteArray =
        byteArrayOf((0x80 or channel).toByte(), note.toByte(), 0)
}
