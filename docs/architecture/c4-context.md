# System context: Guitar Chord Practice

Who uses the app and what it depends on outside itself.

```mermaid
C4Context
  title System context diagram for Guitar Chord Practice

  Person(player, "Guitar player", "Practises chord changes in time")
  System(app, "Guitar Chord Practice", "PWA: shows chords on the beat, clicks, plays piano")

  System_Ext(jsdelivr, "jsDelivr CDN", "Serves the smplr audio library")
  System_Ext(samples, "Piano sample host", "Serves the grand-piano audio samples")
  System_Ext(fonts, "Google Fonts", "Serves the page's web fonts")

  Rel(player, app, "Plays along", "Browser")
  Rel(app, jsdelivr, "Imports smplr", "HTTPS")
  Rel(app, samples, "Downloads samples", "HTTPS")
  Rel(app, fonts, "Loads fonts", "HTTPS")

  UpdateRelStyle(player, app, $offsetX="-40", $offsetY="-30")
  UpdateRelStyle(app, jsdelivr, $offsetX="-60", $offsetY="-20")
  UpdateRelStyle(app, samples, $offsetX="10", $offsetY="-10")
  UpdateRelStyle(app, fonts, $offsetX="-40", $offsetY="40")
```

## Notes

- The app runs entirely in the player's browser. There is no backend; any static file server can host it.
- Everything outside the app is optional at run time. Once installed, the app works offline; only the
  piano (smplr and its samples) and the fonts need a connection. The service worker does not cache them.
- The sample host is whatever smplr's `SplendidGrandPiano` loads from by default; the app does not
  configure it.
