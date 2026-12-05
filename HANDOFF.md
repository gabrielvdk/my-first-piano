# Handoff: My First Piano

Status as of 5 December 2026, 12:20. All work is on branch `claude/project-thread-89y2ll` (the repo has no `main` yet).
The app is now called **Note by Note**. It runs online at https://adiso.nl/notebynote/app/. **README.md describes all features and files; read it first.**

## Goal

A Dutch piano tutor for the family's children (9 to 13), Simply Piano style with no teacher. It teaches
reading notes (staff, rhythm) step by step and gets them playing simplified recognizable songs early.
Hardware: **Casio LK-S450** (61 lighted keys) over USB MIDI, a **Samsung Galaxy Tab S11** (Android 16)
and a Windows PC. Full plan (curriculum, gamification, roadmap):
https://claude.ai/artifact/RRhcJ1C3P4S3P8FRjmfZDW

## Decisions so far

- Everything in Dutch (UI, lessons). Dutch note names: Cis, Fis, Bes.
- Family use only. No accounts, no store release, no backend, works offline.
- Reading first: show the staff, not falling notes. In pieces, reward accuracy and timing, never speed.
- MIDI only, no microphone.
- Pop songs: the family gets them legally (e.g. MuseScore MusicXML/MIDI), and the app imports and simplifies them.
  **Never commit pop songs: this repo is public.** `.gitignore` blocks `*.mid`, `*.musicxml`, `*.mxl` and `imports/`.
- **Platform (5 Dec): web app in `web/`** (Web MIDI, plus microphone input), for one codebase on the tablet and
  on Windows with no APK. Hosted via the `adiso-site` repo (`node web/publish.mjs ../adiso-site`), styled in
  the Adiso house style. The Kotlin Android app (`core/`, `app/`) is no longer developed. It stays as a reference.

## What exists

| Path | What | Tested |
| --- | --- | --- |
| `web/` | **The main app.** 25 songs with practice plans, wait mode and tempo mode, key lights, automatic fingering, MusicXML import, note-reading and finger trainers, microphone input, a tutorial. Details in README.md | `node web/music.test.mjs` passes. Used on Windows; the tablet with the keyboard is still untested |
| `core/` | Kotlin music logic: MIDI parser, Dutch note names, song JSON format, wait-mode scoring | 10 JUnit tests pass (`./gradlew :core:test`) |
| `app/` | Android app (Kotlin, Compose, android.media.midi): "Verbinding" test screen and "Oefenen" practice screen with key lights | Builds on the Windows PC. Installed on the tablet once via adb. Not tested with the keyboard on the tablet, because the cable hadn't arrived. |
| `app/src/main/assets/songs/`, `web/songs/` | Song JSON (public domain only) | Checked by the tests |

## Verified hardware behaviour (LK-S450, tested from the PC on 2 Dec)

- The keyboard sends key presses on **MIDI channel 1** with velocity. It sends note-off as `0x80`.
- Notes sent to it play through its speakers. Channel 10 is drums (GM).
- **Key lights** work from live MIDI only when the keyboard setting **MIDI In Navigate** is not `Off`
  (`Off` is the default; the keyboard remembers the setting after power-off):
  - `Listen`: channel 4 (right hand) and channel 3 (left hand) both sound and light.
  - `Right hand off`: channel 4 **lights the key silently**, and channel 3 sounds without lighting. **This is the lesson mode.**
  - `Left hand off` / `Both hand off`: not tested; probably the mirror image.
  - Navi Ch Right = 4, Left = 3 (0-based 3 and 2 in code).
- The app lights the next key only after a mistake by default, so the child reads the staff first.

## Open issues

1. **Early on 5 Dec, the first web prototype didn't connect to the keyboard in Edge on Windows.** The person reported
   only "it's not going well", with no details. A lot of web work happened after that, so check whether it still
   happens. Suspects, most likely first:
   - Another program held the Casio MIDI port. On Windows only one program can open a MIDI port at a time.
     Earlier tests used a PowerShell/winmm script that may still have had it open.
   - The MIDI permission prompt was dismissed, or the page was opened in a browser without Web MIDI.
   - Next step: open the page, then check the status text at the top, the "Verbinding en test" log and the DevTools console.
2. **Tablet + keyboard together is untested.** The tablet has one USB-C port. A USB-C hub didn't pass the
   keyboard through. A direct USB-C cable to the keyboard's USB TO HOST port was ordered. Then test in
   Chrome on the tablet: does Web MIDI see "CASIO USB-MIDI"?
3. **GitHub Actions can't run**: the account is locked over a billing issue. `.github/workflows/android.yml` is ready.
5. Still open with the person: how many children or profiles, and Dutch songs vs international pop.

## How to run

**Web app** (Chrome or Edge only; Safari and Samsung Internet don't support Web MIDI):
```
node web/serve.mjs
```
Open http://localhost:8080. Web MIDI and the microphone need `localhost` or https.
Publish: `node web/publish.mjs ../adiso-site`, then commit and push in adiso-site.
Tests: `node web/music.test.mjs`.

**Android app** (Windows PC, Android SDK at `%USERPROFILE%\Android\Sdk`):
```
echo sdk.dir=C:/Users/<you>/Android/Sdk > local.properties
gradlew.bat :core:test :app:assembleDebug
adb install -r app\build\outputs\apk\debug\app-debug.apk
```
Without an Android SDK, `settings.gradle.kts` builds only `:core`.

## Next steps (suggested)

1. Test Chrome on the tablet with the keyboard (cable), via https://adiso.nl/notebynote/app/.
2. Add a service worker so the app works offline and installs on the tablet.
3. Add a simplifier for imported pop MusicXML: melody only, the learner's range, easier rhythms.
4. Gamification from the plan: a weekly goal, a songbook, a journey map.
