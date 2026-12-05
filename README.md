# Mijn Eerste Piano

An Android tablet app that teaches children (9 to 13) to read music and play piano,
connected to a Casio (or any class-compliant USB MIDI) keyboard over the tablet's USB-C port.
The app itself is in Dutch.

The plan (curriculum, gamification, architecture, roadmap) lives in the project's plan doc.

## Status: Phase 0 (hardware test)

- **Verbinding** tab: finds the keyboard, shows every key press with its Dutch note name,
  velocity and delay, and can send a test note back to the keyboard.
- **Oefenen** tab: "Ode an die Freude" in wait mode. The app waits on each note until the
  right key is played, then gives 1 to 3 stars. On-screen keys work without a keyboard.

## Project layout

| Module | What | Needs Android SDK? |
| --- | --- | --- |
| `core` | Music logic: MIDI parsing, Dutch note names, song format, wait-mode scoring | No |
| `app` | Android app (Kotlin, Jetpack Compose, `android.media.midi`) | Yes |

Songs are JSON files in `app/src/main/assets/songs/`. `core`'s tests check every bundled song.

## Build

- Tests only: `./gradlew :core:test` (works without an Android SDK).
- App: `./gradlew :app:assembleDebug` with an Android SDK (there is no CI build: GitHub Actions is not used).

## Installing on the tablet

1. Build the APK locally (see above).
2. Copy it to the tablet and open it. Allow "install unknown apps" for your file manager when asked.
3. Connect the keyboard with a USB cable (USB-C on the tablet side), open the app, go to **Verbinding**.

## Music copyright

Only public-domain songs are bundled. Imported songs (e.g. pop music) stay on the tablet and
must never be committed: this repository is public.

## Web version

`web/` is a dependency-free web app using Web MIDI (Chrome or Edge, on Windows and Android) or the microphone. It needs no build step.

- **Liedjes**: 25 public-domain songs in five levels, from five notes in the C position to Für Elise and
  Bach's Prelude in C. Every song has a practice plan (Oefenplan): listen, hand position, each hand
  step by step, both hands, then on tempo slowly and at full tempo. Steps tick off at two stars or more.
- **Stap voor stap**: the app waits on each note. If you take longer than 2 seconds (adjustable), the key
  lights up on the Casio (navigate channels 4 right / 3 left) and on screen. A light counts as half a
  mistake, so reading without lights scores best. After a run the app points at the hardest bars.
- **Op tempo**: count-in and metronome, the app plays the hand you are not practising; timing is scored.
- **Finger numbers** are worked out automatically (`fingering.js`) and shown above/below the notes,
  with a marker where the hand has to move.
- **Mijn liedjes**: import sheet music, all offline in the browser. Imported songs stay in the browser's
  localStorage on that device only, together with progress and settings. Formats (recognised by content, then name):
  - MusicXML (`.musicxml`, `.xml`, compressed `.mxl`): one part; a piano part's two staves are the two hands.
  - MuseScore 3 and 4 (`.mscz`, `.mscx`): the same, read from MuseScore's own XML. MuseScore 2 files are refused
    with a hint to re-save them in MuseScore 4.
  - MIDI (`.mid`, `.midi`): no hands or spelling in the file, so timing snaps to sixteenths, the key comes from the
    file or is guessed, drums are left out, and a note lasts until the next one in its hand. Choices, best guess
    first: two tracks as right and left hand (piano files), one piano track split at middle C, one track as the
    melody (top note only), or melody + lowest part.
  - ABC (`.abc`): voices, chords, ties, broken rhythm, triplets, inline fields; a bass-clef voice is the left hand.
    Grace notes, decorations and chord symbols are skipped. A file with several tunes offers each one.
  - MusiCAD (`.mc`, a Dutch notation program): built from the syntax on wiki.musicad.com without a real file to
    test yet. Each `stem` is a voice, `=b` makes it the left hand, `&` is a chord note.
  With more than one choice the app asks which part to practise. Bars, ties over bar lines and rests are tidied
  in `songtools.js`.
- **Noten lezen**: single notes to find on the keyboard, seven levels (treble, bass, both clefs,
  sharps and flats). Notes you miss or find slowly come back more often.
- **Waarmee speel je?** (`inputpick.js`): the first time you have to play (a song step, a lesson, reading or finger
  practice, or the tutorial on a first visit), a dialog asks how you play and shows each way as a tile with a big picture and one short Dutch line:
  keyboard with a cable, microphone, computer keys (hidden on touch devices) or the screen. Keyboard continues into the
  connection guide when none is connected. The choice is remembered; change it in the header or under Instellingen.
- **Gestopt? Doorgaan of opnieuw** (`resume.js`): stopping halfway a step-by-step run (leaving it, or closing the app),
  a lesson, or a reading or finger round, and coming back offers "Doorgaan" (where you were) or "Opnieuw beginnen".
  Pressing Stop while listening or on tempo offers the same, from the bar you were in. Kept a week (`store.getPaused`).
- **Vingers**: learn finger numbers without looking: a finger number appears, play the key under it.
- **Microfoon**: practise on an acoustic piano or a keyboard without a cable. The app listens through the
  microphone (`pitch.js`: YIN pitch detection; a new note starts when the loudness jumps, so striking the same
  key again counts too). One note at a time: in wait mode you play the notes of a chord one after another.
  The app ignores its own sounds (example notes, the other hand, the metronome) while they sound. An octave jump
  while the previous note still rings can be missed. Needs https or localhost; the header shows what the
  microphone hears ("Hoort E4").
  **Instellingen > Microfoon: piano stemmen** lights one key at a time (C4 to C5 chromatic, plus C3, G3, G5, C6)
  and measures how far each key of this piano is from standard pitch; other keys use the nearest measured one.
  Without that, the app learns the piano's overall tuning while you play. The key the app waits for is accepted
  up to 65 cents off; a key a semitone away still counts as that other key.

Online: https://adiso.nl/notebynote/ (the app itself is at https://adiso.nl/notebynote/app/). It is hosted by the [adiso-site](https://github.com/gabrielvdk/adiso-site) repo: run `node web/publish.mjs ../adiso-site` to copy `web/` into a checkout of it, then commit and push there.

Run locally: `node web/serve.mjs`, then open http://localhost:8080 in Chrome or Edge.
Without a keyboard you can play with the on-screen keys or the computer keyboard, like in music software: the bottom letter row `Z S X D C V G B H N J M` is one octave, the top row `Q 2 W 3 E R 5 T 6 Y 7 U I` the octave above. The letters are shown on the on-screen keys; arrow left/right move them an octave. A short tutorial runs on the first visit and can be replayed with "? Uitleg".

Tests: `node web/music.test.mjs`

| File | What |
| --- | --- |
| `music.js` | Note names, spelling, wait and tempo scoring |
| `notation.js`, `songs.js` | Compact song notation and the 25 built-in songs |
| `fingering.js` | Automatic fingering and hand positions |
| `importer.js` | Recognises a song file and offers the ways to use it |
| `musicxml.js`, `xml.js`, `zip.js` | MusicXML and .mxl import; zip reading |
| `mscz.js`, `midifile.js`, `abc.js`, `musicad.js` | MuseScore, MIDI, ABC and MusiCAD import |
| `songtools.js` | Shared finishing of imports: key guess, bars, ties over bar lines, rests |
| `staff.js` | Sheet music drawing (treble and bass staff) |
| `midi.js`, `audio.js` | Keyboard connection and key lights; sound on the tablet |
| `pitch.js` | Microphone input: pitch detection and note starts |
| `trainers.js` | Note-reading and finger trainers |
| `app.js`, `store.js` | Screens, practice flow, localStorage |
