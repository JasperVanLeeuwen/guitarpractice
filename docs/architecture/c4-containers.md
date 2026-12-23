# Containers: Guitar Chord Practice

The parts of the app that run separately in the browser.

```mermaid
C4Container
  title Container diagram for Guitar Chord Practice

  Person(player, "Guitar player", "Practises chord changes in time")
  System_Ext(fonts, "Google Fonts", "Serves the page's web fonts")

  System_Boundary(app, "Guitar Chord Practice") {
    Container(sw, "Service worker", "JavaScript, Service Worker API", "sw.js: serves app files from the cache")
    Container(page, "Practice page", "HTML, CSS, JavaScript modules", "index.html + engine.js: screen, timing, audio")
    ContainerDb(cache, "Offline cache", "Cache Storage", "Precached app files (ASSETS)")
  }

  Boundary(pianoDeps, "Piano audio", "Loaded on first use") {
    System_Ext(jsdelivr, "jsDelivr CDN", "Serves the smplr audio library")
    System_Ext(samples, "Piano sample host", "Serves the grand-piano audio samples")
  }

  Rel(player, page, "Plays along", "Touch/mouse")
  Rel(page, sw, "Registers", "Service Worker API")
  Rel(sw, cache, "Precaches, serves from", "Cache API")
  Rel(page, jsdelivr, "Imports smplr", "HTTPS")
  Rel(page, samples, "Downloads samples", "HTTPS")
  Rel(page, fonts, "Loads fonts", "HTTPS")

  UpdateRelStyle(page, sw, $offsetX="-45", $offsetY="-35")
  UpdateRelStyle(player, page, $offsetX="-90", $offsetY="-20")
```

## Notes

- **Practice page** is one container: `index.html` (markup, inline styles and the view script) and
  `engine.js` (theory, timing, audio) load together as one page. Its parts are in
  [c4-components-practice-page.md](c4-components-practice-page.md).
- **Service worker** intercepts every request the page makes. Files in the cache are served from it
  (cache first); everything else, including smplr, the samples and the fonts, goes to the network and
  is not cached.
- **Offline cache** holds the files listed in `ASSETS` in `sw.js`, under a cache named by `CACHE`.
  Bumping `CACHE` makes installed apps fetch the new files and drop the old cache.
- `app.js` and `styles.css` are the old version of the app. Nothing loads them, so they are not shown.
