# Proposal

## Why

While practicing, the player only sees the chord they are playing now. To land the next change cleanly on beat 1, they need to know what is coming before it arrives. Today they have to read it off the small staff strip, which is easy to lose track of mid-performance.

## What Changes

- Show an "upcoming chord" next to the big current chord, smaller and in faded ink, so the player can read ahead at a glance.
- The upcoming chord follows the existing chord/degree toggle: chord names in chord mode, Roman numerals in degree mode.
- It updates at the same moment the current chord changes, and it wraps from the last chord of the progression back to the first.
- When the progression or key is changed while playing, the upcoming chord immediately shows the first chord of the new progression (the chord that will be played on the next change).
- When stopped, the upcoming chord shows the first chord of the selected progression, so the player can get into position before pressing Play.

## Capabilities

### New Capabilities
- `chord-display`: What the practice screen shows about the chords of the running progression: the current chord, the upcoming chord, and how both respond to the chord/degree toggle, progression changes and start/stop.

### Modified Capabilities
<!-- None: openspec/specs/ is empty, so there are no existing capabilities to modify. -->

## Impact

- `engine.js`: `ChordEngine` gains a read-only way to ask for the upcoming chord. Timing, scheduling, audio and piano playback are unchanged.
- `index.html`: new markup and styles for the upcoming chord in the `.display` area, including the tablet and phone layouts, and view code that renders it on chord and state events.
- `sw.js`: cache version bump so installed copies pick up the new `index.html` and `engine.js`.
- `app.js` is not loaded by `index.html` (it is the pre-redesign version) and is not touched.
- No new dependencies.
