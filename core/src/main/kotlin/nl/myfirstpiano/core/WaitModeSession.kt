package nl.myfirstpiano.core

/**
 * "Wait mode": the cursor waits on each note (or chord) until the learner plays it.
 * Only pitch counts here; timing is scored in play-along mode later.
 *
 * Wrong notes are counted but never block progress, and an extra press of a note
 * that's already been played in the current chord is ignored.
 */
class WaitModeSession(val song: Song) {
    var stepIndex: Int = 0
        private set
    var correctCount: Int = 0
        private set
    var wrongCount: Int = 0
        private set

    private val pressedInStep = mutableSetOf<Int>()

    val isFinished: Boolean get() = stepIndex >= song.steps.size

    val currentStep: List<SongNote> get() = song.steps.getOrElse(stepIndex) { emptyList() }

    /** Pitches of the current step that still need to be played. */
    val remaining: Set<Int> get() = currentStep.map { it.pitch }.toSet() - pressedInStep

    fun onNoteOn(pitch: Int): Result {
        if (isFinished) return Result.IGNORED
        val expected = currentStep.map { it.pitch }.toSet()
        if (pitch !in expected) {
            wrongCount++
            return Result.WRONG
        }
        if (!pressedInStep.add(pitch)) return Result.IGNORED
        correctCount++
        if (pressedInStep.containsAll(expected)) {
            pressedInStep.clear()
            stepIndex++
            return if (isFinished) Result.SONG_DONE else Result.STEP_DONE
        }
        return Result.PARTIAL
    }

    fun restart() {
        stepIndex = 0
        correctCount = 0
        wrongCount = 0
        pressedInStep.clear()
    }

    /** Share of presses that were right, 0.0 to 1.0. */
    val accuracy: Double
        get() = if (correctCount + wrongCount == 0) 1.0 else correctCount.toDouble() / (correctCount + wrongCount)

    /** Stars for a finished wait-mode run: 1 for finishing, 2 at 80% accuracy, 3 at 95%. */
    fun stars(): Int = when {
        !isFinished -> 0
        accuracy >= 0.95 -> 3
        accuracy >= 0.80 -> 2
        else -> 1
    }

    enum class Result { STEP_DONE, PARTIAL, WRONG, SONG_DONE, IGNORED }
}
