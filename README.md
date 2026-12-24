# Guitar Chord Practice

> This project is completely vibe-coded.

A progressive web app for practising guitar chord changes. Pick a progression (or random chords) and a key, set a tempo, and the app shows the chord to play now and the one coming next, changing on the downbeat. It can click along and play each chord on a piano.

## Running it

There is no build step and nothing to install. Serve the folder with any static file server and open the page over HTTP:

```
npx serve .
# or
python -m http.server
```

Opening `index.html` straight from disk (`file://`) does not work: the page loads its engine as a JavaScript module, which browsers block from local files.

On a phone, use "Add to Home Screen" to install it as a standalone app. The app itself then works offline; the piano sound and the fonts are downloaded from the internet and need a connection. When it is opened online, the installed app loads the latest version and keeps that copy for offline use, so updates arrive without reinstalling.

## Features

### Playing
- **Tempo** — 40–200 BPM, typed into the tempo card; the dial's needle shows the current tempo. Can be changed while playing.
- **Time** — 4/4 or 3/4.
- **Bars / chord** — the chord changes every 1, 2 or 4 bars (default 2).
- **Changing settings while playing** — Time and Bars / chord can be changed mid-practice without losing your place: the bar you are in takes the new time signature, and the bars already played on the current chord count toward the new Bars / chord.
- **Pulse** — one dot per beat; the downbeat is marked in red.
- **Click** — optional metronome click, accented on the downbeat.
- **Piano** — optional: plays each chord on a sampled grand piano, held until the next change. The samples load the first time the piano is switched on, and a short line under the switch says so while they load. If they can't load (for example offline), the piano switches back off and the line says to check the connection and switch it on again.
- **Play / Stop** — Stop ends the practice at once: no further chord is played or shown, the piano chord fades out within half a second, and no further click sounds.

### Chord display
- The current chord, large, with a short animation at each change.
- The **next** chord beside it, smaller, so you can get ready for the change. Before you press Play it shows the chord you will start with: the first chord of the selected progression, or in Random mode the first random chord.
- **Show** — chord names (Dm7, G7, …) or Roman numeral degrees (ii, V, …).
- The progression written out as a staff of bars, with the current bar highlighted and a bar counter. In Random mode the staff lists the chords that can come up and the counter shows how many chords you have played.

### Progressions
- **10 forms:**
  - `ii–V–I` — jazz (e.g. Dm7 – G7 – Cmaj7)
  - `ii–V–I–VI` — jazz turnaround with secondary dominant
  - `I–IV–V` — blues / rock
  - `I–IV–ii–V` — jazz / bossa nova
  - `I–V–vi–IV` — pop
  - `I–vi–IV–V` — 50s
  - `I–iii–IV–V` — ascending classic rock
  - `i–iv–V` — natural minor
  - `i–VII–VI–V` — Andalusian cadence (descending)
  - `i–VI–III–VII` — natural minor cycle
- **All 12 keys** — C C# D Eb E F F# G Ab A Bb B. Chord names are worked out from intervals, so every form works in every key.
- Changing the form or key while playing takes effect at the next chord change; the next-chord display updates straight away.
- **Roll the dice** picks a random form and key (always one of the fixed forms).

### Random chords
- **Random** in the Form row plays a random chord at every change instead of a fixed progression.
- The chords come from the selected (major) key, so the Key row and the degree display keep working: in C, for example, C, Dm, Em, F, G, G7 and Am.
- **Chords** — a row of chips, shown in Random mode, to choose which chord types come up: maj, min, 7, maj7, m7 (default maj, min and 7; at least one stays on).
- The same chord never comes twice in a row, and the **next** chord is always the one that will be played. Changing the key or the chord types while playing takes effect at the next change.
- In degree notation, seventh chords keep their suffix (V7, Imaj7, iim7).

## Files

```
index.html      — the page: markup, styles and the screen logic
engine.js       — the practice engine: music theory, timing, metronome and piano
sw.js           — service worker (offline caching)
manifest.json   — PWA manifest
icon.svg        — app icon
tests/          — engine regression tests
openspec/       — behaviour specs and change history (OpenSpec)
docs/architecture/ — C4 architecture diagrams (Mermaid)
```

## Development

Run the tests from the repository root (Node.js 20 or newer, no packages needed):

```
node --test
```

The expected behaviour of the app is written down as specs in [`openspec/specs/`](openspec/specs/), and each change is planned in [`openspec/changes/`](openspec/changes/) before it is built. The app's structure is drawn as a C4 model in [`docs/architecture/`](docs/architecture/), kept up to date with each change. [`AGENTS.md`](AGENTS.md) has the architecture notes and the workflow rules used for AI-assisted changes.

### Technical notes

- **Timing:** a Web Audio lookahead scheduler (25 ms tick, 100 ms lookahead) places metronome clicks at exact `AudioContext` times; screen updates are timed from the same beat times.
- **Piano:** [smplr](https://github.com/danigb/smplr)'s `SplendidGrandPiano` (MIT license), loaded from the jsDelivr CDN on first use. The import URL in `engine.js` pins it to an exact version.
- **Responsive:** works from phone to desktop. On a phone, upright or sideways, Play / Stop is pinned to the bottom of the screen with the chord, the next chord and the pulse above it; settings, Form and Key are a scroll away. On touchscreens every control is at least 48 px. Uses `100dvh` and `env(safe-area-inset-*)` for notched phones.
