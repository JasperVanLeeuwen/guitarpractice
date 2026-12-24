# Tasks

## 1. Engine: switch a failed piano off, and let it load again

- [x] 1.1 In `tests/engine-piano-load.test.mjs`, add a test where `ready` rejects after
  `setPianoEnabled(true)`. Check that afterwards `state.pianoEnabled` is `false`, and that a `state`
  event with `pianoEnabled: false` was emitted before the error `pianoStatus`. Run `node --test` and
  check that it fails because `pianoEnabled` is still `true`.
- [x] 1.2 Add a test for a retry. The first `ready` rejects. Then `setPianoEnabled(true)` again, with
  a fake whose second instrument's `ready` resolves. Check that:
  - the factory was called twice;
  - `pianoStatus` went loading → error → loading → ready;
  - `pianoReady` is `true`, and a chord played after that reaches the second instrument's `start()`.

  Also add a test where `loadSmplr` itself rejects once and then succeeds, with the same checks.
  Run `node --test` and check that the sample-failure retry fails because the factory is called only
  once. The import-failure retry may already pass; note it in the test's comment.
- [x] 1.3 In `_initPiano()`'s failure branch in `engine.js`, set `this.piano = null`, then
  `state.pianoEnabled = false`, emit `state`, and only then emit the error `pianoStatus` (design:
  "The engine switches the piano off on failure", "A failed load leaves nothing behind"). Verify
  that `node --test` passes in full, including the three existing piano-load tests unchanged.

## 2. View: the status line and a toggle that follows the engine

- [x] 2.1 In `index.html`, make the `state` listener set the Piano toggle's `on` class from
  `s.pianoEnabled` (`data-on="1"` on when true, `data-on="0"` otherwise), the way it does for the
  Form and Key chips. Verify in a browser that clicking off/on still works and that the toggle
  follows `engine.setPianoEnabled(false)` called from the console.
- [x] 2.2 Add the status line from the design ("One status line under the Piano row"): the
  `<p id="rb-piano-note" class="piano-note" role="status" aria-live="polite">` after the Piano
  `toggle-line` (always present and empty when there is nothing to say; the `hidden` attribute
  planned first was dropped, see the design), its `.piano-note` / `.piano-note.failed` styles
  (italic Cormorant Garamond, 13 px, right-aligned, `--ink-soft`, `--stamp` when failed), and an
  `engine.on('pianoStatus', …)` listener that sets its text and `failed` from the table in the
  design. Check at both the desktop and the narrow (phone) layout that the line fits under the
  toggle and that the controls don't shift while it is empty.

  Done 2026-12-24 in headless Chrome at 1280×800 and 390×844 (see 3.1 for the method). Empty, the
  line is 0 px high and the space between the Piano and Show rows equals the stack's gap (8 px and
  6 px), as before the change. With the failure text, the line is right-aligned to the toggle's
  edge, wraps to two lines at 1280 px and fits on one at 390 px, and nothing overflows sideways.
- [x] 2.3 Update the docs for the view's new listener:
  - `AGENTS.md` (outside the managed block): drop "which the view does not use" from the event
    list, and say in the View section that the view shows `pianoStatus` under the Piano toggle.
  - `README.md` Piano bullet: say that a short message shows while the samples load, and that if
    they can't load, the piano switches back off and says so.
  - `docs/architecture/c4-components-practice-page.md`, using the `c4-architecture` skill: change
    the `engine` → `view` relationship to "Emits state, beat, chord, piano status", and replace the
    last note ("the view does not listen for it") with what the view shows.

  Verify with `git diff` that the managed block in `AGENTS.md` is untouched and that the Mermaid
  diagram still renders (for example in VS Code's Markdown preview).

  Done 2026-12-24: `git diff -- AGENTS.md` has no `agent-toolkit:` marker lines. The component
  diagram rendered with Mermaid 11 in headless Chrome with no error, showing the new label.
- [x] 2.4 Create `CHANGELOG.md` with a `## Unreleased` section and the line: the piano now says when
  it is loading, and when it can't load it switches back off and tells the player to check the
  connection. No migration notes. Verify that the file exists with that section.

## 3. Verification in a browser

- [x] 3.1 Serve the worktree over HTTP and open it in Chrome with DevTools "Disable cache" on
  (design: Risks). Check each scenario in `specs/piano-playback/spec.md` and record the results
  here:
  - first switch-on: *loading piano…* shows, then disappears, and chords play on the piano;
  - Play with the piano on but not loaded: the line shows while the practice runs;
  - switching off and on after a load: no line;
  - offline (DevTools Network "Offline") on a fresh load: the failure line in `--stamp`, the toggle
    shows off, and a running practice keeps its chords and click;
  - retry after the library failed: back online, switch on → loading, then ready, and the next
    chord sounds. If the browser refuses to import again, stop and bring it to the owner (design:
    Risks);
  - retry after the samples failed: block only the sample host with request blocking, switch on,
    unblock, switch on again → the piano loads.

  Done 2026-12-24 with headless Chrome over DevTools (a CDP script driven from Node 24, no new
  dependencies), the worktree served by `py -m http.server` on 127.0.0.1, a fresh profile, and the
  cache disabled. Offline was DevTools' network emulation; the sample host was blocked with
  `Network.setBlockedURLs`. An init script counted `AudioBufferSourceNode` starts (piano voices)
  and logged every change to the line. Nobody listened; this checks the signal. Results:
  - First switch-on: the line read *loading piano…* (`--ink-soft`, toggle on), then emptied. After
    Play, 4 voices started (Dm7). No console messages.
  - Off and on again after a load: no change to the line.
  - Play pressed while loading: the line showed *loading piano…* with the practice running, then
    emptied, and the piano joined with 4 voices at a chord change. The app keeps no settings
    between visits and a failure switches the piano off, so Play can only start a load as the
    first step of a switch-on; this is the case that remains.
  - Offline, practice running: the smplr import failed (`ERR_INTERNET_DISCONNECTED`), the line
    showed the failure text in `--stamp` (rgb 154, 53, 32), the toggle showed off, and the practice
    kept running (STOP shown, Dm7 current, 1.5 s later still running). One `Piano failed to load`
    warning in the console, as before.
  - Retry after the library failed, back online, same page: *loading piano…*, then empty, and 4
    voices at the next chord. Chrome retries a failed `import()`, so the design's risk did not
    happen here.
  - Retry after the samples failed: with 226 sample requests blocked, smplr's `ready` rejected
    (`TypeError: Failed to fetch`), and the line and toggle showed the failure. Unblocked and
    switched on again, the piano loaded and played 4 voices.
- [x] 3.2 Repeat the offline and library-retry checks of 3.1 in Firefox, and record the results here.

  Done 2026-12-24 in headless Firefox 158 over WebDriver BiDi (Node 24, no new dependencies), a
  fresh profile, cache bypassed, offline with `emulation.setNetworkConditions`. Results:
  - First switch-on: *loading piano…*, then empty, and 4 voices after Play.
  - Offline, practice running: the import failed (CORS request did not succeed, as Firefox reports
    a network failure), the failure line showed in `--stamp`, the toggle showed off, and the
    practice kept running with Dm7 current.
  - Retry after the library failed, back online, same page: *loading piano…*, then empty, and 4
    voices at the next chord. Firefox retries a failed `import()` too.
- [x] 3.3 Check with a screen reader or the accessibility tree (Chrome DevTools, Accessibility pane)
  that the line is a live `status` region. Record the result here.

  Done 2026-12-24 with `Accessibility.getFullAXTree` in the 3.1 setup, at 1280 and 390 px: one
  node with role `status`, `live: polite`, not ignored, both when the line is empty and when it
  shows the failure. The first run, with the planned `hidden` attribute, found no `status` node
  while the line was hidden; that led to keeping the line in the page (see the design). No screen
  reader was run.
- [x] 3.4 Run `node --test`, `openspec validate show-piano-loading --strict`, and
  `py <toolkit>/agent-toolkit.py check`. Verify that all three pass, and record their output here.

  Done 2026-12-24:
  - `node --test`: tests 53, pass 53, fail 0.
  - `openspec validate show-piano-loading --strict`: `Change 'show-piano-loading' is valid`.
  - `py ~/agent-toolkit-v0.5.1/agent-toolkit.py check`: `check: ok: agent-toolkit v0.5.1 (4457e75),
    18 generated files and the AGENTS.md block match`, exit 0.

## 4. Review fixes

- [x] 4.1 Fix the review's nits: disconnect the failed instrument before dropping it (test
  "a piano whose samples failed is disconnected from the audio output", seen failing first); reword
  the spec's Play scenario to "Pressing Play while the piano is loading" and the proposal to match;
  "tries again" in `CHANGELOG.md`; move the engine's failure handling to `AGENTS.md` Piano playback.
  Verify that `node --test` and `openspec validate show-piano-loading --strict` pass.

  Done 2026-12-24: tests 54, pass 54; the change is valid.
- [x] 4.2 Retry a failed import at a fresh address (design: "A retry after a failed import asks for
  a fresh address"): `SMPLR_URL` written once, `loadSmplr(url)`, `?retry=n` after `n` failed imports,
  and the module kept so a sample retry does not import again. Tests first: "a retry after the
  library failed imports the same pinned version at a fresh address" and "a retry after the samples
  failed reuses the library already loaded". Update `AGENTS.md` Piano playback. Verify with
  `node --test`, including `engine-dependencies.test.mjs`.

  Done 2026-12-24: both new tests failed first (`loadSmplr` was called with no URL), then passed;
  tests 56, pass 56, fail 0.
- [x] 4.3 Repeat the 3.1 checks in Chrome and the 3.2 checks in Firefox, and verify that the retry
  after a failed library download requests `smplr@1.3.0/+esm?retry=1` and plays.

  Done 2026-12-24 with the same scripts. Chrome: every 3.1 scenario gave the same result as before;
  the requests were `…/+esm` (failed offline) then `…/+esm?retry=1`, and the next chord played 4
  voices. Firefox: same results as 3.2; the page's resources were `…/+esm` and `…/+esm?retry=1`, and
  4 voices played. Safari was not checked.
- [x] 4.4 Record the accepted layout shift in the design's Risks. Verify that the design names it.

  Done 2026-12-24: "The line moves the controls below it on desktop", accepted by the owner.
- [x] 4.5 Run `node --test`, `openspec validate show-piano-loading --strict` and
  `py <toolkit>/agent-toolkit.py check`, and record their output here.

  Done 2026-12-24: tests 56, pass 56, fail 0; `Change 'show-piano-loading' is valid`;
  `check: ok: agent-toolkit v0.5.1 (4457e75), 18 generated files and the AGENTS.md block match`.

## Workflow follow-up

- Get a review (`reviewer` role) and fix the blocking findings.
- Stop for the owner's approval before archiving, merging or pushing.
