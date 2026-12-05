import { WaitMode, songLength, diatonicStep, dutchName, dutchNameWithOctave, isBlack } from './music.js';
import { Midi, RIGHT_NAV, LEFT_NAV } from './midi.js';

const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
const COLORS = { ink: '#1b1b1f', current: '#1e66d0', played: '#9aa0a6', wrong: '#c62828' };

const midi = new Midi();
let song, mode;
let lastWrong = null;      // pitch of the last wrong note on the current step
let mistakeOnStep = null;  // step index where a mistake happened (for "lights after a mistake")

// ---------- Staff ----------
const GAP = 16, HALF = GAP / 2, BOTTOM = 150, CLEF = 70, BEAT = 72, ORIGIN = CLEF + 40;
const yOf = (step) => BOTTOM - (step - 2) * HALF; // step 2 = E4 = bottom line

function el(name, attrs, parent) {
  const e = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent?.appendChild(e);
  return e;
}

function drawStaff() {
  const svg = $('staff');
  svg.replaceChildren();
  const currentBeat = mode.current[0]?.beat ?? songLength(song);
  const scroll = Math.max(0, currentBeat * BEAT - 260);
  const notes = el('g', { transform: `translate(${-scroll} 0)` }, svg);

  for (let i = 0; i < 5; i++) el('line', { x1: 0, x2: 1000, y1: yOf(2 + 2 * i), y2: yOf(2 + 2 * i), stroke: COLORS.ink, 'stroke-width': 1.5 }, svg);

  for (let bar = song.beats_per_measure; bar <= songLength(song); bar += song.beats_per_measure) {
    const x = ORIGIN + bar * BEAT - BEAT * 0.35;
    el('line', { x1: x, x2: x, y1: yOf(10), y2: yOf(2), stroke: COLORS.ink, 'stroke-width': 1.5 }, notes);
  }

  const playedBeats = new Set(mode.steps.slice(0, mode.index).map((s) => s[0].beat));
  for (const n of song.notes) {
    const x = ORIGIN + n.beat * BEAT;
    const color = n.beat === currentBeat ? COLORS.current : playedBeats.has(n.beat) ? COLORS.played : COLORS.ink;
    drawNote(notes, n, x, color);
    if (n.finger) text(notes, n.finger, x, yOf(12) - 10, 16, color);
    if ($('names').checked) text(notes, dutchName(n.pitch), x, yOf(-4) + 18, 16, color);
  }

  if (lastWrong !== null && !mode.finished) {
    const x = ORIGIN + currentBeat * BEAT + 30;
    const step = diatonicStep(lastWrong);
    el('ellipse', { cx: x, cy: yOf(step), rx: 10, ry: 7, fill: COLORS.wrong, opacity: 0.55, transform: `rotate(-20 ${x} ${yOf(step)})` }, notes);
    ledgers(notes, step, x, COLORS.wrong);
  }

  // Clef panel on top, so notes scroll under it.
  el('rect', { x: 0, y: 0, width: CLEF + 10, height: 260, fill: '#fff' }, svg);
  for (let i = 0; i < 5; i++) el('line', { x1: 0, x2: CLEF + 10, y1: yOf(2 + 2 * i), y2: yOf(2 + 2 * i), stroke: COLORS.ink, 'stroke-width': 1.5 }, svg);
  text(svg, '\u{1D11E}', 36, yOf(2) + 14, 104, COLORS.ink);
}

function text(parent, s, x, y, size, color) {
  const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', fill: color, 'font-family': 'system-ui, serif' }, parent);
  t.textContent = s;
}

function ledgers(parent, step, x, color) {
  const list = [];
  if (step <= 0) for (let s = 0; s >= step; s -= 2) list.push(s);
  if (step >= 12) for (let s = 12; s <= step; s += 2) list.push(s);
  for (const s of list) el('line', { x1: x - 16, x2: x + 16, y1: yOf(s), y2: yOf(s), stroke: color, 'stroke-width': 1.5 }, parent);
}

function drawNote(parent, n, x, color) {
  const step = diatonicStep(n.pitch), y = yOf(step);
  const hollow = n.duration >= 2;
  el('ellipse', {
    cx: x, cy: y, rx: 10, ry: 7, transform: `rotate(-20 ${x} ${y})`,
    fill: hollow ? 'none' : color, stroke: color, 'stroke-width': hollow ? 3 : 0,
  }, parent);
  ledgers(parent, step, x, color);
  if (n.duration < 4) {
    const up = step < 6;
    const sx = up ? x + 9 : x - 9, end = up ? y - 56 : y + 56;
    el('line', { x1: sx, x2: sx, y1: y, y2: end, stroke: color, 'stroke-width': 2 }, parent);
    if (n.duration === 0.5 || n.duration === 0.75) el('path', { d: `M${sx} ${end} q 14 ${up ? 12 : -12} 10 ${up ? 26 : -26}`, stroke: color, 'stroke-width': 3, fill: 'none' }, parent);
  }
  if ([0.75, 1.5, 3].includes(n.duration)) el('circle', { cx: x + 16, cy: step % 2 === 0 ? y - 6 : y, r: 2.6, fill: color }, parent);
}

// ---------- On-screen keys ----------
const LOW = 48, HIGH = 72;
function buildKeys() {
  const box = $('keys');
  const whites = [];
  for (let p = LOW; p <= HIGH; p++) if (!isBlack(p)) whites.push(p);
  const w = 100 / whites.length;
  for (let p = LOW; p <= HIGH; p++) {
    const k = document.createElement('div');
    k.className = `key ${isBlack(p) ? 'black' : 'white'}`;
    k.dataset.pitch = p;
    const left = isBlack(p) ? (whites.indexOf(p - 1) + 1) * w - w * 0.3 : whites.indexOf(p) * w;
    k.style.left = `${left}%`;
    k.style.width = `${isBlack(p) ? w * 0.6 : w}%`;
    if (p % 12 === 0) k.innerHTML = `<span class="c">${dutchNameWithOctave(p)}</span>`;
    k.addEventListener('pointerdown', (e) => { e.preventDefault(); midi.playNote(p); onNote(p); flash(p); });
    box.appendChild(k);
  }
}
function flash(p) {
  const k = document.querySelector(`.key[data-pitch="${p}"]`);
  k?.classList.add('down');
  setTimeout(() => k?.classList.remove('down'), 180);
}

// ---------- Practice logic ----------
function onNote(pitch) {
  const r = mode.play(pitch);
  if (r === 'ignored') return;
  if (r === 'wrong') { lastWrong = pitch; mistakeOnStep = mode.index; }
  else if (r !== 'partial') { lastWrong = null; }
  render(r);
}

function render(result) {
  drawStaff();
  const msg = $('message');
  msg.classList.toggle('wrong', lastWrong !== null);
  msg.textContent = lastWrong !== null ? `Bijna! Dat was ${dutchName(lastWrong)}. Kijk nog eens naar de blauwe noot.`
    : result === 'step' ? 'Goed zo!' : 'Speel de blauwe noot. De app wacht tot je hem goed hebt.';
  $('progress').textContent = `Noot ${Math.min(mode.index + 1, mode.steps.length)} van ${mode.steps.length}`;
  $('done').hidden = !mode.finished;
  if (mode.finished) {
    $('stars').textContent = '★'.repeat(mode.stars) + '☆'.repeat(3 - mode.stars);
    $('score').textContent = `${mode.correct} goed, ${mode.wrong} mis`;
  }
  updateHints();
}

function updateHints() {
  const setting = $('lights').value;
  const show = !mode.finished && (setting === 'always' || (setting === 'mistake' && mistakeOnStep === mode.index));
  const wanted = new Map();
  if (show) for (const n of mode.remaining) wanted.set(n.pitch, n.hand === 'L' ? LEFT_NAV : RIGHT_NAV);
  midi.setLights(wanted);
  document.querySelectorAll('.key').forEach((k) => k.classList.toggle('hint', wanted.has(Number(k.dataset.pitch))));
}

function restart() {
  mode.restart();
  lastWrong = null;
  mistakeOnStep = null;
  render();
}

// ---------- Connection ----------
function log(line) {
  const li = document.createElement('li');
  li.textContent = line;
  $('log').prepend(li);
  while ($('log').children.length > 40) $('log').lastChild.remove();
}

midi.addEventListener('change', () => {
  $('status').textContent = midi.name ? `Verbonden met ${midi.name}` : 'Geen keyboard';
  $('status').classList.toggle('on', !!midi.name);
  $('connect').hidden = !!midi.name;
  if (midi.name) updateHints();
});
midi.addEventListener('note', (e) => {
  const ev = e.detail;
  if (ev.type === 'on') {
    log(`${dutchNameWithOctave(ev.note)} · kracht ${ev.velocity} · kanaal ${ev.channel + 1} · ${ev.delayMs.toFixed(1)} ms`);
    flash(ev.note);
    onNote(ev.note);
  }
});

async function connect() {
  if (!midi.supported) { $('status').textContent = 'Deze browser kan geen MIDI. Gebruik Chrome of Edge.'; return; }
  try { await midi.connect(); }
  catch (err) { $('status').textContent = `Geen toegang tot MIDI: ${err.message}`; }
}

$('connect').onclick = connect;
$('restart').onclick = restart;
$('again').onclick = restart;
$('names').onchange = () => drawStaff();
$('lights').onchange = () => updateHints();
$('testLights').onclick = () => midi.testLights();
$('testSound').onclick = () => midi.playNote(60);
window.addEventListener('pagehide', () => midi.setLights(new Map()));

song = await (await fetch('songs/ode-an-die-freude.json')).json();
$('title').textContent = song.title;
$('composer').textContent = song.composer;
mode = new WaitMode(song);
buildKeys();
render();
// Chrome remembers the MIDI permission; connect straight away when it was granted before.
navigator.permissions?.query({ name: 'midi' }).then((p) => { if (p.state === 'granted') connect(); }).catch(() => {});
