# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- Run: serve the repo root over HTTP (`npx serve .` or `python -m http.server`) and open `index.html`. No build step, no package manager. `file://` does not work: the page's module script imports `./engine.js`.
- Test: `node --test` from the repo root (Node's built-in runner discovers `tests/*.test.mjs`; no dependencies). The tests cover `engine.js` only; check `index.html` changes in a browser.

What the app does for the player, and the file list, are in `README.md`. Required behaviour is in `openspec/specs/`. The structure is drawn as a C4 model in `docs/architecture/`.

## Workflow: OpenSpec + Superpowers

OpenSpec owns *what* gets built; Superpowers supplies execution discipline for *how*. These rules override the default Superpowers flow.

- **Planning lives only in OpenSpec.** Feature/behavior work goes through `openspec-explore` → `openspec-propose` → `openspec-apply-change` → `openspec-archive-change`. Artifacts live in `openspec/changes/<name>/`. Do not create `docs/superpowers/` specs or plans, and do not run `superpowers:writing-plans`, `superpowers:executing-plans` or `superpowers:subagent-driven-development` for OpenSpec changes — `tasks.md` is the plan.
- **Brainstorming feeds the proposal.** `superpowers:brainstorming` may be used as a thinking aid, but its outcome goes into the OpenSpec proposal/design rather than a separate design doc.
- **During `openspec-apply-change`:** use `superpowers:test-driven-development` per task where the code is testable, `superpowers:systematic-debugging` for any failure, and `superpowers:verification-before-completion` before checking off a task.
- **Before archiving:** run `superpowers:requesting-code-review` and resolve findings; `superpowers:finishing-a-development-branch` handles merge/PR.
- **The C4 model is a living doc.** `docs/architecture/` (Mermaid C4: context, containers, components of the practice page) describes the code as it is. Read it during `openspec-explore` and `openspec-propose`. A change that adds, removes, renames or rewires a container, component or outside service says so in `design.md` with the updated diagrams, gets a `tasks.md` task to update them, and has them checked against the code before archiving. Use the `c4-architecture` skill for any diagram work; it is vendored in `.claude/skills/` and `.agents/skills/` from [softaworks/agent-toolkit](https://github.com/softaworks/agent-toolkit/tree/main/skills/c4-architecture) at `3027f20` (MIT). Its rules live in `openspec/config.yaml`.

## Architecture

The live app is two files: `index.html` (markup, inline `<style>`, and an inline module script that is the view layer) and `engine.js` (all music theory, timing and audio). When a change adds, removes or renames a user-visible feature or a file, update `README.md` too.

### engine.js

Exports `NOTES`, `PROGRESSION_TYPES`, `CHORD_INTERVALS`, `buildProgression()`, the Random-mode helpers (`RANDOM_FORM_ID`, `DIATONIC_CHORDS`, `buildRandomPool()`, `pickRandomChord()`) and the `ChordEngine` class. The engine knows nothing about the DOM; the view subscribes with `engine.on(event, fn)` to `state`, `beat` and `chord` events (the engine also emits `pianoStatus`, which the view does not use) and calls setters (`setBpm`, `selectProgression`, `toggle`, …).

**Music theory** — `NOTES` (12 chromatic notes) and `PROGRESSION_TYPES` (each step is semitone offset + chord quality + Roman numeral). `buildProgression(typeId, keyIndex)` computes the chords on the fly from intervals (names, degrees, and each chord's root pitch class and quality); nothing is hardcoded per key.

**Random mode** — selected as form id `'random'` (`RANDOM_FORM_ID`), which is not in `PROGRESSION_TYPES`. `buildRandomPool(keyIndex, qualities)` filters `DIATONIC_CHORDS` (the major key's chords, in staff order, degrees with seventh suffix) by `state.randomQualities` and returns the same shape as `buildProgression()`. `selectedProgression()` gives the pool or the fixed form for the current selection; use it instead of calling `buildProgression()` with the selection.

**Timing engine** — Web Audio lookahead scheduler: `setInterval` fires every 25 ms and `_scheduler()` looks 100 ms ahead. `_scheduleClick()` places metronome oscillators at exact `AudioContext` times; `_onBeatVisual()` is queued with `setTimeout` for the same beat time. Each queued beat carries the run id (`_runId`, changed by `start()` and `stop()`) and is dropped if the run has ended, so Stop takes effect immediately.

**Chord advancement** — `_onBeatVisual` → `_transitionToNextChord` → `_advanceChord`. Chord changes happen on a downbeat once the current chord has had `measuresPerChord` bars; `measureCount` counts the bars played on the current chord, so changing Bars / chord while running keeps the chord's progress. `_scheduler()` wraps the beat number when it queues a beat, so a Time change applies to the bar in progress. `_nextChordPosition()` decides where the next change goes; `peekUpcoming()` reports it and `_advanceChord()` moves there, so the two cannot disagree. In Random mode `_nextChordPosition()` draws the next chord once, on the first ask, into `_randomNext` (never the chord playing now, `_lastChord`), and `_advanceChord()` plays exactly that; `selectProgression()`, `toggleRandomQuality()` and `stop()` clear it, `start()` keeps it so a run begins with the previewed chord. Tests replace `engine.random` (default `Math.random`).

**Piano playback** — `SplendidGrandPiano` from [smplr](https://github.com/danigb/smplr), loaded with a dynamic `import()` from jsDelivr by `_initPiano()` on first use (Piano toggled on, or Play with piano on). `_playChord(root, quality)` takes the chord's root and quality from the progression, maps the quality to intervals via `CHORD_INTERVALS`, builds MIDI notes from C3 (MIDI 48) and calls `piano.start()` with no duration. It keeps the stop functions `piano.start()` returns; `_transitionToNextChord()` releases them before the next chord starts, so a chord is held until the next change whatever the settings do in between. `stop()` calls `piano.stop()`.

**State** — single `state` object (bpm, time signature, measuresPerChord, progression/key selection, toggles, `isRunning`). A progression/key change while running takes effect at the next chord change by resetting `currentChordIndex = -1` and `measureCount = 0`.

### View (index.html)

No framework; the DOM is updated imperatively from engine events. A chord change (`transition: true`) runs a 180 ms swap animation before the new chord and the upcoming chord are written; `swapPending` holds back upcoming-chord renders during it, and `swapRun` cancels a swap interrupted by Stop.

### PWA

`sw.js` precaches `ASSETS` at install and serves same-origin GET requests network-first (`cache: 'no-cache'`), storing each fresh response in `CACHE` and falling back to it offline. An installed PWA therefore runs the latest `index.html` and `engine.js` on its next online open without a cache bump. Bump `CACHE` when the `ASSETS` list changes. Cross-origin requests (the smplr CDN and its samples, the web fonts) are not intercepted and not cached.
