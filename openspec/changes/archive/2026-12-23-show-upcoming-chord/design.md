# Design

## Context

The live page is `index.html` plus `engine.js`. `app.js` is the pre-redesign version and is not loaded, so it is left alone (see proposal.md, Impact).

`ChordEngine` (in `engine.js`) owns the progression state (`currentProgression`, `currentChordIndex`, `state.chordsHidden`, the selected type and key) and tells the view what happened through two events:

- `state`: emitted on every setter, `start()`, `stop()` and `selectProgression()`.
- `chord`: emitted on each chord change (`transition: true`), on the chord/degree toggle while running, on a selection change while running (`chord: null`, `index: -1`), and on stop.

The view in `index.html` swaps the big chord with a 180 ms exit/enter animation on `transition: true`, and swaps it instantly otherwise.

One ordering detail matters here. `selectProgression()` emits `state` *before* it replaces `currentProgression`, and only then emits `chord`. Anything that reads the progression in the `state` handler still sees the old one at that point.

## Goals / Non-Goals

**Goals:**
- The engine stays the single source of truth for "what comes next". The view does not re-derive chord order.
- No change to timing, scheduling, metronome or piano playback.

**Non-Goals:**
- No setting to hide the upcoming chord.
- No highlight of the upcoming bar in the staff strip.
- No count-in or "change in N beats" indicator.
- No changes to `app.js` or to `CLAUDE.md`'s description of the architecture.

## Decisions

### 1. A pull method on the engine: `peekUpcoming()`

`ChordEngine` gets a read-only method that returns the upcoming chord as `{ label, chord, degree, index }`, where `label` is `chord` or `degree` depending on `state.chordsHidden`. It picks:

| Engine state | Upcoming |
|---|---|
| Stopped (`state.isRunning` false), whatever `currentProgression` holds; or running with no `currentProgression` yet (Play pressed, first downbeat not reached) | chord 0 of `buildProgression(selected type, selected key)` |
| Running, `currentChordIndex === -1` (selection changed while running) | chord 0 of `currentProgression` |
| Running, otherwise | chord `(currentChordIndex + 1) % length` of `currentProgression` |

When stopped, `currentProgression` is ignored on purpose. `stop()` clears the scheduler interval but not beat timeouts already queued (up to 100 ms ahead). A chord-change downbeat queued just before Stop can still fire and rebuild `currentProgression`. `start()` always begins from the selection, so that is what the preview must show.

This mirrors `_advanceChord()`, which is what actually decides the next chord, so the two cannot disagree as long as both stay in sync. Put `peekUpcoming()` directly next to `_advanceChord()` with a comment saying so.

*Alternative considered:* add an `upcoming` field to the `chord` event payload. Rejected, because the upcoming chord must also update on events that do not emit `chord` (selection changes while stopped, the toggle while stopped, start, stop). A pull method serves every path with one rule.

### 2. Where the view renders it

- **`chord` handler:** for `transition: true`, render inside the same 180 ms timeout that swaps the big chord, so both change together. For `transition: false`, render immediately. This has to happen *before* the existing `if (!chord) return;` early return, because a selection change while running arrives as `chord: null`. Each render reads `peekUpcoming()` at the moment it is applied, not when the event arrives. That way a selection or toggle made during the 180 ms animation is not overwritten by a stale value. This is safe because the engine cannot advance within 180 ms: the shortest chord window is one bar of 3/4 at 200 BPM, 0.9 s.
- **During the swap:** the engine advances `currentChordIndex` at the downbeat, but the big chord only changes 180 ms later. A `swapPending` flag makes `renderUpcoming()` a no-op between the start of the exit animation and the swap timeout. Otherwise any `state` event in that window would show the chord after next while the old chord is still fading out; that includes BPM input, the Click/Piano/Time/Bars buttons and the Show toggle. The timeout clears the flag and renders.
- **Big chord notation at the swap:** the timeout writes the event's chord (`progression`, `index` from the payload) in the notation selected *at that moment*. A Show toggle made during the animation therefore can't leave the big chord in chord names next to an upcoming chord in degrees.
- **`state` handler:** render it on every call. That covers start, stop, the initial screen and every selection or toggle while stopped. Because of the ordering detail in Context, a selection change while running briefly renders the old progression's next chord here. The `chord` event that follows in the same synchronous call corrects it before the browser paints.
- **Init:** render once after `rebuildStaff()`.

### 3. Markup and layout

Wrap the existing `#rb-chord` and a new `#rb-next` element in a `.chord-row` flex container inside `.display`:

```
.chord-row (flex, align-items: flex-end, flex-wrap: wrap, gap)
├── #rb-chord.chord-name           (unchanged)
└── #rb-next.next-chord
    ├── .next-label   "next →"     (Special Elite, 10px, uppercase, --ink-faded)
    └── .next-name    "G7"         (Cormorant 700, ~clamp(40px, 6vw, 88px), --ink-faded)
```

- Degree mode: `.next-name` is italic, mirroring `.chord-name.roman`, but stays in faded ink rather than stamp red so it never competes with the current chord.
- Tablet (≤ 960px): scale `.next-name` down with the big chord.
- Phone (≤ 720px): `.chord-row` centres its content. The upcoming chord sits under the big chord, with the label and name on one line.

*Alternative considered:* rely on the staff strip, which already lists every chord. Rejected: its 22px text is exactly what the player loses track of mid-performance (proposal.md, Why).

### 4. Service worker cache bump

`sw.js` serves `index.html` and `engine.js` cache-first. Bump `CACHE` from `chord-practice-v3` to `chord-practice-v4` so installed copies pick up the change, as was done in commit e5afea3.

## Risks / Trade-offs

- **[Wide chord names overflow the row]** At desktop sizes, a long name such as `C#maj7` or `Ebmaj7` at the big chord's font size leaves little room beside it. → `flex-wrap: wrap` lets the upcoming chord drop below instead of overflowing. Check the longest names at desktop, tablet and phone widths.
- **[`peekUpcoming()` drifting from `_advanceChord()`]** If one changes without the other, the preview lies. → Keep them adjacent with a cross-referencing comment. The behaviour is also pinned by the spec scenarios.
- **[A stray beat after Stop, pre-existing and not fixed here]** The same queued timeout that motivates the stopped-state rule in §1 still runs after Stop. The piano can play one more chord, and the big chord can show it instead of "–" until the next control change. This change makes the upcoming chord immune to it. Fixing the root cause means guarding `_onBeatVisual` on `isRunning` or a run id, which touches timing code (a non-goal), so it is left for a separate change.
- **No automated tests:** the project has no test setup, and `engine.js` touches `window` at import, so it can't be imported in plain Node. → Verify by hand in the browser against the spec scenarios (see tasks.md).

## Migration Plan

Static files only. Deploy by publishing the changed files. The cache bump makes installed PWAs update on their next load. Roll back by reverting the commit, which also restores the old cache name.
