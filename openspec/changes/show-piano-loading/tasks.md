# Tasks

## 1. Engine: switch a failed piano off, and let it load again

- [ ] 1.1 In `tests/engine-piano-load.test.mjs`, add a test where `ready` rejects after
  `setPianoEnabled(true)`. Check that afterwards `state.pianoEnabled` is `false`, and that a `state`
  event with `pianoEnabled: false` was emitted before the error `pianoStatus`. Run `node --test` and
  check that it fails because `pianoEnabled` is still `true`.
- [ ] 1.2 Add a test for a retry. The first `ready` rejects. Then `setPianoEnabled(true)` again, with
  a fake whose second instrument's `ready` resolves. Check that:
  - the factory was called twice;
  - `pianoStatus` went loading → error → loading → ready;
  - `pianoReady` is `true`, and a chord played after that reaches the second instrument's `start()`.

  Also add a test where `loadSmplr` itself rejects once and then succeeds, with the same checks.
  Run `node --test` and check that the sample-failure retry fails because the factory is called only
  once. The import-failure retry may already pass; note it in the test's comment.
- [ ] 1.3 In `_initPiano()`'s failure branch in `engine.js`, set `this.piano = null`, then
  `state.pianoEnabled = false`, emit `state`, and only then emit the error `pianoStatus` (design:
  "The engine switches the piano off on failure", "A failed load leaves nothing behind"). Verify
  that `node --test` passes in full, including the three existing piano-load tests unchanged.

## 2. View: the status line and a toggle that follows the engine

- [ ] 2.1 In `index.html`, make the `state` listener set the Piano toggle's `on` class from
  `s.pianoEnabled` (`data-on="1"` on when true, `data-on="0"` otherwise), the way it does for the
  Form and Key chips. Verify in a browser that clicking off/on still works and that the toggle
  follows `engine.setPianoEnabled(false)` called from the console.
- [ ] 2.2 Add the status line from the design ("One status line under the Piano row"): the
  `<p id="rb-piano-note" class="piano-note" role="status" aria-live="polite" hidden>` after the
  Piano `toggle-line`, its `.piano-note` / `.piano-note.failed` styles (italic Cormorant Garamond,
  about 13 px, right-aligned, `--ink-soft`, `--stamp` when failed), and an `engine.on('pianoStatus', …)`
  listener that sets its text, `hidden` and `failed` from the table in the design. Check at both
  the desktop and the narrow (phone) layout that the line fits under the toggle and that the
  controls don't shift while it is hidden.
- [ ] 2.3 Update the docs for the view's new listener:
  - `AGENTS.md` (outside the managed block): drop "which the view does not use" from the event
    list, and say in the View section that the view shows `pianoStatus` under the Piano toggle.
  - `README.md` Piano bullet: say that a short message shows while the samples load, and that if
    they can't load, the piano switches back off and says so.
  - `docs/architecture/c4-components-practice-page.md`, using the `c4-architecture` skill: change
    the `engine` → `view` relationship to "Emits state, beat, chord, piano status", and replace the
    last note ("the view does not listen for it") with what the view shows.

  Verify with `git diff` that the managed block in `AGENTS.md` is untouched and that the Mermaid
  diagram still renders (for example in VS Code's Markdown preview).
- [ ] 2.4 Create `CHANGELOG.md` with a `## Unreleased` section and the line: the piano now says when
  it is loading, and when it can't load it switches back off and tells the player to check the
  connection. No migration notes. Verify that the file exists with that section.

## 3. Verification in a browser

- [ ] 3.1 Serve the worktree over HTTP and open it in Chrome with DevTools "Disable cache" on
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
- [ ] 3.2 Repeat the offline and library-retry checks of 3.1 in Firefox, and record the results here.
- [ ] 3.3 Check with a screen reader or the accessibility tree (Chrome DevTools, Accessibility pane)
  that the line is a live `status` region. Record the result here.
- [ ] 3.4 Run `node --test`, `openspec validate show-piano-loading --strict`, and
  `py <toolkit>/agent-toolkit.py check`. Verify that all three pass, and record their output here.

## Workflow follow-up

- Get a review (`reviewer` role) and fix the blocking findings.
- Stop for the owner's approval before archiving, merging or pushing.
