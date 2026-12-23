// Music theory and next-chord tests (openspec chord-display; design §4 and §5 of fix-tech-debt).
// Run from the repo root: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fastEngine, sleep } from './helpers.mjs';
import { buildProgression, PROGRESSION_TYPES, CHORD_INTERVALS } from '../engine.js';

test('buildProgression gives chords, degrees, roots and qualities (ii–V–I in C)', () => {
  const p = buildProgression('ii-V-I', 0);
  assert.deepEqual(p.chords, ['Dm7', 'G7', 'Cmaj7']);
  assert.deepEqual(p.degrees, ['ii', 'V', 'I']);
  assert.deepEqual(p.roots, [2, 7, 0]);
  assert.deepEqual(p.qualities, ['m7', '7', 'maj7']);
});

test('buildProgression wraps the pitch class past B (i–VI–III–VII in A)', () => {
  const p = buildProgression('i-VI-III-VII', 9);
  assert.deepEqual(p.roots, [9, 5, 0, 7]);
  assert.deepEqual(p.chords, ['Am', 'F', 'C', 'G']);
});

test('every chord quality used by a progression has intervals', () => {
  const used = new Set(PROGRESSION_TYPES.flatMap(t => t.steps.map(s => s.quality)));
  for (const q of used) assert.ok(Array.isArray(CHORD_INTERVALS[q]), `intervals for quality "${q}"`);
});

test('the upcoming chord is always the chord the next change plays', async (t) => {
  const { e } = fastEngine(t);
  const pairs = [];   // [chord just changed to, upcoming chord right after]
  e.on('chord', p => { if (p.transition) pairs.push([p.chord, e.peekUpcoming().chord]); });
  const firstUpcoming = e.peekUpcoming().chord;
  e.start();
  // One bar per chord: each 0.9 s jump of the clock makes the scheduler queue one bar, due at once.
  for (let bar = 0; bar < 7 && pairs.length < 7; bar++) {
    await sleep(40);
    e.audioCtx.currentTime += 0.9;
  }
  await sleep(40);
  assert.ok(pairs.length >= 7, `at least two full cycles of changes (got ${pairs.length})`);
  assert.equal(pairs[0][0], firstUpcoming, 'the first change plays the chord shown before Play');
  for (let i = 0; i + 1 < pairs.length; i++) {
    assert.equal(pairs[i][1], pairs[i + 1][0], `upcoming after change ${i + 1} is the chord of change ${i + 2}`);
  }
});

test('_playChord plays the chord tones from C3 for a root and quality', (t) => {
  const { e, notes } = fastEngine(t);
  e._playChord(2, 'm7');
  assert.deepEqual(notes, [50, 53, 57, 60]);   // D3 F3 A3 C4
});
