// Loading the piano (openspec use-smplr-ready): the engine reports the piano ready only once its
// samples have loaded, plays chords on it after that, and keeps it off if loading fails.
// Run from the repo root: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fastEngine, playBeat, sleep } from './helpers.mjs';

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

  e.start();
  await playBeat(e);  // ii–V–I in C: the Dm7 downbeat
  assert.deepEqual(smplr.started, [50, 53, 57, 60], 'Dm7 (D3 F3 A3 C4) started on the piano');
});

test('a piano that fails to load stays off and reports an error', async t => {
  const warn = t.mock.method(console, 'warn', () => {});
  const { e, smplr, statuses } = engineWithFakeSmplr(t);
  const loading = e.setPianoEnabled(true);
  smplr.rejectReady(new Error('samples unreachable'));
  await loading;

  assert.deepEqual(statuses, [{ ready: false, loading: true }, { ready: false, loading: false, error: true }]);
  assert.equal(e.pianoReady, false);
  assert.equal(warn.mock.callCount(), 1, 'the failure is logged once');
});

// openspec show-piano-loading: a failed piano switches itself off, so the Piano toggle (which
// follows state.pianoEnabled) shows off when the failure message appears.
test('a piano that fails to load switches the piano off before reporting the error', async t => {
  t.mock.method(console, 'warn', () => {});
  const { e, smplr } = engineWithFakeSmplr(t);
  const log = [];
  e.on('state', s => log.push({ state: s.pianoEnabled }));
  e.on('pianoStatus', s => log.push({ status: s }));
  const loading = e.setPianoEnabled(true);
  smplr.rejectReady(new Error('samples unreachable'));
  await loading;

  assert.equal(e.state.pianoEnabled, false);
  assert.deepEqual(log.slice(-2), [
    { state: false },
    { status: { ready: false, loading: false, error: true } },
  ], 'the piano is switched off, then the error is reported');
});

// A smplr stand-in where each SplendidGrandPiano call makes its own instrument, whose `ready`
// rejects or resolves in the order given, so a second attempt can succeed after a failure.
function smplrWithOutcomes(outcomes) {
  const instruments = [];
  const SplendidGrandPiano = () => {
    const ok = outcomes[instruments.length];
    const started = [];
    const ready = ok ? Promise.resolve() : Promise.reject(new Error('samples unreachable'));
    ready.catch(() => {});  // handled by the engine; keep Node from reporting it first
    const instrument = {
      ready, started, disconnected: 0,
      start: ({ note }) => { started.push(note); return () => {}; }, stop() {},
      disconnect() { this.disconnected++; },
    };
    instruments.push(instrument);
    return instrument;
  };
  return { module: { SplendidGrandPiano }, instruments };
}

test('switching the piano on again after its samples failed loads it again', async t => {
  t.mock.method(console, 'warn', () => {});
  const { e, statuses } = engineWithFakeSmplr(t);
  const smplr = smplrWithOutcomes([false, true]);
  e.loadSmplr = async () => smplr.module;

  await e.setPianoEnabled(true);
  await e.setPianoEnabled(true);

  assert.equal(smplr.instruments.length, 2, 'a second instrument is made for the retry');
  assert.deepEqual(statuses, [
    { ready: false, loading: true },
    { ready: false, loading: false, error: true },
    { ready: false, loading: true },
    { ready: true, loading: false },
  ]);
  assert.equal(e.pianoReady, true);

  e.start();
  await playBeat(e);  // ii–V–I in C: the Dm7 downbeat
  assert.deepEqual(smplr.instruments[1].started, [50, 53, 57, 60], 'Dm7 sounds on the second instrument');
});

test('a piano whose samples failed is disconnected from the audio output', async t => {
  t.mock.method(console, 'warn', () => {});
  const { e } = engineWithFakeSmplr(t);
  const smplr = smplrWithOutcomes([false, true]);
  e.loadSmplr = async () => smplr.module;

  await e.setPianoEnabled(true);
  await e.setPianoEnabled(true);

  assert.equal(smplr.instruments[0].disconnected, 1, 'the failed instrument is disconnected once');
  assert.equal(smplr.instruments[1].disconnected, 0, 'the working one stays connected');
});

// This retry already worked before show-piano-loading (no instrument was kept when the import
// failed); the test keeps it working. Whether a real browser retries a failed import() is checked
// by hand (tasks.md 3.1, 3.2).
test('switching the piano on again after the library failed to download loads it again', async t => {
  t.mock.method(console, 'warn', () => {});
  const { e, statuses } = engineWithFakeSmplr(t);
  const smplr = smplrWithOutcomes([true]);
  let imports = 0;
  e.loadSmplr = async () => {
    if (imports++ === 0) throw new TypeError('Failed to fetch dynamically imported module');
    return smplr.module;
  };

  await e.setPianoEnabled(true);
  await e.setPianoEnabled(true);

  assert.equal(imports, 2, 'the library is imported again');
  assert.deepEqual(statuses, [
    { ready: false, loading: true },
    { ready: false, loading: false, error: true },
    { ready: false, loading: true },
    { ready: true, loading: false },
  ]);
  assert.equal(e.pianoReady, true);

  e.start();
  await playBeat(e);
  assert.deepEqual(smplr.instruments[0].started, [50, 53, 57, 60], 'Dm7 sounds on the piano');
});

// openspec show-piano-loading, review: a browser may remember a failed import() of a URL and fail
// every later import of it without fetching. A retry after a failed library download therefore
// asks for the same pinned version at a fresh address.
test('a retry after the library failed imports the same pinned version at a fresh address', async t => {
  t.mock.method(console, 'warn', () => {});
  const { e } = engineWithFakeSmplr(t);
  const smplr = smplrWithOutcomes([true]);
  const urls = [];
  e.loadSmplr = async url => {
    urls.push(url);
    if (urls.length < 3) throw new TypeError('Failed to fetch dynamically imported module');
    return smplr.module;
  };

  await e.setPianoEnabled(true);
  await e.setPianoEnabled(true);
  await e.setPianoEnabled(true);

  assert.deepEqual(urls, [
    'https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm',
    'https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm?retry=1',
    'https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm?retry=2',
  ]);
  assert.equal(e.pianoReady, true);
});

test('a retry after the samples failed reuses the library already loaded', async t => {
  t.mock.method(console, 'warn', () => {});
  const { e } = engineWithFakeSmplr(t);
  const smplr = smplrWithOutcomes([false, true]);
  const urls = [];
  e.loadSmplr = async url => { urls.push(url); return smplr.module; };

  await e.setPianoEnabled(true);
  await e.setPianoEnabled(true);

  assert.deepEqual(urls, ['https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm'], 'the library is imported once');
  assert.equal(smplr.instruments.length, 2);
  assert.equal(e.pianoReady, true);
});
