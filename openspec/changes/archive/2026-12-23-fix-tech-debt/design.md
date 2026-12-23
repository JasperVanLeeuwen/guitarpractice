# Design

## Context

See proposal.md for motivation. The relevant current code:

- **Bar counting.** `_onBeatVisual` changes chord when `measureCount % measuresPerChord === 0` on a downbeat. `measureCount` counts every downbeat since Play. `setMeasuresPerChord()` resets it to 0, so the next downbeat always changes chord. Example: switching from 2 to 4 during Dm7's second bar moves to G7 after only 2 bars.
- **Beat numbering.** `_scheduler()` numbers beats with `(currentBeat + 1) % beatsPerMeasure`. `setBeatsPerMeasure()` resets `currentBeat` to 0 to stop that modulo from skipping a downbeat, which turns the next scheduled beat into an extra downbeat. That downbeat also counts as a bar, so the chord can change early.
- **Stop and sound.** `stop()` stops the scheduler and drops queued visual beats by run id. Sound already handed to Web Audio is untouched: piano notes started with a full chord-window `duration`, and click oscillators scheduled up to 100 ms ahead.
- **Next chord.** `peekUpcoming()` and `_advanceChord()` each work out the next chord. A comment asks that they be kept in sync.
- **Piano notes.** `_playChord(name)` regex-parses the chord name that `buildProgression()` built from root + quality a moment before. It silently falls back to a major triad for an unknown suffix.
- **Audio constructor.** `engine.js` reads `window.AudioContext` at module load. `tests/engine-stop.test.mjs` therefore sets `globalThis.window` before a dynamic import.
- **Staff rebuild.** In `index.html` the `state` handler calls `rebuildStaff()` on every state event, and the rebuilt bars have no `current` class.
- **Service worker.** `sw.js` is cache-first for everything and precaches `ASSETS` at install. New files only arrive when `CACHE` changes.

## Goals / Non-Goals

**Goals:**
- Meet the delta specs in `specs/practice-session`, `specs/chord-display` and `specs/installed-app`.
- Make the next-chord logic a single implementation instead of two kept in sync by hand.
- Let `engine.js` be imported in Node with only an `AudioContext` stub.

**Non-Goals:**
- No change to tempo accuracy, the 25 ms / 100 ms scheduler parameters, or the 180 ms swap animation.
- No UI for piano loading or failure. The engine emits `pianoStatus` but the view ignores it; that is a missing feature, not debt, and is left for its own change.
- No caching of the smplr CDN, its samples or the web fonts.
- No restructuring of `index.html` (inline style and script stay inline) and no build step.
- `.agents/skills/` stays. It is OpenSpec's generated skill copy for other agents, not debt.

## Decisions

### 1. Count bars per chord, not bars since Play
`measureCount` keeps its name (the regression test asserts it) but now means *bars played on the current chord*.

On each downbeat, `_onBeatVisual` changes chord if `currentChordIndex < 0 || measureCount >= measuresPerChord`, resets `measureCount` to 0 when it does, then increments it. `setMeasuresPerChord()` no longer touches the counter, so bars already played count toward the new setting (spec: *Changing bars per chord while playing keeps the chord's progress*).

`start()` and `selectProgression()` while running already set `currentChordIndex = -1`, so they still force a change on the next downbeat without a special case.

*Alternative considered:* keep the modulo over bars since Play and re-base it when the setting changes. Rejected: it needs the same per-chord count anyway, and is harder to follow.

### 2. Wrap the beat number when a beat is queued, don't reset it
`_scheduler()` increments `currentBeat` after queuing a beat. Before queuing the next one, it wraps the number to 0 if it has reached the `beatsPerMeasure` in force at that moment. `setBeatsPerMeasure()` stops resetting `currentBeat` (`start()` still resets it).

The wrap has to happen at queue time, not at increment time. `currentBeat` is the number of the *next* beat, already incremented when Time changes: after beat 3 of a 4/4 bar it is 3. Switching to 3/4 then must make that next beat a downbeat, not a "beat 3" that 3/4 does not have. The guard test in `engine-midplay.test.mjs` caught this.

The bar in progress then takes the new length: 4→3 on beat 2 ends the bar after beat 3, and 3→4 continues to beat 4. A downbeat is never skipped or doubled, so the time change does not count an extra bar (spec: *Changing the time signature while playing keeps the beat*).

*Alternative considered:* apply the new time signature at the next downbeat. Rejected: the pulse dots are rebuilt to the new count straight away, so the display would not match the bar for the rest of it.

### 3. Stop silences what Web Audio already holds
- **Clicks:** `_scheduleClick()` adds each click's gain node to a `Set` and removes it in the oscillator's `onended`. `stop()` disconnects every gain node still in the set and clears it. Disconnecting is immediate and valid whether the oscillator has started, is sounding, or is still scheduled. Calling `osc.stop()` a second time is avoided.
- **Piano:** chord notes are started with no fixed duration. `_playChord()` keeps the stop functions that `piano.start()` returns, and `_transitionToNextChord()` releases them just before the next chord starts, so a chord is held until the next change whatever tempo, Time or Bars / chord do in between (this was added after code review: with a fixed duration, a mid-play Bars / chord increase let the piano go silent before the change). `stop()` calls `this.piano.stop()` when a piano is loaded. smplr instruments stop all their sounding notes with `stop()`. If the browser check shows the loaded smplr version lacks it, keep the stop functions returned by `piano.start()` and call those instead; the change is limited to `_playChord`/`stop()`.

### 4. One next-chord helper
A private `_nextChordPosition()` returns `{ progression, index }`:
- the live progression and `(currentChordIndex + 1) % length` while running with a current chord;
- otherwise the selected progression built fresh, at index 0.

`peekUpcoming()` formats its result. `_advanceChord()` assigns it to `currentProgression` / `currentChordIndex`. `_advanceChord()` only runs while running, because the run id drops late beats, so both see the same branch. The "keep in sync" comments go.

### 5. The piano plays from data
`buildProgression()` also returns `roots` (pitch-class index per chord) and `qualities`; the existing `name`, `key`, `chords` and `degrees` are unchanged. `_transitionToNextChord()` calls `_playChord(root, quality)`, which looks up `CHORD_INTERVALS[quality]`. The regex and the silent major fallback go. A test asserts that every quality used in `PROGRESSION_TYPES` has an interval entry, so a new progression cannot play wrong notes unnoticed.

### 6. Look up `AudioContext` when audio starts
`_ensureAudio()` resolves `globalThis.AudioContext ?? globalThis.webkitAudioContext` when it first creates a context. In the browser `globalThis` is `window`, so nothing changes there.

The tests stub `globalThis.AudioContext` and import `engine.js` statically. The fake context gains `destination`, `createOscillator()` and `createGain()` so click scheduling can be tested.

### 7. Rebuild the staff only when the form or key changes
The view remembers which `progressionTypeId`/`keyIndex` the staff was built for. The `state` handler calls `rebuildStaff()` only when they differ. Every other state change leaves the bars, and their `current` class, alone.

A new form or key still rebuilds at once. The `chord` event with `index: -1` that `selectProgression()` emits while running already leaves no bar highlighted, which matches the spec scenario.

*Alternative considered:* keep rebuilding and re-apply `current` from the engine afterwards. Rejected: it does DOM work on every BPM keystroke for nothing.

### 8. Network-first for the app's own files
In `sw.js`, the fetch handler only answers same-origin GET requests:
- It fetches from the network with `cache: 'no-cache'`, so the HTTP cache cannot hand back a stale page.
- On an `ok` response it puts a copy into `CACHE` and returns the response.
- If the fetch fails it returns `caches.match(request)`.

Cross-origin requests (smplr CDN, samples, fonts) are not intercepted at all, which is the same outcome as today. Install still precaches `ASSETS`, so the first offline open works. `CACHE` becomes `chord-practice-v6`.

From then on, content changes no longer need a bump. CLAUDE.md's rule becomes: bump `CACHE` when `ASSETS` changes.

*Alternative considered:* stale-while-revalidate. Rejected: it serves the old version on the first open after a release, which the spec (*picks up a new version … on that open*) rules out.

## C4 model

No container, component or outside service is added, removed or renamed. Two diagrams in `docs/architecture/` change, because relationships now behave differently. `c4-context.md` is unchanged.

**`c4-containers.md`:** the service worker now serves the app's own files network-first and only falls back to the offline cache (decision 8). It no longer intercepts cross-origin requests. The service worker's description, the offline cache's description and the service worker → cache relationship change, and so do the notes: the `CACHE` bump rule, `cache: 'reload'` precaching, and removing the `app.js` / `styles.css` line.

```mermaid
C4Container
  title Container diagram for Guitar Chord Practice

  Person(player, "Guitar player", "Practises chord changes in time")
  System_Ext(fonts, "Google Fonts", "Serves the page's web fonts")

  System_Boundary(app, "Guitar Chord Practice") {
    Container(sw, "Service worker", "JavaScript, Service Worker API", "sw.js: app files network-first")
    Container(page, "Practice page", "HTML, CSS, JavaScript modules", "index.html + engine.js: screen, timing, audio")
    ContainerDb(cache, "Offline cache", "Cache Storage", "Latest app files, for offline use")
  }

  Boundary(pianoDeps, "Piano audio", "Loaded on first use") {
    System_Ext(jsdelivr, "jsDelivr CDN", "Serves the smplr audio library")
    System_Ext(samples, "Piano sample host", "Serves the grand-piano audio samples")
  }

  Rel(player, page, "Plays along", "Touch/mouse")
  Rel(page, sw, "Registers", "Service Worker API")
  Rel(sw, cache, "Refreshes, falls back to offline", "Cache API")
  Rel(page, jsdelivr, "Imports smplr", "HTTPS")
  Rel(page, samples, "Downloads samples", "HTTPS")
  Rel(page, fonts, "Loads fonts", "HTTPS")

  UpdateRelStyle(page, sw, $offsetX="-45", $offsetY="-35")
  UpdateRelStyle(player, page, $offsetX="-90", $offsetY="-20")
```

**`c4-components-practice-page.md`:** the piano player holds each chord until the next change, which releases it (decision 3, and the code-review fix in task 9.1). The beat scheduler cuts off clicks at Stop (decision 3). Two relationship labels and the piano player's description change. The notes are updated for bar counting per chord (decision 1), the queue-time beat wrap (decision 2), the shared next-chord helper (decision 4), roots and qualities (decision 5), and the lazy `AudioContext` (decision 6).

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
  Rel(engine, view, "Emits state, beat, chord", "engine.on()")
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

## Risks / Trade-offs

- [Network-first waits for the network on every open; on a very slow connection the page loads slower than from cache] → Acceptable for a page this small. If it proves annoying, a later change can add a fetch timeout that falls back to the cache.
- [The release that installs this service worker is itself served once by the old cache-first worker] → One-time. The browser fetches the new `sw.js` on that open, and from the next open on the network-first rules apply.
- [Lookahead limit: a Time change made in the last ~0.1 s before a beat applies one beat later, because that beat is already queued under the old signature] → From 4/4 to 3/4, the bar keeps that 4th beat: it clicks, and lights no dot because the pulse already shows 3 dots. From 3/4 to 4/4, an already-queued downbeat starts a new bar instead of extending the current one. The `beat` event reports the signature the beat was queued under. Chord timing is unaffected: the next downbeat is still a real downbeat and counts as one bar. Applying the change to queued beats would mean un-queuing scheduled audio, which this change does not do.
- [`piano.stop()` may not exist on the loaded smplr version] → Checked in the browser during apply. The fallback is decision 3's returned stop functions.
- [Deleting `app.js`/`styles.css` loses the old version] → It stays in git history. Nothing loads or caches either file.

## Migration Plan

Ship as one release with the `CACHE` bump to `v6`. An installed PWA moves to it over two opens (see Risks). Rollback is a revert. Because the reverted `sw.js` would be cache-first again, the revert must bump `CACHE` to `v7`.
