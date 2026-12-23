# Tasks

Browser checks assume the app is served with `npx serve .` (or `python -m http.server`) and opened over HTTP, with DevTools "Update on reload" / "Bypass for network" enabled for the service worker. "Fast setup" means 200 BPM, 3/4, 1 bar per chord, piano on, ii–V–I in C: every downbeat is a chord change and a beat lasts 300 ms.

Console snippet used below (paste while the practice is running in fast setup; `DELAY` is milliseconds after the named beat lights up):

```js
// STOP_AT_BEAT: 'last' = last beat of the bar (just before a chord change), 'first' = the downbeat (chord swap in progress)
((STOP_AT_BEAT, DELAY) => {
  const beats = document.getElementById('rb-beats'), dots = beats.querySelectorAll('.ink-dot');
  const target = STOP_AT_BEAT === 'last' ? dots[dots.length - 1] : dots[0];
  const chord = document.getElementById('rb-chord'), next = document.querySelector('#rb-next .next-name');
  const play = document.getElementById('rb-play');
  new MutationObserver((_, o) => {
    if (!target.classList.contains('on')) return;
    o.disconnect();
    setTimeout(() => {
      play.click();
      const log = [];
      const watch = new MutationObserver(() => log.push(`${chord.textContent} lit=${[...dots].some(d => d.classList.contains('on'))}`));
      watch.observe(beats, { subtree: true, attributes: true });
      watch.observe(chord, { subtree: true, childList: true, characterData: true });
      setTimeout(() => {
        watch.disconnect();
        console.log('chord:', chord.textContent, 'opacity:', getComputedStyle(chord).opacity, 'next:', next.textContent, 'changes after stop:', log);
      }, 1000);
    }, DELAY);
  }).observe(target, { attributes: true });
})('last', 260);
```

A passing run logs `chord: – opacity: 1 next: Dm7 changes after stop: []`.

## 1. Reproduce

- [x] 1.1 Before changing code, run the snippet in fast setup with `('last', 260)` (Stop after the next downbeat is already queued) and with `('first', 60)` (Stop during the 180 ms swap), three times each. Verify the bug shows: at least one `('last', 260)` run logs a chord other than "–" or a non-empty change list (and a piano chord is heard after Stop), and at least one `('first', 60)` run ends with a chord name instead of "–". Note the results in this task's commit message or the apply summary.

## 2. Engine: ignore beats from a finished run

- [x] 2.1 Write `tests/engine-stop.test.mjs` (Node built-in `node:test`, no dependencies), per design.md §4: stub `globalThis.window = { AudioContext: FakeAudioContext }` with a controllable `currentTime` before importing `../engine.js`; set `pianoReady`/`pianoEnabled` and replace `piano` with a recorder so `_playChord` calls are captured. Cases: (a) queue a chord-change downbeat via `_scheduler()`, call `stop()`, wait past the delay — expect no `chord` event with `transition: true`, no `beat` event other than the `-1` from `stop()`, no piano note, and `currentProgression === null`; (b) same, then `start()` immediately and drive the new run's first downbeat — expect exactly one transition, to `Dm7`, and that the old run's beat did not advance `measureCount`; (c) a control case where beats are not stopped and do fire. Run `node --test` (from the repo root) and verify (a) and (b) fail and (c) passes against the current `engine.js`.
- [x] 2.2 Add the run id to `ChordEngine` (design.md §1): `_runId` in the constructor, incremented in `start()` and `stop()`, captured in `_scheduler()`, and checked first thing in `_onBeatVisual(beat, runId)`. Verify `node --test` (from the repo root) passes all cases, and `git diff engine.js` touches no timing, lookahead, metronome or piano code.
- [x] 2.3 Update the comment in `peekUpcoming()` (design.md §3) so it describes the `isRunning` check as a safety net rather than a live race. Verify `node --test` (from the repo root) still passes and the code of `peekUpcoming()` is unchanged apart from the comment.

## 3. View: drop a stale chord swap

- [x] 3.1 In `index.html` (design.md §2): add the `swapRun` counter; in the `state` handler, when `!s.isRunning`, increment it, clear `swapPending` and remove `exiting`/`entering` from the big chord before `renderUpcoming()` runs; make the swap timeout capture `swapRun` and return early if it changed. Verify with the snippet in fast setup, five runs each of `('last', 260)` and `('first', 60)`: every run logs `chord: – opacity: 1 next: Dm7 changes after stop: []`, and no piano chord is heard after Stop. This is the change's acceptance check.
- [x] 3.2 Verify the "Quick Stop then Play" scenario: in fast setup, run the snippet with `('last', 260)` but call `play.click(); play.click();` in place of the single click (edit the snippet locally). The first chord shown and heard after the restart is Dm7, with no other chord in between, and the upcoming chord shows G7 once Dm7 appears.
- [x] 3.3 Regression pass of the chord-display spec with click and piano on, in fast setup and at 80 BPM 4/4 2 bars per chord: chord changes, upcoming chord, Show toggle and key change while running behave as before, Stop shows "–" with the first chord upcoming, and there are no console errors.

## 4. Release

- [x] 4.1 Bump `CACHE` in `sw.js` from `chord-practice-v4` to `chord-practice-v5`, leaving `ASSETS` unchanged (the test file is not precached). Verify in DevTools → Application → Cache Storage, after a reload, that only `chord-practice-v5` exists and that its `engine.js` contains `_runId`.

## Workflow follow-up

- Run `superpowers:requesting-code-review` and resolve findings before archiving.
- Archive the change, which creates `openspec/specs/practice-session/spec.md`.
