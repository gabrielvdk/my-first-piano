// Run with: node web/music.test.mjs
import assert from 'node:assert/strict';
import { WaitMode, TempoMode, parseMessage, diatonicStep, dutchNameWithOctave, spell, spelledName, pitchOf, steps, barAt } from './music.js';
import { parseLine, buildSong } from './notation.js';
import { builtinSongs, LEVELS } from './songs.js';
import { fingerSong, startPosition } from './fingering.js';
import { importMusicXml, partsOf, musicXmlText } from './musicxml.js';
import { yin, midiOf, NoteTracker, keyOffset } from './pitch.js';
import { LESSONS, knownAfter, stepOf } from './lessondata.js';

// ---------- Note names and spelling ----------
assert.equal(dutchNameWithOctave(66), 'Fis4');
assert.equal(dutchNameWithOctave(58, true), 'Bes3');
assert.equal(diatonicStep(64), 2);
assert.equal(diatonicStep(59), -1);
assert.equal(spelledName(6, -1), 'Bes');
assert.equal(spelledName(2, -1), 'Es');
assert.equal(spelledName(5, -1), 'As');
assert.equal(spelledName(3, 1), 'Fis');
assert.deepEqual(spell(66, 1), { step: 3, alter: 1 });   // Fis in G major
assert.deepEqual(spell(70, -1), { step: 6, alter: -1 });  // Bes in F major
assert.deepEqual(spell(65, 1), { step: 3, alter: 0 });    // F natural in G major
assert.deepEqual(spell(63, 0), { step: 1, alter: 1 });    // Dis in C
assert.deepEqual(spell(63, -2), { step: 2, alter: -1 });  // Es in B flat major
assert.equal(pitchOf(-7, 0), 48);
assert.equal(pitchOf(7, -1), 71);

// ---------- MIDI ----------
assert.deepEqual(parseMessage([0x90, 60, 0]), { type: 'off', note: 60, velocity: 0, channel: 0 });
assert.equal(parseMessage([0xfe]), null);
assert.equal(parseMessage([0x93, 62, 70]).channel, 3);

// ---------- Wait mode ----------
const chord = { bars: [0], notes: [{ pitch: 60, beat: 0, duration: 1 }, { pitch: 64, beat: 1, duration: 1 }, { pitch: 67, beat: 1, duration: 1 }] };
const m = new WaitMode(chord);
assert.equal(m.play(62), 'wrong');
assert.equal(m.play(60), 'step');
assert.equal(m.play(64), 'partial');
assert.equal(m.play(64), 'ignored');
assert.equal(m.play(67), 'done');
assert.equal(m.stars, 1); // 3 right, 1 wrong = 75%: below 80%
assert.deepEqual(m.hardBars(), [{ bar: 0, mistakes: 1 }]);

// Hints count as half a mistake.
const h = new WaitMode({ bars: [0], notes: [{ pitch: 60, beat: 0, duration: 1, hand: 'R' }, { pitch: 62, beat: 1, duration: 1, hand: 'R' }] });
h.hint(); h.hint(); h.play(60); h.play(62);
assert.equal(h.hints, 1);
assert.equal(h.accuracy, 2 / 2.5);

// ---------- Notation ----------
const line = parseLine('C4q D4q E4h | (C4E4G4)w~ | (C4E4G4)h rh', 'R', 4);
assert.equal(line.notes.length, 9);
assert.equal(line.notes.filter((n) => n.tied).length, 3);
assert.deepEqual(line.bars, [0, 4, 8]);
assert.throws(() => parseLine('C4q D4q | E4w', 'R', 4), /maat 1/);
assert.equal(parseLine('F#4q Bb3h.', 'R', 4).notes.map((n) => n.pitch).join(), '66,58');
// A pickup bar may be short.
assert.deepEqual(parseLine('G4q | C5h. | C5h.', 'R', 3, 1).bars, [0, 1, 4]);

// ---------- The built-in songs ----------
const songs = builtinSongs();
assert.equal(songs.length, 25, '25 songs');
assert.equal(new Set(songs.map((s) => s.id)).size, 25, 'unique ids');
for (let i = 1; i < songs.length; i++) assert.ok(songs[i].level >= songs[i - 1].level, `${songs[i].id}: levels go up`);
assert.deepEqual([...new Set(songs.map((s) => s.level))], LEVELS.map((l) => l.n));
for (const s of songs) {
  for (const n of s.notes) {
    assert.ok(n.finger >= 1 && n.finger <= 5, `${s.id}: every note has a finger`);
    assert.equal(n.pitch, pitchOf(n.step, n.alter), `${s.id}: pitch matches spelling`);
  }
  // Level 1 stays in the C position with the right hand.
  if (s.level === 1) assert.ok(s.notes.every((n) => n.hand === 'R' && n.pitch >= 60 && n.pitch <= 67), `${s.id}: C position`);
  // Every song can be played through in wait mode.
  const w = new WaitMode(s);
  for (const st of w.steps) for (const n of st) w.play(n.pitch);
  assert.equal(w.stars, 3, `${s.id}: playable`);
}
// The fingering of Ode an die Freude matches the hand-made one from the Android app.
const ode = songs.find((s) => s.id === 'ode-an-die-freude');
assert.equal(ode.notes.map((n) => n.finger).join(''), '334554321123322334554321123211');
assert.deepEqual(startPosition(ode).R.map((k) => k.pitch), [60, 62, 64, 65, 67]);
// Für Elise: E5 and D#5 alternate on fingers 5 and 4.
const elise = songs.find((s) => s.id === 'fur-elise');
assert.deepEqual(elise.notes.slice(0, 4).map((n) => n.finger), [5, 4, 5, 4]);
// Amazing Grace has one tied note that is held, not played again.
const grace = songs.find((s) => s.id === 'amazing-grace');
assert.equal(grace.notes.filter((n) => n.tied).length, 1);
assert.equal(steps(grace).length, grace.notes.length - 1);

// ---------- Fingering ----------
const scale = buildSong({ id: 't', title: 't', time: [4, 4], rh: 'C4q D4q E4q F4q | G4q A4q B4q C5q', lh: 'C3q B2q A2q G2q | F2q E2q D2q C2q' });
const rf = scale.notes.filter((n) => n.hand === 'R').map((n) => n.finger);
assert.equal(rf[0], 1);
assert.ok(rf.includes(1, 1), 'right hand: thumb passes under in a scale');
const lf = scale.notes.filter((n) => n.hand === 'L').map((n) => n.finger);
assert.equal(lf[0], 1, 'left hand descending starts on the thumb');

// ---------- Tempo mode ----------
const tsong = { bars: [0, 4], notes: [0, 1, 2, 3].map((b) => ({ pitch: 60 + b * 2, beat: b, duration: 1, hand: 'R' })) };
const t = new TempoMode(tsong);
assert.equal(t.play(60, 0.05).result, 'good');
assert.equal(t.play(62, 1.3).result, 'ok');
assert.equal(t.play(70, 1.5).result, 'wrong');
assert.deepEqual(t.advance(3.6).map((n) => n.pitch), [64, 66]);
assert.deepEqual(t.counts, { good: 1, ok: 1, miss: 2, wrong: 1 });
assert.equal(t.stars, 1);
assert.equal(barAt(tsong, 4.5), 1);

// ---------- MusicXML ----------
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Test &amp; Piano</work-title></work>
  <identification><creator type="composer">Iemand</creator></identification>
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="0" implicit="yes">
      <attributes><divisions>2</divisions><key><fifths>-1</fifths></key><time><beats>3</beats><beat-type>4</beat-type></time>
        <staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>
      <direction><sound tempo="72"/></direction>
      <note><pitch><step>F</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type><staff>1</staff>
        <notations><technical><fingering>3</fingering></technical></notations></note>
    </measure>
    <measure number="1">
      <note><pitch><step>B</step><alter>-1</alter><octave>4</octave></pitch><duration>4</duration><tie type="start"/><voice>1</voice><staff>1</staff></note>
      <note><pitch><step>B</step><alter>-1</alter><octave>4</octave></pitch><duration>2</duration><tie type="stop"/><voice>1</voice><staff>1</staff></note>
      <backup><duration>6</duration></backup>
      <note><pitch><step>F</step><octave>3</octave></pitch><duration>6</duration><voice>5</voice><staff>2</staff></note>
      <note><chord/><pitch><step>A</step><octave>3</octave></pitch><duration>6</duration><voice>5</voice><staff>2</staff></note>
    </measure>
    <measure number="2">
      <note><grace/><pitch><step>C</step><octave>5</octave></pitch><voice>1</voice><staff>1</staff></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice><staff>1</staff></note>
      <note><rest/><duration>4</duration><voice>1</voice><staff>1</staff></note>
      <backup><duration>6</duration></backup>
      <note><rest measure="yes"/><duration>6</duration><voice>5</voice><staff>2</staff></note>
    </measure>
  </part>
</score-partwise>`;
assert.deepEqual(partsOf(xml).map((p) => [p.name, p.staves, p.notes]), [['Piano', 2, 7]]);
const imp = importMusicXml(xml, { id: 'x' });
assert.equal(imp.title, 'Test & Piano');
assert.equal(imp.composer, 'Iemand');
assert.equal(imp.tempo, 72);
assert.equal(imp.key, -1);
assert.deepEqual(imp.time, [3, 4]);
assert.deepEqual(imp.bars, [0, 1, 4]);
assert.deepEqual(imp.notes.map((n) => [n.pitch, n.beat, n.duration, n.hand, !!n.tied]), [
  [65, 0, 1, 'R', false], [53, 1, 3, 'L', false], [57, 1, 3, 'L', false], [70, 1, 2, 'R', false], [70, 3, 1, 'R', true], [69, 4, 1, 'R', false],
]);
assert.equal(imp.notes[0].finger, 3);
assert.ok(imp.notes.every((n) => n.finger >= 1 && n.finger <= 5));
assert.equal(imp.rests.length, 2);
assert.equal(steps(imp).length, 3);
assert.throws(() => importMusicXml('<score-timewise/>'), /timewise/);

// A compressed .mxl file (zip with META-INF/container.xml).
const enc = new TextEncoder();
async function deflateRaw(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function zip(files) {
  const parts = [], central = [];
  let offset = 0;
  for (const [name, text] of files) {
    const nameB = enc.encode(name), raw = enc.encode(text), data = await deflateRaw(raw);
    const local = new Uint8Array(30 + nameB.length);
    const dv = new DataView(local.buffer);
    dv.setUint32(0, 0x04034b50, true); dv.setUint16(8, 8, true); dv.setUint32(18, data.length, true); dv.setUint32(22, raw.length, true); dv.setUint16(26, nameB.length, true);
    local.set(nameB, 30);
    const cd = new Uint8Array(46 + nameB.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(10, 8, true); cv.setUint32(20, data.length, true); cv.setUint32(24, raw.length, true); cv.setUint16(28, nameB.length, true); cv.setUint32(42, offset, true);
    cd.set(nameB, 46);
    parts.push(local, data); central.push(cd);
    offset += local.length + data.length;
  }
  const cdSize = central.reduce((a, c) => a + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
  const all = [...parts, ...central, end];
  const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0));
  let p = 0;
  for (const c of all) { out.set(c, p); p += c.length; }
  return out;
}
const mxl = await zip([
  ['META-INF/container.xml', '<container><rootfiles><rootfile full-path="score/song.musicxml"/></rootfiles></container>'],
  ['score/song.musicxml', xml],
]);
assert.equal(importMusicXml(await musicXmlText(mxl)).title, 'Test & Piano');

// ---------- Microphone: pitch detection ----------
const SR = 48000;
const hz = (p) => 440 * 2 ** ((p - 69) / 12);
let seed = 1;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
/** A piano-like note: inharmonic partials (strong 2nd harmonic), a sharp attack and a decay. */
function pianoInto(out, pitch, startSec, { amp = 0.3, decay = 1.2, fundamental = 1 } = {}) {
  const f = hz(pitch), B = 0.0004;
  const partials = [[1, fundamental], [2, 0.9], [3, 0.45], [4, 0.3], [5, 0.15], [6, 0.1]];
  const s0 = Math.round(startSec * SR);
  for (let i = s0; i < out.length; i++) {
    const t = (i - s0) / SR;
    const env = amp * Math.min(1, t / 0.003) * Math.exp(-t / decay) * (1 + Math.exp(-t / 0.08));
    let v = 0;
    for (const [k, g] of partials) {
      const fk = k * f * Math.sqrt(1 + B * k * k);
      if (fk < SR / 2) v += g * Math.sin(2 * Math.PI * fk * t) * Math.exp(-t * k * 0.6);
    }
    out[i] += env * v / 2;
  }
}
function signal(seconds, notes, noiseLevel = 0.002) {
  const out = new Float32Array(Math.round(seconds * SR));
  for (let i = 0; i < out.length; i++) out[i] = noise() * noiseLevel;
  for (const [pitch, at, opts] of notes) pianoInto(out, pitch, at, opts);
  return out;
}
/** Feeds a signal to a NoteTracker the way the app does: the newest 2048 samples every 15 ms. */
function listen(sig, expect = []) {
  const tr = new NoteTracker(SR);
  tr.expect = expect;
  const heard = [];
  for (let end = 2048; end <= sig.length; end += Math.round(0.015 * SR)) {
    const p = tr.process(sig.subarray(end - 2048, end), (end / SR) * 1000);
    if (p != null) heard.push([p, Math.round((end / SR) * 1000)]);
  }
  return heard;
}
const pitches = (heard) => heard.map(([p]) => p);

// YIN on a pure sine and on piano-like tones (no octave mistakes).
const sine = new Float32Array(2048).map((_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / SR));
assert.ok(Math.abs(yin(sine, SR).freq - 440) < 1, 'sine 440 Hz');
assert.equal(Math.round(midiOf(yin(sine, SR).freq)), 69);
for (const p of [40, 48, 60, 64, 72, 79, 88]) {
  const tone = signal(0.2, [[p, 0]]);
  const r = yin(tone.subarray(4800, 4800 + 2048), SR);
  assert.equal(Math.round(midiOf(r.freq)), p, `piano-like ${dutchNameWithOctave(p)}`);
}
// A low note with a weak fundamental is still heard at its own pitch.
assert.equal(Math.round(midiOf(yin(signal(0.2, [[43, 0, { fundamental: 0.2 }]]).subarray(4800, 4800 + 2048), SR).freq)), 43);
assert.equal(yin(signal(0.1, [], 0.05).subarray(0, 2048), SR), null, 'noise has no pitch');

// Note starts: a melody, each note once, even while the previous one still sounds.
const melody = signal(2.6, [[60, 0.2], [62, 0.6], [64, 1.0], [65, 1.4], [67, 1.8]]);
assert.deepEqual(pitches(listen(melody)), [60, 62, 64, 65, 67]);
// The start is reported quickly (within 120 ms).
for (const [i, [, at]] of listen(melody).entries()) assert.ok(at - [200, 600, 1000, 1400, 1800][i] < 120, `note ${i} on time`);
// The same key three times, without silence in between: recognised by the new attack.
assert.deepEqual(pitches(listen(signal(2.0, [[64, 0.1], [64, 0.6], [64, 1.1, { amp: 0.2 }]]))), [64, 64, 64]);
// A long dying note is one note, also a low one.
assert.deepEqual(pitches(listen(signal(3.0, [[60, 0.1, { decay: 2 }]]))), [60]);
assert.deepEqual(pitches(listen(signal(3.0, [[36, 0.1, { decay: 2, fundamental: 0.3 }]]))), [36]);
// Silence and background noise: nothing.
assert.deepEqual(listen(signal(1.0, [], 0.003)), []);
// The previous key still rings (legato): the new note is heard, not the common low "sum" pitch (C4 + G4 = C3).
for (const [a, b] of [[60, 62], [60, 64], [60, 67], [64, 60], [67, 60], [48, 55]]) {
  assert.deepEqual(pitches(listen(signal(1.2, [[a, 0.1, { amp: 0.4 }], [b, 0.4, { amp: 0.25 }]]))), [a, b], `${a} then ${b} while ${a} rings`);
}
// High notes are not reported an octave low.
for (const p of [84, 91, 96]) assert.deepEqual(pitches(listen(signal(0.8, [[p, 0.1]]))), [p]);
// An old piano, 35 cents flat, with black keys: the tuning is learned, every key still right.
const flat = [60, 61, 63, 66, 68, 70, 67, 65, 64].map((p, i) => [p - 0.35, 0.1 + i * 0.4]);
assert.deepEqual(pitches(listen(signal(4.0, flat))), [60, 61, 63, 66, 68, 70, 67, 65, 64]);
// One key badly out of tune (55 cents flat) is between two keys: not reported...
assert.deepEqual(pitches(listen(signal(0.8, [[66 - 0.55, 0.1]]))), []);
// ...unless it is the key the app waits for.
assert.deepEqual(pitches(listen(signal(0.8, [[66 - 0.55, 0.1]]), [66])), [66]);
// Waiting for Fis does not turn a G (a semitone away) into a Fis.
assert.deepEqual(pitches(listen(signal(0.8, [[67, 0.1]]), [66])), [67]);
assert.deepEqual(pitches(listen(signal(0.8, [[67 - 0.2, 0.1]]), [66])), [67]);
// A tuned piano (Instellingen > Stemmen): each key measured on its own.
assert.equal(keyOffset([65.6, 65.62, 65.58, 65.61], 66, 0, 4).toFixed(2), '-0.39');
assert.equal(keyOffset([66.9, 67.0, 67.1, 66.95], 66, 0, 4), null, 'a G is not measured as Fis');
assert.equal(keyOffset([65.6, 65.62], 66, 0, 4), null, 'too few pitches');
function listenTuned(sig, keyTuning, expect = []) {
  const tr = new NoteTracker(SR);
  Object.assign(tr, { keyTuning, expect });
  const heard = [];
  for (let end = 2048; end <= sig.length; end += Math.round(0.015 * SR)) {
    const p = tr.process(sig.subarray(end - 2048, end), (end / SR) * 1000);
    if (p != null) heard.push(p);
  }
  return heard;
}
// Fis4 is 60 cents flat and G4 is in tune on this piano: without tuning that Fis is heard as an F...
const uneven = signal(1.6, [[66 - 0.6, 0.1], [67, 0.8]]);
assert.deepEqual(pitches(listen(uneven)), [65, 67]);
// ...with the measured tuning both are right, also with no key expected.
assert.deepEqual(listenTuned(uneven, { 66: -0.6, 67: 0 }), [66, 67]);
// An F (a key not measured, next to Fis) uses the nearest measured key's offset, and is still an F.
assert.deepEqual(listenTuned(signal(0.8, [[65 - 0.5, 0.1]]), { 66: -0.6, 67: 0 }), [65]);
// Quick notes (eighths at 120 bpm).
assert.deepEqual(pitches(listen(signal(1.6, [[67, 0.1], [69, 0.35], [71, 0.6], [72, 0.85]]))), [67, 69, 71, 72]);

// ---------- Note-reading lessons ----------
{
  const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const nameOf = (step) => `${LET[((step % 7) + 7) % 7]}${Math.floor(step / 7) + 4}`;
  assert.equal(stepOf('C4'), 0);
  assert.equal(stepOf('G2'), -10);
  assert.equal(stepOf('G5'), 11);
  assert.deepEqual(LESSONS.map((l) => l.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const all = knownAfter(12);
  assert.equal(all.R.size, 12); // C4..G5
  assert.equal(all.L.size, 11); // G2..C4
  for (const l of LESSONS) {
    const known = knownAfter(l.n);
    for (const step of l.steps) {
      const where = `les ${l.n} (${step.type})`;
      if (step.type === 'melody') {
        const song = buildSong({ ...step.song, level: 0 }); // throws when a bar doesn't add up
        assert.ok(song.notes.length > 0, where);
        if (step.names) continue; // with letters under the notes, nothing has to be known yet
        for (const n of song.notes) {
          assert.equal(n.alter, 0, `${where}: no sharps or flats`);
          assert.ok(known[n.hand ?? 'R'].has(nameOf(n.step)), `${where} ${step.song.title}: ${nameOf(n.step)} is not taught yet`);
        }
      }
      if (step.type === 'read') {
        for (const n of step.pool) assert.ok(known[step.clef === 'L' ? 'L' : 'R'].has(n), `${where}: ${n} not taught yet`);
        for (const n of step.poolL ?? []) assert.ok(known.L.has(n), `${where}: ${n} not taught yet (bass)`);
        for (const n of step.focus ?? []) assert.ok(step.pool.includes(n), `${where}: focus ${n} not in pool`);
      }
      if (step.type === 'meet') for (const n of step.notes) assert.ok(known[step.clef].has(n.n), `${where}: meets ${n.n} that the lesson doesn't teach`);
    }
  }
}

// ---------- The Sinterklaas songs (web/sinterklaas/*.musicxml) ----------
{
  const { readFileSync } = await import('node:fs');
  const bars = (song) => song.bars.map((b, i) => (song.bars[i + 1] ?? b + 99) - b).slice(0, -1);
  const sint = (f) => importMusicXml(readFileSync(new URL(`sinterklaas/${f}.musicxml`, import.meta.url), 'utf8'));
  const kap = sint('sinterklaas-kapoentje');
  assert.deepEqual([kap.title, kap.key, kap.time, kap.notes.length], ['Sinterklaas kapoentje', 0, [6, 8], 24]);
  assert.ok(bars(kap).every((l) => l === 3));
  const bonne = sint('sinterklaasje-bonne-bonne-bonne');
  assert.deepEqual([bonne.notes.length, bonne.bars.length], [32, 8]);
  assert.ok(bars(bonne).every((l) => l === 4));
  const boot = sint('zie-ginds-komt-de-stoomboot');
  assert.deepEqual([boot.key, boot.time, boot.bars.length], [-1, [3, 4], 17]);
  assert.deepEqual(bars(boot), [1, ...Array(15).fill(3)]); // upbeat, then 3/4
  assert.ok(boot.notes.filter((n) => n.step === 6).every((n) => n.alter === -1)); // every B is a B flat
  const maan = sint('zie-de-maan-schijnt-door-de-bomen');
  assert.deepEqual([maan.key, maan.bars.length], [1, 17]);
  assert.deepEqual(bars(maan), [1, 3, 2, 3, 3, 3, 2, 3, 3, 3, 3, 3, 2, 3, 3, 3]); // 3/4 with bars of 2/4
  assert.deepEqual(maan.meters.map((m) => `${m.time.join('/')}@${m.beat}`), ['2/4@4', '3/4@6', '2/4@15', '3/4@17', '2/4@32', '3/4@34']);
  assert.ok(maan.notes.filter((n) => n.step === 3).every((n) => n.alter === 1)); // every F is an F sharp
  const hop = sint('hop-hop-hop');
  assert.deepEqual([hop.key, hop.time, hop.bars.length], [-1, [2, 4], 12]);
}

console.log('All web music tests passed');
