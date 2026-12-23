# Design

## Context

See proposal.md for motivation and the specs for the required behaviour (`random-chords`, plus the two generalised requirements in `chord-display` and `practice-session`).

Current state that shapes the approach:

- `engine.js` models every form as an entry in `PROGRESSION_TYPES`, and `buildProgression(typeId, keyIndex)` turns it into `{ name, key, chords, degrees }`. `buildProgression` throws for an unknown id, because `PROGRESSION_TYPES.find` returns `undefined`.
- `_advanceChord()` and `peekUpcoming()` must agree on the next chord ("keep the two in sync"). For fixed forms both compute it from `currentChordIndex`. A random next chord cannot be computed twice: it has to be drawn once and remembered.
- The `chord` event carries `{ chord, roman, index, progression, transition }`. The view uses `progression.chords` / `degrees` / `index` for the big chord after the swap, for the staff highlight and for the "bar n/m" counter.
- The view's `state` handler calls `rebuildStaff()` on every engine setter. `rebuildStaff()` builds bars from `buildProgression(selected type, selected key)` and drops the `current` highlight, so today a BPM or toggle change while running clears the staff highlight until the next chord change.
- `CHORD_INTERVALS` already covers `''`, `m`, `7`, `maj7` and `m7`, so the piano plays every random chord without changes.

## Goals / Non-Goals

**Goals:**
- Random mode reuses the progression shape, so the chord event, the swap animation, the Show toggle and piano playback work for it without special cases.
- `peekUpcoming()` and `_advanceChord()` agree by construction in Random mode, not by duplicated logic.
- The pool and the pick are pure functions that the Node tests exercise directly.

**Non-Goals:**
- Minor keys, diminished, sus, 6th, 9th or other chord types; non-diatonic (secondary dominant, borrowed) chords.
- Weighting chords (e.g. favouring I/IV/V) or avoiding recent chords beyond the immediately previous one.
- Remembering the quality set (or any setting) across page reloads.
- Changing "Roll the dice", `app.js` or `styles.css`.

## Decisions

### 1. Random mode is the form id `'random'`, and its pool is progression-shaped

`state.progressionTypeId === 'random'` means Random mode (exported constant `RANDOM_FORM_ID`). It is not added to `PROGRESSION_TYPES`, so `selectRandom()` and anything else iterating real forms are unaffected.

A new exported table `DIATONIC_CHORDS` lists the candidates of a major key in staff order, each `{ semitones, quality, degree }`:

| Degree | I | Imaj7 | ii | iim7 | iii | iiim7 | IV | IVmaj7 | V | V7 | vi | vim7 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| semitones | 0 | 0 | 2 | 2 | 4 | 4 | 5 | 5 | 7 | 7 | 9 | 9 |
| quality | `''` | `maj7` | `m` | `m7` | `m` | `m7` | `''` | `maj7` | `''` | `7` | `m` | `m7` |

The degree labels carry the seventh suffix, which is what the degree notation requirement needs; fixed forms keep their existing labels.

`buildRandomPool(keyIndex, qualities)` filters the table by quality and returns `{ name: 'Random', key, chords, degrees, random: true }`, the same shape as `buildProgression`. The chord `index` in events is the position in this pool, so the staff highlight works unchanged.

A new engine method, `selectedProgression()`, returns `buildRandomPool(...)` or `buildProgression(...)` for the current selection. The view's `rebuildStaff()` and the engine's own rebuilds call it instead of `buildProgression` directly.

*Alternative considered:* an entry in `PROGRESSION_TYPES` with a flag. Rejected: every consumer of the list (`selectRandom`, the chip row, `buildProgression`) would then need to filter it out or special-case it.

### 2. The quality set lives in engine state, and the engine enforces "at least one"

`state.randomQualities` holds the enabled qualities, defaulting to `['', 'm', '7']`. `toggleRandomQuality(q)` adds or removes one; removing the last one is a no-op (the drawn upcoming chord is kept), which still emits `state` so the view re-syncs the chip it optimistically toggled. The pool order comes from the table, so the order of the array doesn't matter.

### 3. One pre-drawn upcoming chord, shared by `peekUpcoming()` and `_advanceChord()`

The engine keeps `_randomNext` (the chord name drawn for the next change, or `null`) and `_lastChord` (the name of the chord now playing, `null` when stopped).

- `peekUpcoming()` in Random mode builds the pool for the current selection. If `_randomNext` is `null`, or no longer in that pool, it draws one with `pickRandomChord(pool, _lastChord, this.random)` and stores it. It returns `{ label, chord, degree, index }` for that chord, as today. Repeated calls return the same chord. Lazily drawing in a "peek" is deliberate: the draw happens at most once per change, whoever asks first.
- `_advanceChord()` in Random mode calls `peekUpcoming()`, sets `currentProgression` to the pool and `currentChordIndex` to the returned index, sets `_lastChord`, clears `_randomNext` and increments `playedCount`.
- `_randomNext` is cleared by `selectProgression()`, by `toggleRandomQuality()` and by `stop()`. It is **not** cleared by `start()`, so the run begins with the previewed chord (practice-session "A new run starts clean").

The pool is always built from the current selection, never from `currentProgression`. That is how a key or quality change while running reaches the next change: the old `_randomNext` is cleared, the upcoming chord is redrawn from the new pool, and the current chord stays because nothing touches it until the next downbeat. Excluding by `_lastChord` *name* instead of by index keeps "no chord twice in a row" correct when the pool changed in between.

`pickRandomChord(pool, exclude, rand = Math.random)` is pure: it picks uniformly from the pool's chords other than `exclude`, and returns the only chord when the pool has one. `ChordEngine` has `this.random = Math.random`, which tests replace with a fixed sequence.

*Alternative considered:* drawing the next chord inside `_advanceChord()` right after advancing, so a value always exists. Rejected: it still needs the stopped-state preview and the redraw on a selection change, so `peekUpcoming()` would need the same lazy path anyway.

### 4. Existing paths that need a Random branch

- `selectProgression()` while running currently does `buildProgression(typeId, keyIndex)`, which would throw for `'random'`. It uses `selectedProgression()` instead. Like today, it sets `currentChordIndex = -1` and `measureCount = 0` and emits `chord` with `chord: null`, so the next downbeat is a change. For fixed forms nothing else changes.
- `start()` resets `playedCount = 0` and `_lastChord = null`. `stop()` also clears `_randomNext`, so the stopped preview is a fresh draw and Play starts from it.
- `setChordsHidden()` already reads `currentProgression.degrees[currentChordIndex]`, which works for the pool shape.
- The `chord` event gains `count` (`playedCount`), which fixed forms ignore. `setChordsHidden()` re-sends the current chord with `count` too, otherwise the counter would read "chord undefined" after a Show toggle.

### 5. View

- Form row: a "Random" chip after the fixed forms, `data-type="random"`. It is highlighted through the existing `state` handler, because `progressionTypeId` matches it.
- Chords row: a new `.row#rb-quality-row` in the footer chooser ("Chords": maj, min, 7, maj7, m7). It is `hidden` unless `progressionTypeId === 'random'`, and the chips' `on` class follows `state.randomQualities`. Clicking calls `engine.toggleRandomQuality(q)`.
- Meta row: `progression.name` is already written from the event, so it reads "Random" and "in C" without changes.
- Counter: `chord N` (from `count`) when `progression.random`, otherwise "bar n/m" as today.
- `rebuildStaff()` re-applies the `current` highlight to the bar whose chord equals the chord playing now, when running. This keeps the highlight after a quality toggle (the pool is rebuilt mid-run) and, as a side effect, fixes it disappearing on BPM or toggle changes for fixed forms. The engine exposes the playing chord as `currentChord` (a getter for `_lastChord`, kept up to date for fixed forms too). The `chord` handler also highlights by name (the event's index points into the pool the chord was played from, which a mid-run quality toggle has already replaced on the staff), and only moves the highlight and the counter for a real index: the `index: -1` event of a selection change while running would otherwise clear the highlight `rebuildStaff()` has just set.
- Staff layout: a Random pool has up to 12 chords, against 3–4 bars for fixed forms, so `.progression-staff.random` wraps its bars (minimum bar width) instead of overflowing on a phone.

## Architecture (C4)

C4 model unchanged. Random mode adds no container, component or outside service, and no new relationship: the pool belongs to the existing Music theory component and the draw to ChordEngine. The Mermaid diagrams stay as they are. Only the Notes under `docs/architecture/c4-components-practice-page.md` are extended, to name the Random-mode helpers under Music theory and the pre-drawn next chord under ChordEngine.

## Risks / Trade-offs

- [A lazily drawing `peekUpcoming()` surprises a reader who expects it to be read-only] → A comment at both methods; tests assert that repeated peeks return the same chord and that the next change plays it.
- [Small pools (one quality, e.g. only 7 → just V7; only maj7 → I/IV alternating) make "random" feel repetitive] → This is what the spec asks for. The player can switch more qualities on.
- [The stopped preview redraws on every Stop, so Stop/Play in quick succession starts a different chord than the run before] → This is what the spec asks for (new run starts from the preview). Not a correctness issue.
- [Stale beats queued before Stop] → Unchanged: they carry the old run id and are dropped before reaching `_advanceChord()`, so they cannot consume `_randomNext`.

## Migration Plan

Static app: deploy by copying files. Bump `CACHE` in `sw.js` (`chord-practice-v5` → `v6`) so installed PWAs fetch the new `index.html` and `engine.js`. Rollback is a revert. No stored data to migrate.
