# Proposal

## Why

The fixed progressions train the same few changes in the same order, so the player soon knows what is coming without reading it. Practising chords in a random order, within a key, trains reading and finding each chord on the spot, which is closer to sight-reading a chart.

## What Changes

- A new **Random** option in the Form row. With it selected, each chord change plays a chord picked at random instead of the next chord of a fixed form.
- Random chords are diatonic to the selected key (major key): the Key row keeps working, and so does the degree display.
- A new **Chords** row, shown only in Random mode, with one chip per chord quality: major, minor, 7, maj7, m7. The player turns qualities on and off; at least one stays on. Default: major, minor and 7. The chords that can come up are the diatonic chords of the key with one of the selected qualities (in C with the default set: C, Dm, Em, F, G, G7, Am).
- The same chord is never picked twice in a row, unless only one chord can come up.
- The upcoming chord works in Random mode as it does for fixed forms: it shows the chord that will actually be played next, and before Play it shows the chord the run will start with.
- In Random mode the staff shows the chords that can come up, with the current one highlighted, and the counter shows how many chords have been played in this run instead of "bar n/m".
- In degree notation, seventh chords in Random mode carry their suffix (V7, Imaj7, iim7), so that, say, G and G7 look different.
- Changing the key or the qualities while playing takes effect at the next chord change; the upcoming chord is redrawn from the new set straight away.
- "Roll the dice" is unchanged: it picks a fixed form and a key.

## Capabilities

### New Capabilities
- `random-chords`: Random mode: which chords can come up for a key and a set of qualities, how the next chord is picked, the quality chips, and what the staff and counter show while random chords play.

### Modified Capabilities
- `chord-display`: "Upcoming chord reflects a progression change while playing" and "Upcoming chord previews the first chord when stopped" assume a fixed first chord; they are generalised to "the chord the next change (or Play) will start with", which in Random mode is a drawn chord.
- `practice-session`: "A new run starts clean" says a run begins from the first chord of the selected progression; in Random mode it begins from the chord the upcoming display showed before Play.

## Impact

- `engine.js`: new pure exports for the diatonic chord pool and for picking a random chord; `ChordEngine` gains the Random form, a quality-set setter, and a pre-drawn upcoming chord that `peekUpcoming()` and `_advanceChord()` share. Timing, scheduler, metronome and piano code are unchanged; the piano already plays all five qualities.
- `index.html`: a Random chip in the Form row, the Chords row with quality chips, and Random-mode rendering of the staff, meta row and counter.
- `tests/`: new engine tests for the pool, the pick and the upcoming/played agreement.
- `sw.js`: `CACHE` version bump. `README.md`: Random mode and the Chords row under Progressions.
- No new dependencies. `app.js` and `styles.css` are not touched.
