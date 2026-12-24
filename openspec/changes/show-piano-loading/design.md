# Design

## Context

See proposal.md (Why) for the motivation and `specs/piano-playback/spec.md` for the required behaviour.

What the code does today:

- `_initPiano()` in `engine.js` runs when the player switches the piano on (`setPianoEnabled(true)`)
  and when Play starts a run with the piano on (`start()`). It emits `pianoStatus` three ways:
  `{ ready: false, loading: true }` when it starts, `{ ready: true, loading: false }` when the samples
  are in, and `{ ready: false, loading: false, error: true }` when it fails. It returns early when
  `this.piano` is set or a load is under way.
- A load can fail at two points: the `import()` of smplr (`engine.loadSmplr`), or the instrument's
  `ready` (the samples). In the second case `this.piano` is already set when the error arrives, so
  every later `_initPiano()` returns early and the piano can never load in that session.
- On failure, `state.pianoEnabled` stays `true`, so the toggle says "on" with no piano behind it.
- The view's Piano toggle (`bindPair(pianoBar, …)` in `index.html`) sets its own `on` class on click
  and never reads `state.pianoEnabled` back. Nothing listens for `pianoStatus`.

## Goals / Non-Goals

**Goals:**
- The toggle and the engine agree about whether the piano is on, including after a failure.
- The engine decisions (switch off on failure, retry after a failed sample download) are covered by
  Node tests. The view only displays what the engine reports.

**Non-Goals:**
- Loading progress (a percentage or a progress bar). smplr's `ready` reports only done or failed.
- Caching smplr or its samples for offline use (a separate change).
- A timeout on a load that hangs without failing. The loading message stays until the load ends.
- Telling the two failure points apart in the message. Both get the same text.

## Decisions

### The engine switches the piano off on failure

In the failure branch, `_initPiano()` sets `state.pianoEnabled = false` and emits `state` before it
emits the error `pianoStatus`. The view's `state` listener then sets the Piano toggle's `on` class
from `state.pianoEnabled`, as it already does for the Form, Key and chord-type chips.

*Alternative:* the view flips its own toggle back when it sees `error: true`. That leaves
`state.pianoEnabled` true while there is no piano, so the state lies, and the flip can't be tested in
Node. Rejected.

Following `state` also fixes the toggle for any later path that changes `pianoEnabled` without a click.

### A failed load leaves nothing behind

The failure branch also sets `this.piano = null` (and leaves `pianoReady` false), so the next
`setPianoEnabled(true)` or `start()` with the piano on runs `_initPiano()` from the start. `this.piano?.stop()`
in `stop()` already copes with `null`.

### One status line under the Piano row

The status line is a `<p id="rb-piano-note" class="piano-note" role="status" aria-live="polite">`
placed right after the Piano `toggle-line`, inside the `toggle-stack`. A `pianoStatus` listener sets
its text:

| `pianoStatus` | Line |
| --- | --- |
| `loading: true` | *loading piano…* |
| `ready: true` | empty |
| `error: true` | *piano couldn't load — check your connection and switch it on again* |

The line stays in the page and only its text changes. Screen readers do not reliably announce a live
region that is unhidden with its text already in it, so the `hidden` attribute planned first was
dropped during apply. Empty, the line has no height, and a negative top margin equal to the stack's
gap (8 px, 6 px in the narrow layout) cancels the gap it would add, so the controls sit exactly where
they did before this change. `role="status"` makes screen readers announce both messages without
moving focus.

Style: the page's italic serif (`Cormorant Garamond`, italic), 13 px, in `--ink-soft` while loading
and `--stamp` on failure (a `.failed` class), right-aligned under the toggle buttons.

*Alternative:* a toast or banner over the page. That needs dismiss logic, covers the chord, and ties
the message to no setting. Rejected. A *loading* label on the toggle button was too short to hold the
failure text.

### The line reports the load, not the toggle

If the player switches the piano off while it is loading, the load keeps running and the line keeps
saying *loading piano…* until the load ends, because the samples are still downloading. A load that
then succeeds hides the line and leaves the piano off, ready for later. A load that fails shows the
failure line, and the toggle is already off. This is our call: the line always says what is happening
to the download, and the engine's events need no new cases.

### A retry after a failed import asks for a fresh address

Added after review. A browser may keep a failed module fetch in its module map, so that every later
`import()` of the same URL fails at once without a request. Offline, the library is the first thing
to fail, so the retry the spec asks for would then need a page reload. Chrome and Firefox were seen
to retry; Safari could not be checked here (no Safari on Windows), and iPhone home-screen use is the
main case for this change. So:

- The pinned URL is written once, as `SMPLR_URL` in `engine.js`, and `loadSmplr(url)` imports the
  URL it is given.
- After `n` failed imports, the next attempt asks for `SMPLR_URL?retry=n`. jsDelivr serves the same
  file for it (checked: same status, type and size), and the version stays pinned.
- The imported module is kept in `_smplr`, so a retry after a failed *sample* download reuses it
  instead of fetching a second copy under a new address.

*Alternatives:* checking on an iPhone and keeping one URL (the owner preferred a fix that holds in
any browser), or accepting the limit and documenting it.

### No change to the `pianoStatus` payload

The three payloads stay as they are, so the existing tests in `tests/engine-piano-load.test.mjs` keep
passing unchanged.

## Risks / Trade-offs

- [A browser may refuse to retry a failed `import()`.] Some browsers kept a failed module fetch in
  their module map, so a second `import()` of the same URL fails at once without a network request.
  → Retries use a fresh address (see "A retry after a failed import asks for a fresh address").
  Chrome and Firefox were checked; Safari was not.
- [DevTools offline mode can still serve smplr from the HTTP cache, so a check can pass for the wrong
  reason.] → Tick "Disable cache" during the browser check, or block the jsDelivr and sample URLs with
  request blocking.
- [Hanging loads] A load that never settles shows *loading piano…* indefinitely. → Accepted (see
  Non-Goals). smplr's fetches fail on a dropped connection, so this needs a server that accepts and
  never answers.
- [The line moves the controls below it on desktop.] While *loading piano…* shows, the Show row moves
  down one line; the failure text takes two lines at the desktop sidebar width and three at 721–960 px.
  PLAY is pinned to the sidebar's bottom (`margin-top:auto`), so on a tall window it stays put, but on
  a short one (about 700 px high or less) the page grows and its bottom edge is cut off by
  `overflow:hidden`. → Accepted by the owner after review: the movement happens next to the toggle the
  player just tapped, and only while there is something to read.
- [Pressing Play during loading] The practice starts without piano, and the piano joins at the first
  chord change after it is ready. The loading line explains the silence. → No change.

## Migration Plan

None. The app is static. The service worker serves `index.html` and `engine.js` network-first, so an
installed app picks the change up on its next online open. `ASSETS` does not change, so `CACHE` is not
bumped.
