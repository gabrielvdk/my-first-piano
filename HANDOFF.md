# Handoff: My First Piano

Status as of 5 December 2026, 13:30. All work is on branch `claude/project-thread-89y2ll` (the repo has no `main` yet).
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
- Ways to play: **Keyboard** (USB MIDI, with key lights), **Microfoon** (acoustic piano, one note at a time),
  **Toetsenbord** (computer keys; hidden on touch devices) and **Scherm** (tap the on-screen piano).
- Pop songs: the family gets them legally (e.g. MuseScore or Musicnotes MusicXML), and imports them in the app,
  where they stay in the browser. **Never commit pop songs: this repo is public.** `.gitignore` blocks `*.mid`,
  `*.musicxml`, `*.mxl`, `*.mscz`, `*.abc`, `*.mc` and `imports/`. The one exception is `web/piratenlied.musicxml`, the person's own
  waltz, which they approved as the built-in example "Piratenlied (voorbeeld)". A request to transcribe
  Lewis Capaldi's "Someone You Loved" from a PDF was declined (copyrighted).
- **Platform: web app in `web/`**, one codebase for the tablet and Windows, no APK. The Kotlin Android app
  (`core/`, `app/`) is no longer developed and stays as a reference.
- Phones and tablets: built for **landscape**. Upright, the app shows a dismissable "Draai je scherm" hint.
- No paid GitHub features. GitHub Actions is not used (see below).

## What exists (web app)

| Area | What |
| --- | --- |
| Songs | 25 public-domain songs plus imported songs ("Mijn liedjes", with the deletable Piratenlied example). Import reads MusicXML/.mxl, MuseScore .mscz/.mscx, MIDI, ABC and MusiCAD .mc (5 Dec; see README). The .mc reader follows MusiCAD's wiki and is untested on a real file: a sample was asked from the person. |
| Practice plan | Per song: Luister → stap voor stap (per hand, then together) → op tempo langzaam → echt tempo → **Helemaal zelf** (no metronome, no lights). The step "Hand op zijn plek" was removed on 5 Dec. |
| Focus view | A song opens on its plan with one Begin/Verder button. A step opens a full-screen view: a slim bar (← Oefenplan, step name, hands, tempo, metronome, **Hand** toggle, Opties), the music (grows with the screen) and the keys. When done: "Nog een keer" / "Volgende" bottom right and the keys hide. Esc goes back. URL: `#/liedje/<id>/oefen/<step>`. |
| Hand | In stap voor stap, the **Hand** toggle (on by default) draws a hand on the keys that follows the song (moves at hand shifts) and lights the finger that plays. It also turns on finger numbers above the notes. |
| Noten lezen | **12 lessons** for people who have never read music: keys → staff → landmarks (middle C, the treble G, the bass F…) → reading by step and skip → bass clef → two staves. Each lesson ends with a melody using only taught notes. Stars, a day streak, a "Jouw noten" collection, a review round and unlocked songs. Free reading practice below. |
| Keyboard connection | Choosing Keyboard without one connected opens a step-by-step guide (browser, cable, permission, found, test key). It only closes once a key press arrives, or the person picks another way to play. |
| Waarmee speel je? | The first time you have to play (a song step, a lesson, free reading practice, the finger trainer, or the tutorial on a first visit) a dialog asks how you play and explains each way for children: keyboard with a cable (best, lights), microphone (a real piano), computer keys (not on touch devices), tapping the screen. Picking Keyboard without one connected continues into the keyboard guide. Remembered (`settings.inputChosen`; any earlier non-auto choice counts); changeable in the header and under Instellingen ("Kies opnieuw"). Code: `inputpick.js`, `askInput()` in `app.js`. |
| Stop and carry on | Stop halfway (Stop button in listen/tempo; leaving step by step, a lesson or a trainer round) and you choose **Doorgaan** or **Opnieuw beginnen** (`resume.js`, `store.getPaused/setPaused`). |
| Other | Finger trainer, settings, a replayable tutorial (? in the header), microphone tuning (from a separate session). |

Code: `app.js` (routing, songs, practice), `lessons.js` + `lessondata.js` (the course), `connect.js` (keyboard guide),
`hand.js` + `fingering.js` (`positionAt` = where a hand lies at a beat), `staff.js`, `midi.js`, `pitch.js` (microphone),
`tour.js`, `store.js` (localStorage, prefix `mijn-eerste-piano.`). Tests: `node web/music.test.mjs` (includes lesson checks).

## Verified hardware behaviour (LK-S450)

- The keyboard sends key presses on **MIDI channel 1** with velocity. It sends note-off as `0x80`.
- Notes sent to it play through its speakers. Channel 10 is drums (GM).
- **Key lights** work from live MIDI only when the keyboard setting **MIDI In Navigate** is not `Off`
  (`Off` is the default; the keyboard remembers the setting after power-off):
  - `Listen`: channel 4 (right hand) and channel 3 (left hand) both sound and light.
  - `Right hand off`: channel 4 **lights the key silently**, and channel 3 sounds without lighting. **This is the lesson mode.**
  - Navi Ch Right = 4, Left = 3 (0-based 3 and 2 in code).
- **The keyboard shows about 10 lights at once**; each new one pushes out the oldest (seen on 5 Dec: of 12
  requested keys the first two stayed dark). The app now sends at most `MAX_LIGHTS = 8`, nearest the middle.
  Not yet re-checked on the keyboard.
- **Tablet + keyboard works** (5 Dec): Chrome on the Galaxy Tab sees "CASIO USB-MIDI" via a direct USB-C cable, lights work.

## Open issues

1. **Check on the real tablet and keyboard**: at most 8 lights (lesson 2, F G A B), the focus view, the one-line
   header, the rotate hint, and the "found → test a key" steps of the keyboard guide (the dev browser has no MIDI).
2. **GitHub Actions can't run**: the account is locked over a billing issue. Every push used to fail and send an
   email, so the Android Build workflow was **deleted and disabled** on 5 Dec. Don't add workflows.
3. Microphone input: tuned in a separate session; needs more testing on a real acoustic piano.
4. Still open with the person: how many children or profiles, and Dutch songs vs international pop.

## How to run and publish

**Web app** (Chrome or Edge; Safari has no Web MIDI):
```
node web/serve.mjs
```
Web MIDI and the microphone need `localhost` or https. Tests: `node web/music.test.mjs`.

**Publish** (adiso.nl is served by GitHub Pages from the `gabrielvdk/adiso-site` repo, branch `main`):
```
node web/publish.mjs ../adiso-site
cd ../adiso-site && git add -A notebynote && git commit -m "..." && git push
```
`publish.mjs` adds `?v=<version>` to style.css, app.js and every module import, so browsers never mix cached old
files with a new page. If another session published in between, `git fetch && git reset --hard origin/main`
in adiso-site and publish again from this repo (the source is the truth, not the published copy).

**Android app** (reference only): `gradlew.bat :core:test :app:assembleDebug` with an Android SDK.

## Next steps (suggested)

1. Test everything above on the tablet with the keyboard.
2. Add a service worker so the app works offline and installs on the tablet.
3. Add a simplifier for imported pop MusicXML: melody only, the learner's range, easier rhythms.
4. Gamification from the plan: a weekly goal, a songbook, a journey map; profiles per child.
