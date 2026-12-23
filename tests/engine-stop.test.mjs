// Regression tests for "Stop ends the practice immediately" (openspec practice-session).
// Run from the repo root: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fastEngine, playBeat, sleep } from './helpers.mjs';

// Play the first chord (Dm7), then move the clock to 80 ms before the next downbeat, so the
// scheduler queues the G7 change about 80 ms ahead. Returns once that change is queued.
async function runUntilChangeIsQueued(e) {
  e.start();                    // clock 0 → first downbeat at 0.05
  await sleep(100);             // queued on the first 25 ms tick, fires 50 ms later
  e.audioCtx.currentTime = 0.87;
  await sleep(35);              // next tick queues beats 1 and 2 (due now) and the downbeat at 0.95
  // Without this, a skipped timer tick would leave nothing queued and the Stop tests would pass vacuously.
  assert.ok(e.nextBeatTime > 1.2, `G7 downbeat queued (next beat at ${e.nextBeatTime})`);
}

const DM7 = [50, 53, 57, 60];   // D3 F3 A3 C4
const G7  = [55, 59, 62, 65];   // G3 B3 D4 F4

test('control: without Stop, the queued chord change fires', async (t) => {
  const { e, notes, events } = fastEngine(t);
  await runUntilChangeIsQueued(e);
  await sleep(150);
  const changes = events.filter(ev => ev.type === 'chord' && ev.transition).map(ev => ev.chord);
  assert.deepEqual(changes, ['Dm7', 'G7']);
  assert.deepEqual(notes, [...DM7, ...G7]);
});

test('Stop right before a chord change: the queued change never happens', async (t) => {
  const { e, notes, events } = fastEngine(t);
  await runUntilChangeIsQueued(e);
  const notesBefore = notes.length;
  e.stop();
  const fromStop = events.length;
  await sleep(150);
  const after = events.slice(fromStop);
  assert.deepEqual(after.filter(ev => ev.type === 'chord' && ev.transition), [], 'no chord change after Stop');
  assert.deepEqual(after.filter(ev => ev.type === 'beat'), [], 'no beat after Stop');
  assert.equal(notes.length, notesBefore, 'no piano chord after Stop');
  assert.equal(e.currentProgression, null);
});

test('Stop then Play at once: the new run starts at Dm7 and the old change never fires', async (t) => {
  const { e, notes, events } = fastEngine(t);
  await runUntilChangeIsQueued(e);
  e.stop();
  e.start();                    // new first downbeat at 0.92, ~50 ms out; the old one is ~80 ms out
  const fromStart = events.length;
  const notesFromStart = notes.length;
  await sleep(150);
  const changes = events.slice(fromStart).filter(ev => ev.type === 'chord' && ev.transition).map(ev => ev.chord);
  assert.deepEqual(changes, ['Dm7']);
  assert.deepEqual(notes.slice(notesFromStart), DM7);
  assert.equal(e.measureCount, 1, 'only the new run\'s downbeat counted as a bar');
});

// "The piano chord that is sounding and any metronome click not yet heard SHALL fall silent at Stop."

test('Stop cuts off every metronome click that has not finished', async (t) => {
  const { e } = fastEngine(t);
  e.setMetronomeEnabled(true);
  e.start();                            // clock 0: the first tick queues the click at 0.05
  await sleep(40);
  const ctx = e.audioCtx;
  ctx.oscillators[0].ended = true;      // that click has finished playing
  ctx.oscillators[0].onended?.();
  ctx.currentTime = e.nextBeatTime - 0.05;   // the next click is queued, 50 ms ahead
  await sleep(40);
  assert.ok(ctx.oscillators.length >= 2, `a click is queued ahead (${ctx.oscillators.length} created)`);
  e.stop();
  const unfinished = ctx.oscillators.filter(o => !o.ended);
  assert.ok(unfinished.length >= 1);
  for (const o of unfinished) assert.equal(o.output.output, null, 'click gain disconnected from the speakers');
});

test('Stop silences the piano', (t) => {
  const { e } = fastEngine(t);
  let stops = 0;
  e.piano.stop = () => { stops++; };
  e.start();
  e.stop();
  assert.equal(stops, 1);
});

test('Stop with no piano loaded does not throw', (t) => {
  const { e } = fastEngine(t);
  e.piano = null;
  e.pianoReady = false;
  e.state.pianoEnabled = false;   // otherwise start() would try to load smplr from the CDN
  e.start();
  assert.doesNotThrow(() => e.stop());
});

// The piano holds each chord until the next chord change, however the settings change in between.

test('piano chord notes are started without a fixed end', async (t) => {
  const { e, pianoLog } = fastEngine(t);
  e.start();
  await playBeat(e);                                  // Dm7 downbeat
  const starts = pianoLog.filter(x => 'note' in x);
  assert.deepEqual(starts.map(x => x.note), DM7);
  for (const s of starts) assert.equal(s.duration, undefined, `note ${s.note} has no duration`);
});

test('after 1 → 4 bars per chord mid-chord, Dm7 is held until G7 starts and released then', async (t) => {
  const { e, pianoLog, events } = fastEngine(t);
  e.start();
  await playBeat(e);                                  // Dm7 downbeat, 1 bar per chord
  e.setMeasuresPerChord(4);
  for (let i = 0; i < 11; i++) await playBeat(e);    // rest of Dm7's 4 bars (3/4): 11 more beats
  assert.deepEqual(pianoLog.filter(x => 'release' in x), [], 'Dm7 not released before the change');
  await playBeat(e);                                  // G7 downbeat
  const changes = events.filter(ev => ev.type === 'chord' && ev.transition).map(ev => ev.chord);
  assert.deepEqual(changes, ['Dm7', 'G7']);
  const releasedAt = pianoLog.findIndex(x => 'release' in x);
  const g7StartAt = pianoLog.findIndex(x => x.note === G7[0]);
  assert.deepEqual(pianoLog.slice(releasedAt, g7StartAt).map(x => x.release).sort(), [...DM7].sort(),
    'all Dm7 notes released right before G7 starts');
});
