# Containers: Guitar Chord Practice

The parts of the app that run separately in the browser.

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

## Notes

- **Practice page** is one container: `index.html` (markup, inline styles and the view script) and
  `engine.js` (theory, timing, audio) load together as one page. Its parts are in
  [c4-components-practice-page.md](c4-components-practice-page.md).
- **Service worker** answers the page's same-origin GET requests, which are the app's own files. It fetches each
  one from the network first (`cache: 'no-cache'`, so the browser's HTTP cache can't hand back an old copy),
  stores the fresh response in the offline cache and returns it. When the network fails it serves the
  cached copy. An installed app therefore runs the latest version on its next online open. Cross-origin
  requests (smplr, the samples, the fonts) are not intercepted and not cached.
- **Offline cache** holds the files listed in `ASSETS` in `sw.js`, precached at install with
  `cache: 'reload'`, under a cache named by `CACHE`, and is refreshed by every online request. Bump
  `CACHE` only when `ASSETS` changes; content changes need no bump.
