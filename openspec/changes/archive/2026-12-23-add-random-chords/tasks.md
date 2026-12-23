# Tasks

Work in the worktree `.claude/worktrees/add-random-chords` (branch `worktree-add-random-chords`). Engine tasks are test-first: add the test to `tests/engine-random.test.mjs` (same `FakeAudioContext` harness as `tests/engine-stop.test.mjs`), see it fail, then implement, and finish with `node --test` all green. Browser checks assume the app is served with `npx serve .` and opened over HTTP, with DevTools "Update on reload" on for the service worker.

## 1. Engine: pool and pick (pure functions)

- [x] 1.1 Export `RANDOM_FORM_ID`, `DIATONIC_CHORDS` (design.md §1 table, in staff order) and `buildRandomPool(keyIndex, qualities)` from `engine.js`. Verify with tests: C with `['', 'm', '7']` gives chords `C Dm Em F G G7 Am` and degrees `I ii iii IV V V7 vi`; F with `['maj7', 'm7']` gives `Fmaj7 Gm7 Am7 Bbmaj7 Dm7`; for all 12 keys with `['']` the chords are I/IV/V spelled from `NOTES` (e.g. F#: `F# B C#`); `name` is `'Random'`, `random` is `true`.
- [x] 1.2 Export `pickRandomChord(pool, exclude, rand)`. Verify with tests: with `rand` stubbed to each of `0`, `0.5`, `0.999` it never returns `exclude` when the pool has 2+ chords, and every non-excluded chord can come out; a one-chord pool returns that chord even when it equals `exclude`; `exclude = null` can return any chord.

## 2. Engine: Random mode in `ChordEngine`

- [x] 2.1 Add `state.randomQualities` (default `['', 'm', '7']`), `toggleRandomQuality(q)` and `selectedProgression()` (design.md §1–2). Verify with tests: toggling `maj7` adds it and toggling `''` removes it; toggling off the last remaining quality leaves it on and still emits `state`; `selectedProgression()` returns the pool in Random mode and `buildProgression(...)` otherwise.
- [x] 2.2 Add `this.random`, `_randomNext`, `_lastChord` / `currentChord`, `playedCount`; give `peekUpcoming()` and `_advanceChord()` their Random branch, and clear `_randomNext` in `selectProgression()`, `toggleRandomQuality()` and `stop()` (not `start()`) per design.md §3–4. Add "keep in sync" comments to both methods. Verify with tests that drive `_transitionToNextChord()` directly with `random` stubbed: repeated `peekUpcoming()` calls return the same chord; over 50 changes each played chord (event `chord` and piano notes) equals the `peekUpcoming()` result just before it, and no two consecutive chords are equal; with only `'7'` on, every change is `G7`; the `chord` event carries `count` 1, 2, 3, … and `progression.random === true`.
- [x] 2.3 Fix `selectProgression()` for `'random'` while running (use `selectedProgression()`, design.md §4). Verify with tests: running ii–V–I in C at Dm7, selecting Random emits `chord: null` with the pool, and the next change plays the chord `peekUpcoming()` showed; in Random mode while running, selecting key G, or toggling a quality, redraws `peekUpcoming()` from the new pool, and the next change plays it.
- [x] 2.4 Stop/Play in Random mode. Verify with a real-scheduler test modelled on "Stop then Play at once" in `engine-stop.test.mjs` (200 BPM, 3/4, 1 bar per chord, piano stub): after Stop, read `peekUpcoming()`; after an immediate Play, the first chord event and piano notes are that chord, and nothing from the old run fires. Also confirm the existing `engine-stop` tests still pass unchanged.
- [x] 2.5 Update the `engine.js` section of `CLAUDE.md`: the new exports, Random mode as form id `'random'`, and the pre-drawn upcoming chord shared by `peekUpcoming()`/`_advanceChord()`. Verify by reading the section against the final `engine.js`.

## 3. View: Random chip, Chords row, staff and counter

- [x] 3.1 Add the "Random" chip after the fixed forms in `buildChooser()` and switch `rebuildStaff()` to `engine.selectedProgression()`. Verify in the browser: selecting Random highlights only that chip, the staff shows `C Dm Em F G G7 Am` with degrees, the meta row reads "Random · in C", no console errors; selecting I–IV–V returns to the fixed form; "Roll the dice" from Random selects a fixed form.
- [x] 3.2 Add the Chords row (`#rb-quality-row`: maj, min, 7, maj7, m7) to the footer chooser, hidden unless Random is selected, chips synced from `state.randomQualities`, clicks calling `toggleRandomQuality()`. Style it like the Key row, and check the ≤ 720px layout. Verify in the browser at 1280px and 380px: the row appears only in Random mode, defaults to maj/min/7 on, the last on chip cannot be switched off, and the staff and upcoming chord update on every toggle.
- [x] 3.3 Counter and staff highlight: show `chord N` from the event's `count` in Random mode, and make `rebuildStaff()` re-apply `current` to the bar matching `engine.currentChord` while running (design.md §5). Verify in the browser: in Random mode the counter counts 1, 2, 3, …; the highlighted bar follows the current chord and survives a quality toggle and a BPM change; for ii–V–I the counter still shows "bar n/3", and the highlight now also survives a BPM change.
- [x] 3.4 Spec walk-through in the browser at 1 bar per chord with piano on: every `random-chords` scenario, plus "Random selected while playing" and "Random mode stopped" (`chord-display`). The upcoming chord always matches the chord that is played and shown next, the same chord never comes twice in a row, degree mode shows `V7`/`V` distinctly, and the existing fixed-form behaviour is unchanged.
- [x] 3.5 Update `README.md`: Random under Progressions (diatonic to the key, the Chords row and its defaults, no repeats, "Roll the dice" still picks a fixed form) and the counter/staff behaviour under Chord display. Verify by reading it against the running app.

## 4. Release

- [x] 4.1 Bump `CACHE` in `sw.js` from `chord-practice-v5` to `chord-practice-v6`. Verify in DevTools → Application → Cache Storage after a reload: only `chord-practice-v6` exists, and it holds the new `index.html` and `engine.js`.
- [x] 4.2 Integration pass with click and piano on at 200 BPM in 3/4, 1 bar per chord: switch between Random and fixed forms, change keys and qualities, and Stop/Play quickly, both while running and while stopped. Verify there are no console errors, audio timing is unchanged, and `node --test` passes.

## 5. Code review fixes

- [x] 5.1 Tapping the last chord type is a no-op: `toggleRandomQuality()` clears the drawn chord only when the set changes. Verify with the engine test "tapping the last quality leaves the upcoming chord as it is" (minor only, Dm upcoming, tap minor: still Dm).
- [x] 5.2 The staff highlight follows the playing chord by name in the `chord` handler, not by position, so a quality toggle followed by a Show toggle while running cannot highlight a different bar. Verify in the browser at 40 BPM, 1 bar per chord: after toggling maj7 on, 7 off, m7 on or min off mid-chord and then switching Show to degrees, the playing chord's bar is highlighted, or no bar if its quality was switched off.

## Workflow follow-up

- Run `superpowers:requesting-code-review` and resolve the findings before archiving.
- Archive the change (`openspec-archive-change`); this creates `openspec/specs/random-chords/spec.md` and applies the `chord-display` and `practice-session` deltas.
- Merge or open a PR from `worktree-add-random-chords` with `superpowers:finishing-a-development-branch`.
