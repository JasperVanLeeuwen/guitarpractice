# Proposal

## Why

When the player turns the piano on, the toggle says "on" and nothing else happens until the samples
have downloaded, which takes a few seconds on a phone. When the download fails (offline, in the
installed app), the player hears nothing and is never told why. The engine already reports loading,
ready and failure in its `pianoStatus` event, but the page ignores it. `fix-tech-debt` and
`use-smplr-ready` both left this for its own change.

## What Changes

- A short status line under the Piano row says *loading piano…* while the piano loads, whether the
  load started from the Piano toggle or from Play with the piano on. It disappears once the piano is
  ready.
- When loading fails, the line says the piano couldn't load and to check the connection and switch
  it on again, and the Piano toggle flips back to off. The line stays until the next attempt.
- Switching the piano on again after a failure tries to load it again. Today that works only when
  the smplr library failed to download: when the samples failed, the engine keeps the broken
  instrument and never retries.

## Capabilities

### New Capabilities

- `piano-playback`: what the player is told about the piano sound while it loads and when it fails,
  and how a failed piano can be tried again.

### Modified Capabilities

None.

## Impact

- Code: `engine.js` (`_initPiano()`: on failure, drop the broken instrument and switch the piano off);
  `index.html` (the status line, its style, a `pianoStatus` listener, and the Piano toggle following
  `state.pianoEnabled`).
- Tests: `tests/engine-piano-load.test.mjs` gains tests for the toggle flipping off and for a retry
  after a failed sample download.
- Docs: `README.md` (Piano), `AGENTS.md` (the view now uses `pianoStatus`), and the C4 component
  diagram's engine-to-view relationship and note. A new `CHANGELOG.md` with this change's line under
  `## Unreleased`.
- Dependencies: none added. smplr stays pinned at 1.3.0. The service worker's `ASSETS` list is
  unchanged.
