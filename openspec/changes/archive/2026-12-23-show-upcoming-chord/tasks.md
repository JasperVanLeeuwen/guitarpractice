# Tasks

All browser checks assume the app is served with `npx serve .` (or `python -m http.server`) and opened over HTTP, with DevTools "Update on reload" / "Bypass for network" enabled for the service worker while developing.

## 1. Engine: upcoming chord

- [x] 1.1 Add `peekUpcoming()` to `ChordEngine` in `engine.js`, directly next to `_advanceChord()`, returning `{ label, chord, degree, index }` per the table in design.md §1, with a comment that it must stay in sync with `_advanceChord()`. Verify in the served page's DevTools console: `const { ChordEngine } = await import('./engine.js'); const e = new ChordEngine(); e.peekUpcoming()` returns `chord: 'Dm7', degree: 'ii', index: 0, label: 'Dm7'`.
- [x] 1.2 Verify the remaining branches in the same console session. After `e.state.chordsHidden = true`, `label` is `'ii'`; then set it back to `false`. After `const { buildProgression } = await import('./engine.js'); e.state.isRunning = true; e.currentProgression = buildProgression('ii-V-I', 0); e.currentChordIndex = 2`, the result is index 0 (`Dm7`, wrap). With `e.currentChordIndex = 0` it is index 1 (`G7`). With `e.currentChordIndex = -1` it is index 0. Confirm `git diff engine.js` shows no change to timing, scheduler, metronome or piano code.

## 2. View: markup and styles

- [x] 2.1 In `index.html`, wrap `#rb-chord` in a `.chord-row` container and add `#rb-next.next-chord` with `.next-label` ("next →") and `.next-name` children, per design.md §3. Verify the page loads with no console errors and the big chord looks unchanged.
- [x] 2.2 Add the `.chord-row`, `.next-chord`, `.next-label`, `.next-name` and degree-mode (italic) styles, plus the ≤ 960px and ≤ 720px adjustments. Verify in DevTools responsive mode at 1280px, 900px, 700px and 380px widths, with a long name forced into both slots (e.g. set the text to `C#maj7` in the Elements panel): the upcoming chord is smaller and faded, never overflows the page, and wraps below the big chord when there is no room beside it.

## 3. View: rendering behaviour

- [x] 3.1 Add a `renderUpcoming()` helper that reads `engine.peekUpcoming()`, sets `.next-name` text and toggles its degree-mode class, and call it from the `state` handler on every call and once at init, after `rebuildStaff()`. Verify the spec's "Upcoming chord previews the first chord when stopped" scenarios: the initial screen shows `–` with `Dm7` upcoming; selecting I–IV–V in G while stopped shows `G`; switching Show to "degree" while stopped shows `I`.
- [x] 3.2 In the `chord` handler, call `renderUpcoming()` inside the 180 ms swap timeout for `transition: true`, and immediately otherwise, before the `if (!chord) return;` early return (design.md §2). Verify the spec scenarios "First chord of the progression is playing", "Last chord wraps to the first" and "Chord change on the downbeat" at 1 bar per chord: the upcoming chord changes in the same frame as the big chord, never before it.
- [x] 3.3 Verify the remaining spec scenarios while running: switching Show to "degree" updates the upcoming chord immediately; selecting key F during Dm7 shows `Gm7` upcoming while `Dm7` stays current until the next change; "Roll the dice" shows the new progression's first chord immediately; pressing Stop returns to `–` with the selected progression's first chord upcoming.

## 4. Release

- [x] 4.1 Bump `CACHE` in `sw.js` from `chord-practice-v3` to `chord-practice-v4`. Verify in DevTools → Application → Cache Storage, after a reload, that only `chord-practice-v4` exists and that it holds the new `index.html`.
- [x] 4.2 Full pass with click and piano on, at 200 BPM in 3/4 with 1 bar per chord (the shortest chord window), across several progressions: there are no console errors, the upcoming chord always matches the chord that is played next, and audio timing is unchanged.

## 5. Code review fixes

- [x] 5.1 Stopped-state preview ignores a leftover `currentProgression` (design.md §1). Verify: start at 200 BPM, 3/4, 1 bar per chord; stop while a chord-change downbeat is already queued; select I–IV–V in G. The upcoming chord shows `G`, not a chord from the old progression.
- [x] 5.2 `renderUpcoming()` is a no-op during the 180 ms swap (design.md §2). Verify: press Click on/off within 180 ms of a chord change. The upcoming chord changes only together with the big chord.
- [x] 5.3 The swap writes the big chord in the notation selected at that moment (design.md §2). Verify: switch Show to "degree" within 180 ms of a chord change. Both slots end in degree notation, and the big chord has the roman style.

## Workflow follow-up

- Archive the change once it has been reviewed and works in the browser, which creates `openspec/specs/chord-display/spec.md`.
