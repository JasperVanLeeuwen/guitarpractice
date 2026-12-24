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
    Component(piano, "Piano player", "engine.js + smplr", "Loads piano, holds each chord")
  }

  Boundary(outside, "Outside the page", "Browser and internet") {
    System_Ext(webAudio, "Web Audio API", "Browser audio clock and output")
    System_Ext(smplr, "smplr and samples", "jsDelivr CDN and sample host")
  }

  Rel(player, view, "Changes settings, presses Play")
  Rel(view, engine, "Calls setters", "JS calls")
  Rel(engine, view, "Emits state, beat, chord, piano status", "engine.on()")
  Rel(engine, theory, "Builds progressions")
  Rel(scheduler, engine, "Delivers beats", "setTimeout + run id")
  Rel(scheduler, webAudio, "Schedules clicks, cuts them at Stop", "AudioContext")
  Rel(engine, piano, "Plays each new chord, releases the last")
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
- **ChordEngine** holds the single `state` object. It moves to the next chord on the downbeat after the
  current chord has had `measuresPerChord` bars; `measureCount` counts the bars played on the current chord,
  so changing Bars / chord while playing keeps the chord's progress. `_nextChordPosition()` decides the
  next chord for both `peekUpcoming()` (the upcoming-chord display) and `_advanceChord()`, so they can't disagree.
  In Random mode (form id `'random'`) it draws the next chord once, on the first ask, and keeps it until
  `_advanceChord()` plays it.
- **Beat scheduler** is the `_scheduler()` / `_scheduleClick()` / `_onBeatVisual()` part of
  `ChordEngine`: a 25 ms `setInterval` looks 100 ms ahead, places clicks at exact `AudioContext` times
  and queues a beat callback for the same time. The beat number wraps when a beat is queued, against the
  time signature in force then, so a Time change applies to the bar in progress. Each queued beat carries
  the run id, so beats queued before Stop are dropped, and the time signature it was queued under. Stop
  also disconnects every click not yet finished. The `AudioContext` is created when audio first starts.
- **Music theory** is `NOTES`, `PROGRESSION_TYPES`, `buildProgression()` and `CHORD_INTERVALS`, plus
  the Random-mode pool: `DIATONIC_CHORDS`, `buildRandomPool()` and `pickRandomChord()`.
  `buildProgression()` and `buildRandomPool()` compute each chord's name, degree, root and quality from
  intervals; nothing is stored per key.
- **Piano player** is `_initPiano()` / `_playChord()`: smplr's `SplendidGrandPiano` is imported the
  first time the piano is needed. Each chord is played from its root and quality, with no fixed
  duration. It is held until the next chord change, which releases it just before the new chord
  starts. Stop silences it with `piano.stop()`, a short fade.
- **Piano status:** while the piano loads, `ChordEngine` emits `pianoStatus` (loading, ready or failed), and the
  view writes it to the line under the Piano toggle. A failed load drops the instrument and switches the
  piano off in `state`, so the toggle shows off and switching it on again retries.
