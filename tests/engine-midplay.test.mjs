// Changing Bars / chord and Time while playing (openspec practice-session).
// Run from the repo root: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fastEngine, playBeat, sleep } from './helpers.mjs';

// Plays beats until `until()` is true (or `max` beats), returning nothing; read the log after.
async function playBeatsUntil(e, until, max = 40) {
  for (let i = 0; i < max && !until(); i++) await playBeat(e);
}

// One entry per beat, in order: { beat, downbeat, chord } where chord is set on a chord change.
function beatLog(e) {
  const log = [];
  e.on('beat', ({ beat, beatsPerMeasure }) => { if (beat >= 0) log.push({ beat, beatsPerMeasure, chord: null }); });
  e.on('chord', ({ chord, transition }) => { if (transition) log[log.length - 1].chord = chord; });
  return log;
}

// Downbeat number (1-based, counted from Play) on which each chord change happened.
function changesByDownbeat(log) {
  const out = [];
  let downbeat = 0;
  for (const b of log) {
    if (b.beat === 0) downbeat++;
    if (b.chord) out.push([b.chord, downbeat]);
  }
  return out;
}

function startInSecondBar(t, { measures, beats = 3 }) {
  const { e } = fastEngine(t);
  e.setBeatsPerMeasure(beats);
  e.setMeasuresPerChord(measures);
  const log = beatLog(e);
  e.start();
  return { e, log };
}

test('2 → 4 bars per chord during Dm7\'s 2nd bar: G7 comes after Dm7\'s 4th bar', async (t) => {
  const { e, log } = startInSecondBar(t, { measures: 2 });
  for (let i = 0; i < 4; i++) await playBeat(e);            // bar 1 (3 beats) + downbeat of bar 2
  e.setMeasuresPerChord(4);
  await playBeatsUntil(e, () => log.some(b => b.chord === 'G7'));
  assert.deepEqual(changesByDownbeat(log), [['Dm7', 1], ['G7', 5]]);
});

test('4 → 1 bar per chord during Dm7\'s 2nd bar: G7 comes on the next downbeat', async (t) => {
  const { e, log } = startInSecondBar(t, { measures: 4 });
  for (let i = 0; i < 4; i++) await playBeat(e);
  e.setMeasuresPerChord(1);
  await playBeatsUntil(e, () => log.some(b => b.chord === 'G7'));
  assert.deepEqual(changesByDownbeat(log), [['Dm7', 1], ['G7', 3]]);
});

test('4 → 3 bars per chord during Dm7\'s 2nd bar: the bars already played count', async (t) => {
  const { e, log } = startInSecondBar(t, { measures: 4 });
  for (let i = 0; i < 4; i++) await playBeat(e);
  e.setMeasuresPerChord(3);
  await playBeatsUntil(e, () => log.some(b => b.chord === 'G7'));
  assert.deepEqual(changesByDownbeat(log), [['Dm7', 1], ['G7', 4]]);
});

test('4/4 → 3/4 on beat 2: the bar ends after beat 3 and G7 starts on the next downbeat', async (t) => {
  const { e, log } = startInSecondBar(t, { measures: 1, beats: 4 });
  await playBeat(e);                                         // beat 1, Dm7
  await playBeat(e);                                         // beat 2
  e.setBeatsPerMeasure(3);
  await playBeat(e);
  await playBeat(e);
  assert.deepEqual(log.map(b => b.beat), [0, 1, 2, 0]);
  assert.deepEqual(changesByDownbeat(log), [['Dm7', 1], ['G7', 2]]);
});

test('3/4 → 4/4 on beat 2: the bar continues to beat 4 and G7 starts after it', async (t) => {
  const { e, log } = startInSecondBar(t, { measures: 1, beats: 3 });
  await playBeat(e);
  await playBeat(e);
  e.setBeatsPerMeasure(4);
  for (let i = 0; i < 3; i++) await playBeat(e);
  assert.deepEqual(log.map(b => b.beat), [0, 1, 2, 3, 0]);
  assert.deepEqual(changesByDownbeat(log), [['Dm7', 1], ['G7', 2]]);
});

test('guard: no beat number reaches the time signature in force, through repeated changes', async (t) => {
  const { e, log } = startInSecondBar(t, { measures: 1, beats: 4 });
  for (const beats of [3, 4, 3, 3, 4, 4, 3, 4]) {
    await playBeat(e);
    e.setBeatsPerMeasure(beats);
  }
  for (let i = 0; i < 4; i++) await playBeat(e);
  assert.ok(log.length >= 12, `beats played (${log.length})`);
  for (const b of log) assert.ok(b.beat < b.beatsPerMeasure, `beat ${b.beat} in ${b.beatsPerMeasure}/4`);
});

test('guard: a beat queued before a Time change keeps the time signature it was queued under', async (t) => {
  const { e, log } = startInSecondBar(t, { measures: 1, beats: 4 });
  for (let i = 0; i < 3; i++) await playBeat(e);            // beats 0, 1, 2 of a 4/4 bar
  const due = e.nextBeatTime;
  e.audioCtx.currentTime = due - 0.05;                       // beat 3 gets queued 50 ms ahead
  while (e.nextBeatTime <= due) await sleep(5);
  e.setBeatsPerMeasure(3);                                   // switch while beat 3 is still in the queue
  await sleep(120);
  assert.deepEqual(log.map(b => b.beat), [0, 1, 2, 3]);
  assert.deepEqual(log.map(b => b.beatsPerMeasure), [4, 4, 4, 4], 'each beat reports the signature it was queued under');
});
