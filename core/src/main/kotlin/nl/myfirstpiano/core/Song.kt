package nl.myfirstpiano.core

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/**
 * A song as the app stores it: a flat list of expected notes measured in beats.
 * This is the compact format that MusicXML/MIDI imports are converted into.
 */
@Serializable
data class Song(
    val id: String,
    val title: String,
    val composer: String = "",
    @SerialName("tempo_bpm") val tempoBpm: Int = 90,
    @SerialName("beats_per_measure") val beatsPerMeasure: Int = 4,
    val notes: List<SongNote>,
) {
    init {
        require(notes.isNotEmpty()) { "Song '$id' has no notes" }
    }

    /** Notes grouped by start beat, in playing order. A group with several notes is a chord. */
    val steps: List<List<SongNote>> by lazy {
        notes.groupBy { it.beat }.toSortedMap().values.toList()
    }

    val lengthBeats: Double get() = notes.maxOf { it.beat + it.duration }

    companion object {
        private val json = Json { ignoreUnknownKeys = true }
        fun fromJson(text: String): Song = json.decodeFromString(serializer(), text)
    }
}

@Serializable
data class SongNote(
    /** MIDI note number; 60 is middle C. */
    val pitch: Int,
    /** Start, in beats from the start of the song. */
    val beat: Double,
    /** Length in beats: 1.0 is a quarter note in 4/4. */
    val duration: Double,
    val hand: Hand = Hand.RIGHT,
    /** Finger number 1 (thumb) to 5 (little finger), or null when not shown. */
    val finger: Int? = null,
) {
    init {
        require(pitch in 0..127) { "pitch out of range: $pitch" }
        require(duration > 0) { "duration must be positive" }
        require(finger == null || finger in 1..5) { "finger must be 1..5" }
    }
}

@Serializable
enum class Hand {
    @SerialName("R") RIGHT,
    @SerialName("L") LEFT,
}
