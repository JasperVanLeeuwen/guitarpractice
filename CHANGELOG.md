# Changelog

User-visible changes to the app, newest first.

## Unreleased

## v1.3.0 — 2026-12-24

### New

- **Play always within reach on phones.** Play / Stop now stays at the bottom of the screen, with the chord, the next chord and the pulse in view above it.
- **Bigger buttons on touchscreens.** Every button and the tempo field is now large enough to tap comfortably.

### Fixed

- **Selected buttons on phones.** A button you tap now shows as selected straight away; before, it looked unselected until you tapped something else.
- **Phone held sideways.** The app now fits a phone held sideways, and the page scrolls to the settings, Form and Key; before, Play and those rows were off the screen.

## v1.2.0 — 2026-12-24

### New

- **Next chord.** The chord coming next is shown beside the current one, smaller, so you can get ready for the change. Before you press Play it shows the chord you will start with.
- **Random mode.** A new Random option in the Form row plays random chords from the selected key instead of a fixed progression. A Chords row picks which types can come up (major, minor, 7, maj7, m7; major, minor and 7 to start). The same chord never comes twice in a row, and the next-chord display always shows the chord that will actually be played.
- **Piano loading message.** The piano now says when it is loading. If it can't load (for example offline), it switches back off and tells you to check your connection and switch it on again; switching it on again tries again.

### Fixed

- **Stop stops at once.** No chord change, piano chord or click after Stop, even right before a change, and a quick Stop then Play starts a clean run.
- **Changing settings while playing.** Changing Bars / chord keeps the bars already played on the current chord, changing Time applies to the bar in progress without changing the chord early, and the current bar stays highlighted whatever you change.
- **Updates for the installed app.** When opened online, the installed app now always runs the latest version and refreshes its offline copy; no reinstall or cache clearing is needed.

### Under the hood

- The piano library (smplr) is pinned to version 1.3.0 and loaded with its current API, so a new smplr release can't change the app unannounced.
