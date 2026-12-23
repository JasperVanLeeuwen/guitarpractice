// Shared test setup for the engine tests. Not a test file itself (node --test only runs *.test.mjs).
//
// engine.js is a browser module: it creates an AudioContext when audio starts and needs a
// piano from a CDN. Both are replaced here; the scheduler, chord advancement and the
// chord-to-MIDI mapping are the real code. The AudioContext clock is set by hand, so each
// test decides exactly which beats the lookahead scheduler queues.

import { ChordEngine } from '../engine.js';

// Records the nodes the engine creates. Call `osc.onended?.()` to simulate a click finishing.
export class FakeAudioContext {
  constructor() {
    this.currentTime = 0;
    this.state = 'running';
    this.destination = { kind: 'destination' };
    this.oscillators = [];
    this.gains = [];
  }
  resume() {}
  createOscillator() {
    const osc = {
      frequency: { value: 0 },
      onended: null,
      connect(node) { this.output = node; },
      disconnect() { this.output = null; },
      start(time) { this.startTime = time; },
      stop(time) { this.stopTime = time; },
    };
    this.oscillators.push(osc);
    return osc;
  }
  createGain() {
    const gain = {
      gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      output: null,
      connect(node) { this.output = node; },
      disconnect() { this.output = null; },
    };
    this.gains.push(gain);
    return gain;
  }
}
globalThis.AudioContext = FakeAudioContext;

export const sleep = ms => new Promise(r => setTimeout(r, ms));

// Moves the fake clock just past the next beat's time, so the scheduler queues exactly that beat,
// due at once, and nothing after it (beats are 0.3 s apart at 200 BPM, the lookahead is 0.1 s).
// Waits for the scheduler's real 25 ms tick to queue it instead of guessing a delay, so a slow
// machine can't make a beat silently go missing; then lets its visual handler (setTimeout 0) run.
export async function playBeat(e) {
  const due = e.nextBeatTime;
  e.audioCtx.currentTime = due + 0.001;
  const giveUp = Date.now() + 1000;
  while (e.nextBeatTime <= due) {
    if (Date.now() > giveUp) throw new Error(`the scheduler did not queue the beat due at ${due} within 1 s`);
    await sleep(5);
  }
  await sleep(5);
}

// 200 BPM, 3/4, 1 bar per chord, ii–V–I in C, piano on: every downbeat is a chord change,
// a beat is 0.3 s, and beats fall at 0.05, 0.35, 0.65, then the next downbeat at 0.95.
// Stops the engine when the test ends, pass or fail, so its scheduler interval cannot keep Node alive.
export function fastEngine(t) {
  const e = new ChordEngine();
  t.after(() => e.stop());
  e.setBpm(200);
  e.setBeatsPerMeasure(3);
  e.setMeasuresPerChord(1);
  const notes = [];
  // pianoLog: every start ({ note, duration }) and every release of a started note ({ release: note }), in order
  const pianoLog = [];
  e.piano = {
    start: ({ note, duration }) => { notes.push(note); pianoLog.push({ note, duration }); return () => pianoLog.push({ release: note }); },
    stop() {},
  };
  e.pianoReady = true;
  e.state.pianoEnabled = true;
  const events = [];
  e.on('chord', p => events.push({ type: 'chord', chord: p.chord, transition: p.transition }));
  e.on('beat', p => events.push({ type: 'beat', beat: p.beat }));
  return { e, notes, events, pianoLog };
}
