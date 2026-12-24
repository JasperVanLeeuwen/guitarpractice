# Proposal

## Why

`_initPiano()` in `engine.js` uses two forms that smplr 1.3.0 marks deprecated:
`new SplendidGrandPiano(ctx)` and `await piano.load`. smplr keeps them "for compatibility with
pre-1.0 examples", so a later upgrade may drop them. The pin-smplr-version change
(`openspec/changes/archive/2026-12-24-pin-smplr-version/`) left this as a follow-up.

## What Changes

- `_initPiano()` calls `SplendidGrandPiano(audioCtx)` as a function and awaits `piano.ready`.
- The engine loads the smplr module through `engine.loadSmplr`. It defaults to the pinned
  jsDelivr `import()`, and tests replace it, as they already replace `engine.random`. This lets
  `_initPiano()` be tested in Node for the first time.
- New tests cover piano loading:
  - the piano is reported ready only after the instrument's `ready` resolves;
  - a chord played after that sounds on it;
  - a failed load leaves the piano off and reports an error.

  The fake factory is an arrow function, so calling it with `new` makes the tests fail.
- `AGENTS.md` (Piano playback) is updated to match.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Players get the same piano at the same moment, and specs do not name library calls, so
this change sets `skip_specs: true`.

## Impact

- Code: `engine.js` (`_initPiano()` and one constructor field).
- Tests: a new `tests/engine-piano-load.test.mjs`.
- Docs: `AGENTS.md`. The C4 model is unchanged.
- Dependencies: none added. smplr stays pinned at 1.3.0.
- No `CHANGELOG.md` line, because nothing changes for players.
