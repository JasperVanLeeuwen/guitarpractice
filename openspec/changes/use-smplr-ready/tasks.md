# Tasks

## 1. Use smplr's current API to load the piano

- [x] 1.1 Add the `loadSmplr` seam. In the `ChordEngine` constructor, set
  `this.loadSmplr = () => import('https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm')`, and have
  `_initPiano()` await `this.loadSmplr()` in place of the inline `import()`; nothing else changes
  yet. Verify that `node --test` passes in full, including `engine-dependencies.test.mjs`.
- [x] 1.2 Add `tests/engine-piano-load.test.mjs`, using a fake module in which
  `SplendidGrandPiano` is an arrow function returning `{ ready, start, stop }` (with no `load`).
  It tests three things:
  - `pianoStatus` gives loading first, and ready only after `ready` resolves;
  - a chord played after that reaches the fake's `start()`;
  - a rejected `ready` gives `{ error: true }` and leaves `pianoReady` false.

  Verify by running `node --test` and checking that the ready test fails against the current code
  for the expected reason, the `new` call.
- [x] 1.3 In `_initPiano()`, call `mod.SplendidGrandPiano(this.audioCtx)` and await
  `this.piano.ready`. Verify that `node --test` passes in full.
- [x] 1.4 Update `AGENTS.md` Piano playback, outside the managed block:
  - say that `_initPiano()` calls `SplendidGrandPiano(audioCtx)` and awaits `.ready`;
  - say that tests replace `engine.loadSmplr`;
  - add `ready` to the upgrade checks.

  Verify with `git diff` that the managed block is untouched, and that
  `py <toolkit>/agent-toolkit.py check` exits 0.

## 2. Verification

- [x] 2.1 Serve the worktree over HTTP and check in headless Chrome, as in pin-smplr-version
  task 2.1. Verify that:
  - `smplr@1.3.0/+esm` loads with no console warnings or exceptions;
  - chords sound and change once the piano is on;
  - Stop silences the chord.

  Record the results here.

  Done 2026-12-24 with the same DevTools script and analyser tap as pin-smplr-version 2.1, using a
  fresh browser profile. The served `engine.js` had `SplendidGrandPiano(this.audioCtx)` and
  `await this.piano.ready`. Nobody listened; this checks the signal. Results:
  - `smplr@1.3.0/+esm` returned 200 (`X-JSD-Version: 1.3.0`), and the samples loaded from
    `smpldsnds.github.io`.
  - There were no console messages and no exceptions.
  - After Play, Dm7 → G7 → Cmaj7 changed about every 5.75 s, four voices per chord, with peak
    levels of 0.25–0.41.
  - At Stop, the chord showed "–" and four voice `stop()` calls were made. The level was 0.009 at
    100 ms and 0 from 600 ms on. This matches the result before this change.
- [x] 2.2 Run `openspec validate use-smplr-ready --strict` and verify that it reports the change as
  valid.

## Workflow follow-up

- Get a review (`reviewer` role) and fix the blocking findings.
- Stop for the owner's approval before archiving, merging or pushing.
