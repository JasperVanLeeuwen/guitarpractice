# Proposal

## Why

Pressing Stop does not always stop the practice: at fast tempos one more chord can still play on the piano and appear as the current chord instead of "–". The engine queues each beat's visual handler up to 100 ms ahead with `setTimeout`, and `stop()` clears the scheduler interval but not those queued timeouts, so a chord-change downbeat queued just before Stop still fires. Separately, stopping during the 180 ms chord-swap animation lets the pending swap write the old chord over "–". This bug predates the upcoming-chord change; that change only worked around one of its effects (`peekUpcoming()` ignores `currentProgression` while stopped).

## What Changes

- Beats queued before Stop are discarded when they come due: no chord change, no piano chord, no `chord` or `beat` event after Stop.
- The same applies across a quick Stop → Play: beats queued by the previous run never fire in the new one.
- The chord-swap animation that is in progress when Stop is pressed does not write a chord; the current chord stays "–" and is not left faded out.
- No change to tempo, scheduling, metronome or piano timing while running.

## Capabilities

### New Capabilities
- `practice-session`: starting and stopping the practice, and what Stop guarantees: once Stop is pressed, nothing more is played or shown for the stopped run.

### Modified Capabilities
<!-- None. chord-display already requires "–" after Stop; this change makes the app meet it. -->

## Impact

- `engine.js` — `ChordEngine`: a run id incremented in `start()` and `stop()`, captured by `_scheduler()` when it queues `_onBeatVisual`, and checked before the beat is handled.
- `index.html` — the `chord` handler's 180 ms swap timeout and the `state` handler's stopped branch.
- `sw.js` — cache version bump so installed PWAs pick up the fix.
- `app.js` is the unused old version and is not touched.
