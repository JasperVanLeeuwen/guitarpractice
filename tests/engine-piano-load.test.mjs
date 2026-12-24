// Loading the piano (openspec use-smplr-ready): the engine reports the piano ready only once its
// samples have loaded, plays chords on it after that, and keeps it off if loading fails.
// Run from the repo root: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fastEngine, sleep } from './helpers.mjs';

// A stand-in for the smplr module, used through smplr 1.3.0's current API: SplendidGrandPiano is a
// factory called as a function (an arrow function, so `new` throws), and the instance's `ready`
// settles when its samples have loaded. There is no deprecated `load`. The test settles `ready`.
function fakeSmplr() {
  let resolveReady, rejectReady;
  const ready = new Promise((res, rej) => { resolveReady = res; rejectReady = rej; });
  const contexts = [];
  const started = [];
  const SplendidGrandPiano = ctx => {
    contexts.push(ctx);
    return { ready, start: ({ note }) => { started.push(note); return () => {}; }, stop() {} };
  };
  return { module: { SplendidGrandPiano }, resolveReady, rejectReady, contexts, started };
}

// fastEngine's timing, but with no piano loaded yet: loading goes through engine.loadSmplr.
function engineWithFakeSmplr(t) {
  const { e } = fastEngine(t);
  e.piano = null;
  e.pianoReady = false;
  e.state.pianoEnabled = false;
  const smplr = fakeSmplr();
  e.loadSmplr = async () => smplr.module;
  const statuses = [];
  e.on('pianoStatus', s => statuses.push(s));
  return { e, smplr, statuses };
}

test('the piano is reported ready only once its samples have loaded', async t => {
  const { e, smplr, statuses } = engineWithFakeSmplr(t);
  const loading = e.setPianoEnabled(true);
  await sleep(20);
  assert.deepEqual(statuses, [{ ready: false, loading: true }], 'still loading while ready is pending');
  assert.equal(e.pianoReady, false);

  smplr.resolveReady();
  await loading;
  assert.deepEqual(statuses, [{ ready: false, loading: true }, { ready: true, loading: false }]);
  assert.equal(e.pianoReady, true);
  assert.deepEqual(smplr.contexts, [e.audioCtx], 'one piano, made on the engine\'s AudioContext');
});

test('a chord played after the piano has loaded sounds on it', async t => {
  const { e, smplr } = engineWithFakeSmplr(t);
  const loading = e.setPianoEnabled(true);
  smplr.resolveReady();
  await loading;

  e.start();          // ii–V–I in C: the first downbeat (0.05 s) is queued on the first 25 ms tick
  await sleep(100);
  assert.deepEqual(smplr.started, [50, 53, 57, 60], 'Dm7 (D3 F3 A3 C4) started on the piano');
});

test('a piano that fails to load stays off and reports an error', async t => {
  const warn = t.mock.method(console, 'warn', () => {});
  const { e, smplr, statuses } = engineWithFakeSmplr(t);
  const loading = e.setPianoEnabled(true);
  await sleep(20);
  smplr.rejectReady(new Error('samples unreachable'));
  await loading;

  assert.deepEqual(statuses, [{ ready: false, loading: true }, { ready: false, loading: false, error: true }]);
  assert.equal(e.pianoReady, false);
  assert.equal(warn.mock.callCount(), 1, 'the failure is logged once');
});
