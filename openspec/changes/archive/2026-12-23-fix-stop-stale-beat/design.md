# Design

## Context

See proposal.md — Why. The relevant mechanics:

- `ChordEngine._scheduler()` (`engine.js`) runs every 25 ms and, for each beat due within the next 100 ms, calls `setTimeout(() => this._onBeatVisual(beat), delay)`. At 200 BPM a beat is 300 ms, so a downbeat can be queued up to 100 ms before it is due.
- `_onBeatVisual()` emits `beat`, and on a chord-change downbeat calls `_transitionToNextChord()`, which calls `_advanceChord()` (rebuilding `currentProgression` when it is `null`), `_playChord()` and emits `chord` with `transition: true`.
- `stop()` clears the interval and resets `currentProgression`, but the queued timeouts stay pending. `start()` resets the same fields, so a timeout from the previous run can also fire inside a new run.
- In `index.html`, a `transition: true` chord event sets `swapPending`, adds `exiting` to the big chord and, 180 ms later, writes the chord, clears `swapPending` and calls `renderUpcoming()`. The `state` handler's stopped branch writes "–" but leaves that timeout, `swapPending` and the `exiting` class alone. Because `renderUpcoming()` returns early while `swapPending` is set, a Stop during the swap also delays the stopped-state upcoming preview until the timeout fires.
- `peekUpcoming()` already ignores `currentProgression` while stopped, as a workaround for this bug.

There is no test setup: no package manager, no test files. Node 24 is available.

## Goals / Non-Goals

**Goals:**
- A beat queued by a run is ignored if that run has ended (Stop) or been replaced (Stop → Play).
- A chord swap that began in a run that has since stopped never writes the big chord, and the stopped view is shown right away, fully visible.

**Non-Goals:**
- Metronome clicks already placed on the AudioContext timeline (at most 100 ms ahead) are not cancelled. They are short oscillator blips, and cancelling them means tracking and stopping each node, which is beyond this fix.
- A piano chord that is already sounding when Stop is pressed keeps ringing, as it does today.
- Timing, the lookahead window and the scheduler loop stay as they are.

## Decisions

### 1. Engine: run id guard on queued beats

Add `this._runId = 0` in the constructor. `start()` and `stop()` both increment it. `_scheduler()` captures `const runId = this._runId` before the loop and queues `() => this._onBeatVisual(beat, runId)`. `_onBeatVisual(beat, runId)` returns immediately if `runId !== this._runId`, before emitting anything or touching `measureCount`.

Incrementing in `stop()` makes beats from a stopped run inert, including after a quick Stop → Play. Incrementing in `start()` as well gives every run its own id. It does not protect against `start()` being called twice without a `stop()`: the first interval would leak and, since `_scheduler()` reads the current id on each tick, keep queuing beats. That predates this change, and the UI only calls `start()` through `toggle()`, which prevents it.

Alternatives:
- *Store the timeout ids and `clearTimeout` them in `stop()`.* Works, but needs a set that is pruned as timeouts fire, and adds more state than a counter.
- *Check `this.state.isRunning` in `_onBeatVisual`.* Fixes Stop but not a quick Stop → Play, where a beat from the old run fires while the new run is running and advances its chord early.

### 2. View: drop a stale chord swap

Add a view-local counter `swapRun`, incremented whenever the `state` handler sees `!s.isRunning`. The swap timeout captures `swapRun` when it is set up and, if the value has changed when it fires, returns without touching the big chord, `swapPending` or the upcoming chord.

The stopped branch, which now runs before `renderUpcoming()` in the `state` handler, also clears `swapPending` and removes the `exiting` and `entering` classes from the big chord, so "–" is fully visible and the upcoming preview renders immediately.

The suggestion was to check whether the engine is still running inside the timeout. That covers a plain Stop, but after Stop → Play within 180 ms the engine is running again: the first downbeat of the new run comes ~50 ms after Play, so the old timeout would write the old run's chord over the new one and clear the new swap's `swapPending` early. A counter that changes on every Stop covers both cases and keeps the view independent of engine internals.

### 3. `peekUpcoming()` workaround stays

With decision 1, `currentProgression` is always `null` while stopped, so the `isRunning` check in `peekUpcoming()` is redundant. It stays as a cheap safety net, but its comment is updated so it no longer describes a stale beat rebuilding `currentProgression` as something that happens.

### 4. Regression test for the engine

Add `tests/engine-stop.test.mjs`, run with `node --test` from the repo root (Node discovers `*.test.mjs`), no dependencies. It stubs `window.AudioContext` with a fake whose `currentTime` the test controls, imports `engine.js`, runs the real 25 ms scheduler interval through `start()` while the test moves the fake clock, and records `chord` and `beat` events and `_playChord` calls. The view logic stays verified in the browser; it lives inline in `index.html` and has no DOM test setup.

The test file is not added to the service worker's precache list.

## Risks / Trade-offs

- [A second caller of `_onBeatVisual` without a run id would be ignored] → It is private and only called from `_scheduler()`; the test covers that path.
- [Tests in a project that had none] → One file, built-in Node runner, no `package.json`. If the project prefers none in the repo, it can move to a scratch location without changing the code fix.
- [The browser repro depends on timing] → The tasks give a console snippet that stops at a precise moment instead of relying on clicking at the right time.

## Migration Plan

Bump `CACHE` in `sw.js` from `chord-practice-v4` to `chord-practice-v5` so installed PWAs fetch the new `engine.js` and `index.html`. Rollback is reverting the commit.
