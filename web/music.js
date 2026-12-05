// Pure music logic, no browser APIs: shared by the app and the tests.
// Mirrors core/ in the Kotlin version.

const SHARP = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'Ais', 'B'];
const FLAT = ['C', 'Des', 'D', 'Es', 'E', 'F', 'Ges', 'G', 'As', 'A', 'Bes', 'B'];

export const dutchName = (midi, flats = false) => (flats ? FLAT : SHARP)[midi % 12];
export const octave = (midi) => Math.floor(midi / 12) - 1;
export const dutchNameWithOctave = (midi, flats = false) => dutchName(midi, flats) + octave(midi);
export const isBlack = (midi) => [1, 3, 6, 8, 10].includes(midi % 12);

/** Diatonic step relative to C4: 0 = C4, 2 = E4 (bottom line of the treble staff), 7 = C5. */
export function diatonicStep(midi) {
  const inOctave = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][midi % 12];
  return (octave(midi) - 4) * 7 + inOctave;
}

/** Groups notes by start beat; a group with several notes is a chord. */
export function steps(song) {
  const byBeat = new Map();
  for (const n of song.notes) {
    if (!byBeat.has(n.beat)) byBeat.set(n.beat, []);
    byBeat.get(n.beat).push(n);
  }
  return [...byBeat.keys()].sort((a, b) => a - b).map((b) => byBeat.get(b));
}

export const songLength = (song) => Math.max(...song.notes.map((n) => n.beat + n.duration));

/**
 * Parses raw MIDI bytes as Web MIDI delivers them (one message per event).
 * Returns {type:'on'|'off', note, velocity, channel} or null for anything else.
 */
export function parseMessage(data) {
  const [status, d1, d2] = data;
  const kind = status & 0xf0;
  const channel = status & 0x0f;
  if (kind === 0x90 && d2 > 0) return { type: 'on', note: d1, velocity: d2, channel };
  if (kind === 0x80 || (kind === 0x90 && d2 === 0)) return { type: 'off', note: d1, velocity: 0, channel };
  return null;
}

/** Wait mode: the cursor waits on each note or chord until it is played. Wrong notes count but never block. */
export class WaitMode {
  constructor(song) {
    this.song = song;
    this.steps = steps(song);
    this.restart();
  }
  restart() {
    this.index = 0;
    this.correct = 0;
    this.wrong = 0;
    this.pressed = new Set();
  }
  get finished() { return this.index >= this.steps.length; }
  get current() { return this.steps[this.index] ?? []; }
  get remaining() { return this.current.filter((n) => !this.pressed.has(n.pitch)); }

  /** Returns 'step' | 'partial' | 'wrong' | 'done' | 'ignored'. */
  play(pitch) {
    if (this.finished) return 'ignored';
    const expected = new Set(this.current.map((n) => n.pitch));
    if (!expected.has(pitch)) { this.wrong++; return 'wrong'; }
    if (this.pressed.has(pitch)) return 'ignored';
    this.pressed.add(pitch);
    this.correct++;
    if (this.pressed.size < expected.size) return 'partial';
    this.pressed.clear();
    this.index++;
    return this.finished ? 'done' : 'step';
  }
  get accuracy() { const t = this.correct + this.wrong; return t === 0 ? 1 : this.correct / t; }
  /** 1 star for finishing, 2 at 80% accuracy, 3 at 95%. */
  get stars() {
    if (!this.finished) return 0;
    return this.accuracy >= 0.95 ? 3 : this.accuracy >= 0.8 ? 2 : 1;
  }
}
