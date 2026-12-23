// Tests for Random mode (openspec random-chords).
// Run from the repo root: node --test
//
// Same harness as engine-stop.test.mjs: window.AudioContext is replaced before engine.js is
// imported, and the piano is a stub that records MIDI notes.
import { test } from 'node:test';
import assert from 'node:assert/strict';

class FakeAudioContext {
  constructor() { this.currentTime = 0; this.state = 'running'; }
  resume() {}
}
globalThis.window = { AudioContext: FakeAudioContext };
const engineModule = await import('../engine.js');
const { buildRandomPool } = engineModule;

// ── pool ──

test('pool: C with major, minor and 7 is C Dm Em F G G7 Am, in scale order', () => {
  const p = buildRandomPool(0, ['', 'm', '7']);
  assert.deepEqual(p.chords,  ['C', 'Dm', 'Em', 'F', 'G', 'G7', 'Am']);
  assert.deepEqual(p.degrees, ['I', 'ii', 'iii', 'IV', 'V', 'V7', 'vi']);
  assert.equal(p.name, 'Random');
  assert.equal(p.key, 'C');
  assert.equal(p.random, true);
});

test('pool: F with maj7 and m7 only', () => {
  const p = buildRandomPool(5, ['maj7', 'm7']);
  assert.deepEqual(p.chords,  ['Fmaj7', 'Gm7', 'Am7', 'Bbmaj7', 'Dm7']);
  assert.deepEqual(p.degrees, ['Imaj7', 'iim7', 'iiim7', 'IVmaj7', 'vim7']);
});

test('pool: the order of the quality list does not change the pool', () => {
  assert.deepEqual(buildRandomPool(0, ['7', 'm', '']).chords, ['C', 'Dm', 'Em', 'F', 'G', 'G7', 'Am']);
});

test('pool: major only gives I, IV and V in every key, with the app\'s spellings', () => {
  const want = {
    0: ['C', 'F', 'G'],     1: ['C#', 'F#', 'Ab'],  2: ['D', 'G', 'A'],    3: ['Eb', 'Ab', 'Bb'],
    4: ['E', 'A', 'B'],     5: ['F', 'Bb', 'C'],    6: ['F#', 'B', 'C#'],  7: ['G', 'C', 'D'],
    8: ['Ab', 'C#', 'Eb'],  9: ['A', 'D', 'E'],    10: ['Bb', 'Eb', 'F'], 11: ['B', 'E', 'F#'],
  };
  for (const [k, chords] of Object.entries(want)) {
    assert.deepEqual(buildRandomPool(+k, ['']).chords, chords, `key index ${k}`);
  }
});

// ── pick ──

const { pickRandomChord } = engineModule;
const POOL3 = { chords: ['C', 'F', 'G'] };

test('pick: never returns the excluded chord when there is a choice', () => {
  for (const r of [0, 0.25, 0.5, 0.75, 0.999]) {
    assert.notEqual(pickRandomChord(POOL3, 'F', () => r), 'F', `rand ${r}`);
  }
});

test('pick: every other chord can come out, spread over the random range', () => {
  assert.equal(pickRandomChord(POOL3, 'F', () => 0),     'C');
  assert.equal(pickRandomChord(POOL3, 'F', () => 0.999), 'G');
});

test('pick: with nothing excluded, any chord can come out', () => {
  assert.equal(pickRandomChord(POOL3, null, () => 0),     'C');
  assert.equal(pickRandomChord(POOL3, null, () => 0.5),   'F');
  assert.equal(pickRandomChord(POOL3, null, () => 0.999), 'G');
});

test('pick: an excluded chord that is not in the pool excludes nothing', () => {
  assert.equal(pickRandomChord(POOL3, 'Dm', () => 0.999), 'G');
  assert.equal(pickRandomChord(POOL3, 'Dm', () => 0.5),   'F');
});

test('pick: a one-chord pool returns that chord, even when it is excluded', () => {
  assert.equal(pickRandomChord({ chords: ['G7'] }, 'G7', () => 0.5), 'G7');
});

// ── engine: quality set and selection ──

const { ChordEngine } = engineModule;

function newEngine(t) {
  const e = new ChordEngine();
  t.after(() => { if (e.state.isRunning) e.stop(); });
  return e;
}

test('qualities: major, minor and 7 are on by default', (t) => {
  const e = newEngine(t);
  e.selectProgression('random', 0);
  assert.deepEqual(e.selectedProgression().chords, ['C', 'Dm', 'Em', 'F', 'G', 'G7', 'Am']);
});

test('qualities: toggling adds and removes a quality', (t) => {
  const e = newEngine(t);
  e.selectProgression('random', 0);
  e.toggleRandomQuality('maj7');
  e.toggleRandomQuality('');
  assert.deepEqual(e.selectedProgression().chords, ['Cmaj7', 'Dm', 'Em', 'Fmaj7', 'G7', 'Am']);
});

test('qualities: the last quality cannot be switched off, and state is still emitted', (t) => {
  const e = newEngine(t);
  e.toggleRandomQuality('');
  e.toggleRandomQuality('m');
  let emitted = 0;
  e.on('state', () => emitted++);
  e.toggleRandomQuality('7');
  assert.deepEqual(e.state.randomQualities, ['7']);
  assert.equal(emitted, 1);
});

test('qualities: tapping the last quality leaves the upcoming chord as it is', (t) => {
  const e = newEngine(t);
  const draws = [0, 0.999];                       // a redraw would pick Am instead of Dm
  e.random = () => draws.shift() ?? 0.5;
  e.state.randomQualities = ['m'];                // pool Dm Em Am
  e.selectProgression('random', 0);
  assert.equal(e.peekUpcoming().chord, 'Dm');
  e.toggleRandomQuality('m');
  assert.deepEqual(e.state.randomQualities, ['m']);
  assert.equal(e.peekUpcoming().chord, 'Dm');
});

test('selectedProgression: a fixed form gives that progression', (t) => {
  const e = newEngine(t);
  e.selectProgression('I-IV-V', 7);
  const p = e.selectedProgression();
  assert.deepEqual(p.chords, ['G', 'C', 'D']);
  assert.equal(p.random, undefined);
});

// ── engine: upcoming chord and chord changes ──
// These drive _transitionToNextChord() directly, the code a chord-change downbeat runs, so each
// test decides exactly how many changes happen. `random` is replaced by a fixed sequence.

// A deterministic stand-in for Math.random (mulberry32).
function seeded(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// A Random-mode engine that is "running" without its scheduler, with a piano stub.
function randomEngine(t, { rand = seeded(1), qualities, key = 0 } = {}) {
  const e = newEngine(t);
  e.random = rand;
  if (qualities) e.state.randomQualities = qualities;
  e.selectProgression('random', key);
  e.state.isRunning = true;
  const notes = [];
  e.piano = { start: ({ note }) => notes.push(note) };
  e.pianoReady = true;
  e.state.pianoEnabled = true;
  const changes = [];
  e.on('chord', p => { if (p.transition) changes.push(p); });
  return { e, notes, changes };
}

test('upcoming: asking twice gives the same chord', (t) => {
  const { e } = randomEngine(t);
  const first = e.peekUpcoming().chord;
  for (let i = 0; i < 10; i++) assert.equal(e.peekUpcoming().chord, first);
});

test('upcoming: every change plays the chord shown as upcoming, never the same twice in a row', (t) => {
  const { e, changes } = randomEngine(t);
  const pool = ['C', 'Dm', 'Em', 'F', 'G', 'G7', 'Am'];
  for (let i = 0; i < 50; i++) {
    const up = e.peekUpcoming();
    e._transitionToNextChord();
    assert.equal(changes[i].chord, up.chord, `change ${i + 1}`);
    assert.ok(pool.includes(up.chord), `${up.chord} is in the pool`);
    if (i > 0) assert.notEqual(changes[i].chord, changes[i - 1].chord, `change ${i + 1} repeats`);
  }
  assert.ok(new Set(changes.map(c => c.chord)).size > 3, 'more than three different chords came up');
});

test('changes: the piano plays the chord that is shown', (t) => {
  // rand 0 always picks the first allowed chord: C, then Dm (C excluded), then C again.
  const { e, notes, changes } = randomEngine(t, { rand: () => 0 });
  e._transitionToNextChord();
  e._transitionToNextChord();
  e._transitionToNextChord();
  assert.deepEqual(changes.map(c => c.chord), ['C', 'Dm', 'C']);
  assert.deepEqual(notes, [48, 52, 55, 50, 53, 57, 48, 52, 55]);   // C3 E3 G3, D3 F3 A3, C3 E3 G3
});

test('changes: with only 7 on, every change is G7', (t) => {
  const { e, changes } = randomEngine(t, { qualities: ['7'] });
  for (let i = 0; i < 5; i++) e._transitionToNextChord();
  assert.deepEqual(changes.map(c => c.chord), ['G7', 'G7', 'G7', 'G7', 'G7']);
});

test('changes: the event counts the chords played and marks the progression as random', (t) => {
  const { e, changes } = randomEngine(t);
  for (let i = 0; i < 3; i++) e._transitionToNextChord();
  assert.deepEqual(changes.map(c => c.count), [1, 2, 3]);
  assert.ok(changes.every(c => c.progression.random === true));
  assert.ok(changes.every(c => c.progression.chords[c.index] === c.chord), 'index points at the chord');
});

test('degrees: V7 and V are told apart, for the current and the upcoming chord', (t) => {
  // Pool C, G, G7. rand 0.999 picks the last allowed chord: G7 first, then G (G7 excluded).
  const { e, changes } = randomEngine(t, { rand: () => 0.999, qualities: ['', '7'] });
  e.state.chordsHidden = true;
  e._transitionToNextChord();
  assert.equal(changes[0].chord, 'V7');
  assert.equal(e.peekUpcoming().label, 'V');
});

// ── engine: selection changes while running ──

test('running: selecting Random during a fixed form plays the upcoming chord at the next change', (t) => {
  const e = newEngine(t);
  e.random = () => 0.5;
  e.selectProgression('ii-V-I', 0);
  e.state.isRunning = true;
  e._transitionToNextChord();                     // Dm7
  const events = [];
  e.on('chord', p => events.push(p));
  e.selectProgression('random', 0);
  assert.equal(events[0].chord, null);
  assert.equal(events[0].progression.random, true);
  assert.equal(e.currentChord, 'Dm7', 'Dm7 stays current until the next change');
  const up = e.peekUpcoming().chord;
  assert.ok(['C', 'Dm', 'Em', 'F', 'G', 'G7', 'Am'].includes(up));
  e._transitionToNextChord();
  assert.equal(events.at(-1).chord, up);
});

test('running: a key change redraws the upcoming chord from the new key, and the next change plays it', (t) => {
  const { e, changes } = randomEngine(t);
  e._transitionToNextChord();
  e.selectProgression('random', 7);               // G: G Am Bm C D D7 Em
  const up = e.peekUpcoming().chord;
  assert.ok(['G', 'Am', 'Bm', 'C', 'D', 'D7', 'Em'].includes(up), `${up} is in G`);
  e._transitionToNextChord();
  assert.equal(changes.at(-1).chord, up);
  assert.equal(changes.at(-1).progression.key, 'G');
});

test('running: switching a quality off redraws the upcoming chord without it', (t) => {
  // rand 0.999 picks the last allowed chord: Am first; then G7 (Am excluded) is upcoming.
  const { e, changes } = randomEngine(t, { rand: () => 0.999 });
  e._transitionToNextChord();
  assert.equal(e.peekUpcoming().chord, 'G7');
  e.toggleRandomQuality('7');                     // pool C Dm Em F G Am, Am excluded → G
  assert.equal(e.peekUpcoming().chord, 'G');
  assert.equal(e.currentChord, 'Am', 'Am stays current until the next change');
  e._transitionToNextChord();
  assert.deepEqual(changes.map(c => c.chord), ['Am', 'G']);
});

// ── engine: Stop then Play in Random mode (real scheduler) ──
// Same timing as engine-stop.test.mjs: 200 BPM, 3/4, 1 bar per chord, so every downbeat is a
// chord change; downbeats at 0.05 and 0.95 s on the fake AudioContext clock.

const sleep = ms => new Promise(r => setTimeout(r, ms));

test('Stop then Play at once: the new run starts with the chord shown after Stop', async (t) => {
  const e = new ChordEngine();
  t.after(() => e.stop());
  e.random = seeded(7);
  e.selectProgression('random', 0);
  e.setBpm(200);
  e.setBeatsPerMeasure(3);
  e.setMeasuresPerChord(1);
  const notes = [];
  e.piano = { start: ({ note }) => notes.push(note) };
  e.pianoReady = true;
  e.state.pianoEnabled = true;
  const changes = [];
  e.on('chord', p => { if (p.transition) changes.push(p.chord); });

  e.start();
  await sleep(100);                               // first change played
  e.audioCtx.currentTime = 0.87;
  await sleep(35);                                // the second change is queued ~80 ms ahead
  assert.ok(e.nextBeatTime > 1.2, `second downbeat queued (next beat at ${e.nextBeatTime})`);

  e.stop();
  const preview = e.peekUpcoming().chord;
  e.start();                                      // new first downbeat ~50 ms out
  const fromStart = changes.length;
  const notesFromStart = notes.length;
  await sleep(150);
  assert.deepEqual(changes.slice(fromStart), [preview], 'only the new run\'s first chord, which is the preview');
  const pianoChords = { C: [48, 52, 55], Dm: [50, 53, 57], Em: [52, 55, 59], F: [53, 57, 60],
                        G: [55, 59, 62], G7: [55, 59, 62, 65], Am: [57, 60, 64] };
  assert.deepEqual(notes.slice(notesFromStart), pianoChords[preview]);
});

test('Show toggle while running: the re-sent chord keeps the count', (t) => {
  const { e } = randomEngine(t, { rand: () => 0 });
  e._transitionToNextChord();
  e._transitionToNextChord();                     // C, then Dm
  const events = [];
  e.on('chord', p => events.push(p));
  e.setChordsHidden(true);
  assert.equal(events[0].chord, 'ii');
  assert.equal(events[0].count, 2);
});
