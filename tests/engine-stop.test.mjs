// Regression tests for "Stop ends the practice immediately" (openspec practice-session).
// Run from the repo root: node --test
//
// engine.js is a browser module: it reads window.AudioContext at import time and needs a
// piano from a CDN. Both are replaced here; the scheduler, chord advancement and the
// chord-to-MIDI mapping are the real code. The AudioContext clock is set by hand, so each
// test decides exactly which beats the lookahead scheduler queues.
import { test } from 'node:test';
import assert from 'node:assert/strict';

class FakeAudioContext {
  constructor() { this.currentTime = 0; this.state = 'running'; }
  resume() {}
}
globalThis.window = { AudioContext: FakeAudioContext };
const { ChordEngine } = await import('../engine.js');

const sleep = ms => new Promise(r => setTimeout(r, ms));

// 200 BPM, 3/4, 1 bar per chord, ii–V–I in C, piano on: every downbeat is a chord change,
// a beat is 0.3 s, and beats fall at 0.05, 0.35, 0.65, then the next downbeat at 0.95.
// Stops the engine when the test ends, pass or fail, so its scheduler interval cannot keep Node alive.
function fastEngine(t) {
  const e = new ChordEngine();
  t.after(() => e.stop());
  e.setBpm(200);
  e.setBeatsPerMeasure(3);
  e.setMeasuresPerChord(1);
  const notes = [];
  e.piano = { start: ({ note }) => notes.push(note) };
  e.pianoReady = true;
  e.state.pianoEnabled = true;
  const events = [];
  e.on('chord', p => events.push({ type: 'chord', chord: p.chord, transition: p.transition }));
  e.on('beat', p => events.push({ type: 'beat', beat: p.beat }));
  return { e, notes, events };
}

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
