# Tasks

Browser checks assume the app is served with `npx serve .` from the worktree, on a port no other checkout uses (for example `npx serve . -l 3001`). DevTools → Application → Service workers → "Update on reload" stays on, except in group 6, which tests the service worker itself.

"Fast setup" means 200 BPM, 3/4, 1 bar per chord, ii–V–I in C: every downbeat is a chord change and a beat lasts 300 ms.

Engine tests use Node's built-in runner: `node --test` from the repo root.

## 1. Engine imports without a browser

- [x] 1.1 In `tests/engine-stop.test.mjs`, replace the `globalThis.window` stub with `globalThis.AudioContext = FakeAudioContext`. Then run `node --test` and verify it fails at import, because `engine.js` still reads `window`.
- [x] 1.2 In `engine.js`, remove the module-level `AudioCtxCtor`. Instead, `_ensureAudio()` resolves `globalThis.AudioContext ?? globalThis.webkitAudioContext` when it creates the context (design §6). Also replace the stale header comment about "multiple variants". Verify that `node --test` passes all 3 existing tests.
- [x] 1.3 Move `FakeAudioContext` and the `fastEngine` setup into `tests/helpers.mjs`, so the new test files share them. The file name must not match `*.test.mjs`. Give the fake `destination`, `createOscillator()` and `createGain()`; each returns a recorder with `connect`, `disconnect`, `frequency.value`, `gain.setValueAtTime`, `gain.exponentialRampToValueAtTime`, `start`, `stop` and `onended`. Verify that `node --test` still passes and runs no helper file as a test.

## 2. One source for the next chord and the piano notes

- [x] 2.1 Write `tests/engine-progression.test.mjs`. Before changing `engine.js`, verify that the cases for the new `roots`/`qualities` fields and for `_playChord(root, quality)` fail. The cases:
  - `buildProgression('ii-V-I', 0)` gives the chords `Dm7 G7 Cmaj7`, the degrees `ii V I`, the roots `[2, 7, 0]` and the qualities `['m7', '7', 'maj7']`.
  - `buildProgression('i-VI-III-VII', 9)` wraps the pitch class correctly: roots `[9, 5, 0, 7]`, chords `Am F C G`.
  - Every quality used in `PROGRESSION_TYPES` has an entry in the chord-interval table. Expose the table to the test by exporting it as `CHORD_INTERVALS`.
  - Stepping a running engine through two full cycles: before each chord change, `peekUpcoming().chord` equals the chord that the change then produces.
  - `_playChord(2, 'm7')` starts MIDI notes `50 53 57 60`.
- [x] 2.2 Implement design §4 and §5:
  - add `roots` and `qualities` to `buildProgression()`;
  - add `_nextChordPosition()`, used by both `peekUpcoming()` and `_advanceChord()`, and drop the "keep in sync" comments;
  - change `_playChord` to take `(root, quality)` with no regex or major fallback, and `_transitionToNextChord()` to pass them.

  Verify that `node --test` passes, including the Stop tests and their `DM7`/`G7` note assertions.
- [x] 2.3 In CLAUDE.md, update the engine section: the "Piano playback" paragraph (no chord-name parsing; root and quality come from `buildProgression()`) and the "Chord advancement" paragraph (one shared helper, not two functions kept in sync). Then verify that `grep -n "parses the chord name\|keep the two in sync" CLAUDE.md` finds nothing.

## 3. Bars / chord and Time changed while playing

- [x] 3.1 Write `tests/engine-midplay.test.mjs`, driving the fake clock the way `engine-stop.test.mjs` does. Verify that every case fails against the current code except the 4→1 case and the guard, which already pass. The cases come from scenarios in `specs/practice-session`:
  - 2→4 bars during Dm7's 2nd bar: G7 comes after Dm7's 4th bar.
  - 4→1 bars during Dm7's 2nd bar: G7 comes on the next downbeat. Today's counter reset gives the same result, so this case passes before the fix.
  - 4→3 bars during Dm7's 2nd bar: G7 comes after Dm7's 3rd bar. This is the "fewer bars" direction that fails today.
  - 4/4→3/4 on beat 2 at 1 bar per chord: the next beat numbers are `2, 0`, with G7 on that `0`.
  - 3/4→4/4 on beat 2: the next beat numbers are `2, 3, 0`.
  - No beat number ever equals or exceeds the time signature in force when that beat was queued.
- [x] 3.2 Implement design §1 and §2:
  - `measureCount` now counts bars on the current chord; it resets on a chord change and `setMeasuresPerChord()` no longer touches it;
  - the beat wraps with `>=` in `_scheduler()`, and `setBeatsPerMeasure()` no longer resets `currentBeat`.

  Verify that `node --test` passes, including the Stop-then-Play assertion `measureCount === 1`.
- [x] 3.3 Browser check at 80 BPM, 4/4, 2 bars per chord, with the click on:
  - in Dm7's 2nd bar, switch to 4 bars per chord: Dm7 holds for 2 more bars;
  - switch Time to 3/4 mid-bar: the pulse shows 3 dots, the accented click lands on the next downbeat, and the chord does not change early.

  Then add a line to README's "Playing" list saying that Bars / chord and Time can be changed while playing without losing your place, and verify that the README states it.

## 4. Stop silences the sound

- [x] 4.1 Add these cases to `tests/engine-stop.test.mjs` and verify that both fail against the current code:
  - after `stop()`, every click gain node that `_scheduleClick()` created and that has not yet ended has been disconnected (click on, Stop just after a beat is queued);
  - `stop()` calls `piano.stop()` once when a piano is loaded, and does not throw when none is.
- [x] 4.2 Implement design §3: track the click gain nodes in a `Set` that the `onended` handler prunes; in `stop()`, disconnect them, clear the set and call `this.piano?.stop()`. Verify that `node --test` passes.
- [x] 4.3 Browser check with the piano on at 60 BPM, 2 bars per chord:
  - press Stop just after a chord starts: the piano falls silent at once;
  - with the click on in fast setup, press Stop just before a beat: no click follows.

  If smplr has no `stop()`, switch to the fallback in design §3, repeat this check, and update test 4.1 to match. Then change README's Play / Stop line to say that the piano and click go silent at Stop, and verify that the README states it.

## 5. Staff keeps the current bar

- [x] 5.1 In `index.html`, track the form and key the staff was built for, and call `rebuildStaff()` from the `state` handler only when either has changed (design §7). Browser check, with ii–V–I in C running and G7 current:
  - type a new tempo, toggle Click, toggle Piano, change Time, change Bars / chord and toggle Show: bar 2 stays highlighted throughout and the counter reads `bar 2/3`;
  - select key F: the staff shows the chords in F, no bar is highlighted, and bar 1 lights up at the next chord change;
  - press Stop: the highlight clears.

## 6. Installed app updates itself

- [x] 6.1 In `sw.js`, replace the fetch handler with network-first for same-origin GET requests: fetch with `cache: 'no-cache'`, store an `ok` response in `CACHE`, and fall back to `caches.match`. Leave cross-origin requests alone. Bump `CACHE` to `chord-practice-v6` (design §8). Browser check, with "Update on reload" off:
  - load the page, edit some visible text in the served `index.html` (for example the "next →" label), and reload once: the edit shows;
  - DevTools → Network → Offline, reload: the edited page loads, and Play runs with the click;
  - Cache Storage shows only `chord-practice-v6`.

  Revert the test edit afterwards.
- [x] 6.2 Update the docs:
  - CLAUDE.md's PWA paragraph: network-first for same-origin files; bump `CACHE` when `ASSETS` changes, not for every content change;
  - README's "Running it" offline paragraph: the installed app picks up new versions when opened online.

  Verify that `grep -n "Bump .CACHE. whenever" CLAUDE.md` finds nothing.

## 7. Remove the old version

- [x] 7.1 Delete `app.js` and `styles.css` with `git rm`. Remove them from README's file list, and remove the sentence about them in CLAUDE.md's Architecture section. Verify that `git grep -n "app\.js\|styles\.css" -- . ':!openspec/changes/archive'` finds only this change's own artifacts, and that the page still loads with no 404 in the Network tab.

## 8. Integration

- [x] 8.1 Run `node --test` and verify that every test file passes. Then run `openspec validate fix-tech-debt --strict` and verify that the change is valid.
- [x] 8.2 Do a full browser regression pass at 80 BPM 4/4 2 bars per chord and in fast setup, with the click and the piano on:
  - the chord changes;
  - the upcoming chord, the Show toggle, key and form changes while running, and Roll the dice work;
  - Stop shows "–" with Dm7 upcoming;
  - a quick Stop → Play starts on Dm7.

  Verify that every `chord-display` and `practice-session` scenario holds, and that the console shows no errors.

## 9. Code review fixes

These come from the `superpowers:requesting-code-review` pass. The reviewer's issue 5, a network timeout in `sw.js`, is left for a separate change.

- [x] 9.1 The piano holds each chord until the next change (review issue 1). Today the note length is fixed when the chord starts, so raising Bars / chord or lowering the tempo mid-chord lets the piano go silent before the change, and lowering it lets the old chord ring over the new one.
  - First add engine tests to `tests/engine-stop.test.mjs` and verify that they fail: chord notes are started with no fixed end; the previous chord's notes are released exactly at the next chord change, after a mid-chord switch from 1 to 4 bars per chord, and not before it.
  - Then, in `engine.js`, keep the stop functions that `piano.start()` returns for the sounding chord, release them in `_transitionToNextChord()` before the next chord starts, and drop the `duration`. `stop()` keeps calling `piano.stop()`.
  - Verify that `node --test` passes. In the browser, at 200 BPM 3/4 1 bar per chord with the piano on, switch to 4 bars on Dm7's downbeat: the piano keeps sounding Dm7 until G7 starts. Update CLAUDE.md's "Piano playback" paragraph.
- [x] 9.2 In `tests/engine-stop.test.mjs`, the "Stop with no piano loaded" test switches the piano off, so it no longer tries to load smplr from the CDN (review issue 2). Verify that `node --test` prints no `Piano failed to load` warning.
- [x] 9.3 The `beat` event reports the time signature in force when that beat was queued (review issue 4). First extend the guard test in `tests/engine-midplay.test.mjs` to change Time while a beat is already queued ahead, and verify that it fails. Then pass the queue-time `beatsPerMeasure` from `_scheduler()` through to `_onBeatVisual()`, and verify that `node --test` passes.
- [x] 9.4 `playBeat()` in `tests/engine-midplay.test.mjs` waits until the scheduler has actually queued the beat, so a missed timer tick on a slow machine fails clearly instead of as a confusing diff (review issue 7). Verify that `node --test` passes three runs in a row.
- [x] 9.5 In `sw.js`, the install step precaches `ASSETS` with `cache: 'reload'`, so it never stores a copy from the browser's HTTP cache (review issue 6). Verify in the browser with the service worker on: after a fresh install, Cache Storage `chord-practice-v6` holds all five `ASSETS` and its `engine.js` matches the served file.
- [x] 9.6 In design.md's Risks, record the lookahead limit (review issue 3): a Time change in the last ~0.1 s before a beat applies one beat later, because that beat is already queued; it cannot shift chord timing. Verify that `openspec validate fix-tech-debt --strict` passes.

## 10. C4 model

The C4 rules came in with `main`'s commit `975009e`; see design.md "C4 model".

- [x] 10.1 Using the `c4-architecture` skill, update `docs/architecture/c4-containers.md` and `docs/architecture/c4-components-practice-page.md` as design.md "C4 model" describes, and leave `c4-context.md` unchanged. Verify that all three diagrams parse and render with Mermaid 11, and that `grep -n "app\.js\|styles\.css\|cache first\|one chord window\|must return the chord" docs/architecture/*.md` finds nothing.
- [x] 10.2 Check every statement in the updated diagrams and notes against `engine.js`, `sw.js` and `index.html`: each element, relationship label and note describes the code as it is. Verify by listing each claim with the line that backs it.

## Workflow follow-up

- Run `superpowers:requesting-code-review` and resolve findings before archiving.
- Check that `docs/architecture/` still matches the code before archiving (project rule).
- Archive the change. This creates `openspec/specs/installed-app/spec.md` and merges the deltas into `practice-session` and `chord-display`.
