# Tasks

## 1. Pin the smplr import

- [x] 1.1 Add `tests/engine-dependencies.test.mjs`. It asserts that `engine.js` has at least one
  `https://cdn.jsdelivr.net/npm/` URL and that every such URL names `<package>@<major>.<minor>.<patch>`.
  Verify by running `node --test` and checking that the new test fails, with a message naming the
  unpinned `smplr/+esm` URL.
- [x] 1.2 In `engine.js` `_initPiano()`, change the import to `https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm`.
  Verify that `node --test` passes in full, including the new test.
- [x] 1.3 Update the docs. In `README.md` Technical notes, name smplr 1.3.0, pinned in the import
  URL, and its license (MIT). In `AGENTS.md` Piano playback (outside the managed block), say the
  import is pinned to an exact version, and that an upgrade changes the URL, re-checks `start()`,
  `stop()` and the stop functions `start()` returns, and checks the piano in a browser. Verify with
  `git diff` that the managed block is untouched, and that `python <toolkit>/agent-toolkit.py check` exits 0.

## 2. Verification

- [x] 2.1 Serve the worktree over HTTP and open `index.html` in a browser. Switch the piano on and
  press Play. Verify each of these:
  - the network request goes to `smplr@1.3.0/+esm`;
  - no `Piano failed to load` warning appears;
  - chords sound and change on the downbeat;
  - Stop silences the chord.

  Done 2026-12-24 with headless Chrome over DevTools, the worktree served by `py -m http.server`
  on 127.0.0.1. An init script tapped every connection to `destination` into an analyser and
  counted sample voices; nobody listened, so this checks the signal, not the sound. Results:
  - `GET https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm` returned 200 with `X-JSD-Version: 1.3.0`,
    and the samples loaded from `smpldsnds.github.io`.
  - There were no console messages and no exceptions.
  - After Play, Dm7 → G7 → Cmaj7 changed about every 5.75 s (2 bars per chord). Four voices started
    per chord, and the peak level was 0.23–0.29.
  - At Stop, the chord showed "–" and four voice `stop()` calls were made. The level was 0.009 at
    100 ms and 0 from 600 ms on.
- [x] 2.2 Run `openspec validate pin-smplr-version` and verify that it reports the change as valid.

## Workflow follow-up

- Get a review (`reviewer` role) and fix the blocking findings.
- Stop for the owner's approval before archiving, merging or pushing.
- Archive the change on the branch, then merge when the owner asks.
- Follow-up change, not part of this one: call `SplendidGrandPiano(ctx)` and await `.ready`, in place
  of the deprecated `new SplendidGrandPiano(ctx)` and `.load`.
