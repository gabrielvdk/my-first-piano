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
- App: `./gradlew :app:assembleDebug` with an Android SDK, or download the APK from the
  latest **Build** run under the repository's Actions tab (artifact `mijn-eerste-piano-apk`).

## Installing on the tablet

1. Download and unzip the APK artifact from GitHub Actions.
2. Copy it to the tablet and open it. Allow "install unknown apps" for your file manager when asked.
3. Connect the keyboard with a USB cable (USB-C on the tablet side), open the app, go to **Verbinding**.

## Music copyright

Only public-domain songs are bundled. Imported songs (e.g. pop music) stay on the tablet and
must never be committed: this repository is public.

## Web version (in progress)

`web/` is a dependency-free web app using Web MIDI (Chrome or Edge, on Windows and Android).
It does the same as the Android app's practice screen, including lighting the next key on Casio LK keyboards.

- Run locally: `cd web && python -m http.server 8080`, then open http://localhost:8080 in Chrome or Edge.
- Tests: `node web/music.test.mjs`
