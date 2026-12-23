# Proposal

## Why

The app has gathered debt that now costs either the player or the next change.

The player notices four things:
- The current-bar highlight on the staff disappears whenever a control is touched while playing.
- Changing Bars / chord or Time while playing makes the chord change early.
- After Stop, the piano chord keeps ringing and one already-scheduled click can still sound.
- An installed PWA keeps running old code whenever a release forgets to bump the service worker's `CACHE`.

The next change pays for the code itself:
- Two unused files (`app.js`, `styles.css`) are still in the repo.
- The next-chord logic is duplicated and kept in sync by a comment.
- The piano re-parses chord names that the engine built a moment earlier.
- `engine.js` cannot be imported outside a browser without faking `window`.

## What Changes

- **Current bar stays highlighted** while playing, whatever control is changed. The staff is rebuilt only when the form or key changes.
- **Bars / chord changed while playing**: bars already played on the current chord count toward the new setting. The chord changes once that many bars have been played on it, not early at the next downbeat.
- **Time changed while playing**: the bar in progress takes the new number of beats. The next downbeat stays a real downbeat, and the chord does not change early.
- **Stop silences everything at once**: the ringing piano chord is cut off, and metronome clicks scheduled ahead of time do not sound.
- **Installed app picks up new versions**: when online, the app's own files are loaded from the network and the offline copy is refreshed. When offline, the app opens from that copy. A forgotten `CACHE` bump no longer leaves installed apps on old code.
- **Code cleanup, no visible change**:
  - `app.js` and `styles.css` are deleted.
  - `peekUpcoming()` and `_advanceChord()` share one next-chord helper.
  - The piano plays from the root and quality in the progression data, not from re-parsed chord names.
  - The engine looks up `AudioContext` when audio first starts, not at import, so Node can import it without a fake `window`.
  - New engine tests cover these.

## Capabilities

### New Capabilities
- `installed-app`: how the installed PWA behaves across releases and connectivity. It opens offline and moves to a new release when one is published and the device is online.

### Modified Capabilities
- `practice-session`: "Stop ends the practice immediately" now also requires that piano and click sound stop at Stop. A new requirement covers changing Bars / chord and Time while playing.
- `chord-display`: a new requirement that the current bar stays highlighted on the staff while playing, through any control change.

## Impact

- `engine.js`:
  - `ChordEngine`: a next-chord helper shared by `peekUpcoming()` and `_advanceChord()`.
  - Bar counting per chord, and the beat wrap in `_scheduler()`.
  - `stop()` silences the piano and the scheduled click oscillators.
  - `_playChord()` takes root and quality.
  - `AudioContext` is looked up lazily.
  - `buildProgression()` also returns each chord's root index and quality. The existing fields stay.
- `index.html`: the `state` handler rebuilds the staff only when the form or key changes.
- `sw.js`: same-origin requests go network-first with a cache fallback. `CACHE` is bumped for this release.
- `tests/`: `engine-stop.test.mjs` stubs `globalThis.AudioContext` instead of `window`, and new engine tests are added.
- `app.js` and `styles.css` are deleted. `README.md` and `CLAUDE.md` are updated: file list, Stop and mid-play behaviour, offline updates, the `CACHE` bump rule, and the `_playChord` description.
- No new dependencies. The smplr CDN and the fonts are still fetched from the network and not cached.
