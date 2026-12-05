// Run with: node web/music.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WaitMode, parseMessage, diatonicStep, dutchNameWithOctave } from './music.js';

assert.equal(dutchNameWithOctave(66), 'Fis4');
assert.equal(dutchNameWithOctave(58, true), 'Bes3');
assert.equal(diatonicStep(64), 2);
assert.equal(diatonicStep(59), -1);
assert.deepEqual(parseMessage([0x90, 60, 0]), { type: 'off', note: 60, velocity: 0, channel: 0 });
assert.equal(parseMessage([0xfe]), null);
assert.equal(parseMessage([0x93, 62, 70]).channel, 3);

const chord = { notes: [{ pitch: 60, beat: 0, duration: 1 }, { pitch: 64, beat: 1, duration: 1 }, { pitch: 67, beat: 1, duration: 1 }] };
const m = new WaitMode(chord);
assert.equal(m.play(62), 'wrong');
assert.equal(m.play(60), 'step');
assert.equal(m.play(64), 'partial');
assert.equal(m.play(64), 'ignored');
assert.equal(m.play(67), 'done');
assert.equal(m.stars, 1); // 3 right, 1 wrong = 75%: below 80%

const ode = JSON.parse(readFileSync(new URL('./songs/ode-an-die-freude.json', import.meta.url)));
const o = new WaitMode(ode);
for (const s of o.steps) for (const n of s) o.play(n.pitch);
assert.equal(o.stars, 3);
console.log('All web music tests passed');
