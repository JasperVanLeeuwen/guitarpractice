# Components: Practice page

The parts inside the practice page (`index.html` + `engine.js`) and how they talk.

```mermaid
C4Component
  title Component diagram for the Practice page

  Person(player, "Guitar player", "Practises chord changes in time")

  Container_Boundary(page, "Practice page") {
    Component(view, "View", "index.html module script", "Renders controls, chords, staff")
    Component(engine, "ChordEngine", "engine.js class", "State, setters, chord changes")
    Component(theory, "Music theory", "engine.js exports", "Progression forms, chord names")
    Component(scheduler, "Beat scheduler", "engine.js", "Lookahead timing and clicks")
    Component(piano, "Piano player", "engine.js + smplr", "Loads piano, plays chords")
  }

  Boundary(outside, "Outside the page", "Browser and internet") {
    System_Ext(webAudio, "Web Audio API", "Browser audio clock and output")
    System_Ext(smplr, "smplr and samples", "jsDelivr CDN and sample host")
  }

  Rel(player, view, "Changes settings, presses Play")
  Rel(view, engine, "Calls setters", "JS calls")
  Rel(engine, view, "Emits state, beat, chord", "engine.on()")
  Rel(engine, theory, "Builds progressions")
  Rel(scheduler, engine, "Delivers beats", "setTimeout + run id")
  Rel(scheduler, webAudio, "Schedules clicks", "AudioContext")
  Rel(engine, piano, "Plays each new chord")
  Rel(piano, smplr, "Loads on first use", "HTTPS")
  Rel(piano, webAudio, "Plays notes", "AudioContext")

  UpdateRelStyle(view, engine, $offsetX="-20", $offsetY="-45")
  UpdateRelStyle(engine, view, $offsetX="-20", $offsetY="20")
  UpdateRelStyle(player, view, $offsetX="-110", $offsetY="-20")
  UpdateRelStyle(engine, piano, $offsetX="-70", $offsetY="-20")
```

## Notes

- **View** knows nothing about timing or audio: it updates the DOM from engine events and calls engine
  setters. A chord change (`transition: true`) runs a short swap animation before the new current and
  next chords are written.
- **ChordEngine** holds the single `state` object and moves to the next chord on beat 0 of every Nth
  bar (`measuresPerChord`). `peekUpcoming()` must return the chord `_advanceChord()` moves to next.
  In Random mode (form id `'random'`) the next chord is drawn once, by `peekUpcoming()`, and
  `_advanceChord()` plays that drawn chord.
- **Beat scheduler** is the `_scheduler()` / `_scheduleClick()` / `_onBeatVisual()` part of
  `ChordEngine`: a 25 ms `setInterval` looks 100 ms ahead, places clicks at exact `AudioContext` times
  and queues a beat callback for the same time. Each queued beat carries the run id, so beats queued
  before Stop are dropped.
- **Music theory** is `NOTES`, `PROGRESSION_TYPES`, `buildProgression()` and `CHORD_INTERVALS`, plus
  the Random-mode pool: `DIATONIC_CHORDS`, `buildRandomPool()` and `pickRandomChord()`. Chord names
  are computed from intervals; nothing is stored per key.
- **Piano player** is `_initPiano()` / `_playChord()`: smplr's `SplendidGrandPiano` is imported the
  first time the piano is needed, and each chord is held for one chord window.
- `ChordEngine` also emits `pianoStatus` while the piano loads; the view does not listen for it.
