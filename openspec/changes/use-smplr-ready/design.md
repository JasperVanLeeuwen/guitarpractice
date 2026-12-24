# Design

## Context

See proposal.md for why. In the smplr 1.3.0 bundle (`https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm`):

- **The factory.** `SplendidGrandPiano` is built by `Instrument(plugin)`. It is a plain function
  that creates the instance, sets its `ready` promise from the plugin's sample loading, and
  returns the instance. Called with `new`, it returns the same object, because a constructor that
  returns an object yields that object.
- **`load` and `ready`.** `get load(){return this.ready.then(()=>this)}`, so `load` settles exactly
  when `ready` settles, and with the same rejection. The only difference is the value: `load`
  resolves to the instance, `ready` to `undefined`. `_initPiano()` ignores the value.
- **What players get.** The same object, ready at the same moment. Nothing else in the engine uses
  `load`.

## Goals / Non-Goals

**Goals:**

- Use only the non-deprecated smplr 1.3.0 API in `_initPiano()`.
- Cover piano loading with tests that run in Node without the network.

**Non-Goals:**

- Using the `pianoStatus` event in the view, or changing loading feedback for players.
- Upgrading smplr.

## Decisions

1. **`this.piano = mod.SplendidGrandPiano(this.audioCtx); await this.piano.ready;`** Assigning
   before awaiting keeps today's order. While loading, `this.piano` is set and `pianoLoading` is
   true, so a second call returns early, as it does now.
2. **A `loadSmplr` seam on the engine.** The constructor sets
   `this.loadSmplr = () => import('https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm')`, and
   `_initPiano()` awaits `this.loadSmplr()`. This follows the `engine.random` precedent: one
   field, with the same default behaviour, that tests replace. The URL stays a literal in
   `engine.js`, so `tests/engine-dependencies.test.mjs` still checks the pin. Alternatives:
   - A Node module-customization hook that serves a fake for the `https:` URL is heavier, and
     it couples the tests to the URL.
   - Leaving `_initPiano()` untested would break the failing-test-first rule for code that can
     be tested.
3. **The tests use a fake module whose `SplendidGrandPiano` is an arrow function** (which throws
   when called with `new`) and which returns an object with a `ready` promise that the test
   settles and no `load`. The tests run against the current code first and fail for the reasons
   expected:
   - The current code calls the factory with `new`, which throws. The engine catches the error
     and reports a load error, so the "ready after `ready` resolves" test fails on a
     `pianoStatus` with `error: true`.
   - With `new` alone fixed, `await this.piano.load` awaits `undefined` and reports ready at
     once, before `ready` resolves.

   The tests check the behaviour the rest of the engine relies on:
   - `pianoStatus` reports `{ ready: false, loading: true }` first, and `{ ready: true }` only
     once `ready` resolves;
   - a chord started after that is played on the instance;
   - a rejected `ready` gives `{ error: true }` and leaves `pianoReady` false.
4. **No `CHANGELOG.md` line and no ADR**, for the same reasons as pin-smplr-version: nothing
   changes for players, and following a library's documented API is not a lasting decision.

C4 model unchanged. No container, component, outside service or relationship changes. The
component notes in `docs/architecture/c4-components-practice-page.md` say smplr "is imported the
first time the piano is needed", which stays true.

## Risks / Trade-offs

- [`loadSmplr` is a test seam in production code] → It is one field with the default behaviour,
  like `engine.random`. `AGENTS.md` names it so that it is not mistaken for a feature.
- [The fake drifts from the real smplr API] → The browser check runs against the real 1.3.0
  bundle, and the upgrade steps in `AGENTS.md` already ask for the API to be re-checked. The
  upgrade steps gain `ready`.

## Migration Plan

None. To roll back, revert the commit.
