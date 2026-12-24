# Design

## Context

See proposal.md for why. `_initPiano()` runs a dynamic `import()` of smplr's jsDelivr `+esm`
bundle the first time the piano is needed. It then calls `new mod.SplendidGrandPiano(audioCtx)`
and awaits `.load`. `_playChord()` keeps what `piano.start({ note, velocity })` returns and calls
those values to release the chord. `stop()` calls `piano.stop()`.

What was checked on 2026-12-24:

- `https://data.jsdelivr.com/v1/packages/npm/smplr/resolved` reports 1.3.0. The unpinned `+esm`
  response carries `X-JSD-Version: 1.3.0`, and its body is byte-identical to
  `https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm`.
- In smplr 1.3.0's `dist/index.d.ts`, `SplendidGrandPiano` is an `InstrumentFactory`. It can be
  called as a function or with `new`; the `new` form is marked deprecated "for compatibility with
  pre-1.0 examples". The instance has `readonly load: Promise` (deprecated in favour of `ready`, kept for
  compatibility), `start(event): NoteHandle` and `stop(target?)`. A `NoteHandle` is a callable `StopFn`, so the engine's `release?.()` works.
- smplr 1.3.0's `package.json` says `"license": "MIT"` and lists no dependencies. The bundle
  imports no other modules. The package ships no LICENSE file; the license comes from
  `package.json` and the upstream repository (github.com/danigb/smplr).
- The bundle loads the piano samples from `https://smpldsnds.github.io/sfzinstruments-splendid-grand-piano/samples`,
  which is not versioned.

## Goals / Non-Goals

**Goals:**

- Pin the import to the version players get today, so nothing changes until someone upgrades it
  on purpose.
- Have a test that fails if the import goes back to being unpinned.

**Non-Goals:**

- Pinning or caching the sample host or the web fonts.
- Replacing the deprecated `new SplendidGrandPiano(...)` and `.load` with a plain call and `.ready`. Both forms work in
  1.3.0, and changing the call is a code change of its own.
- Self-hosting smplr, or caching it in the service worker.

## Decisions

1. **Pin to `smplr@1.3.0/+esm`.** This is what the unpinned URL serves now, and both URLs return
   the same bytes. Alternatives:
   - A range such as `smplr@1/+esm` would still let new releases through unchecked, which is what
     the rule exists to prevent.
   - Vendoring the bundle into the repo would change the offline story (`installed-app` excludes
     the piano from the offline guarantee) and the service worker's `ASSETS`. That would be a
     bigger change than this one.
2. **No Subresource Integrity.** jsDelivr documents that `+esm` files are generated and must not be
   used with SRI, and a dynamic `import()` cannot carry an `integrity` value anyway. An exact
   version on jsDelivr's npm path is the pin.
3. **Keep the `new` call and `await .load`.** Both are deprecated in 1.3.0 but still supported,
   and the browser check (tasks.md 2.1) confirms that they work. Switching to
   `SplendidGrandPiano(ctx)` and `await .ready` is noted as a follow-up.
4. **Test by reading `engine.js`.** `tests/engine-dependencies.test.mjs` finds every
   `cdn.jsdelivr.net/npm/` URL in `engine.js` and asserts that each names `<package>@X.Y.Z`. It
   also asserts that at least one such URL exists, so the test cannot pass vacuously. Node cannot
   import `https:` URLs. Intercepting the import with module hooks to see the requested URL would
   be much heavier than the one-line change it guards. The check covers any future jsDelivr import
   too.
5. **No `CHANGELOG.md` line and no ADR.** The decisions-and-changelog rules ask for a line only for
   user-visible changes, and players hear the same bundle. The repository has no `CHANGELOG.md`
   yet, so none is created for this change. Pinning applies an existing rule rather than making a
   lasting decision of its own, so this file is enough.

C4 model unchanged. The diagrams name jsDelivr and smplr without a version, and no container,
component, outside service or relationship is added, removed or rewired.

## Risks / Trade-offs

- [smplr fixes stop reaching players automatically] → This is the intended trade. `AGENTS.md` says
  how to upgrade: change the version in the URL, check the license, re-check `start()`, `stop()` and the returned stop
  functions, and check the piano in a browser.
- [Samples still come from an unversioned host] → No change from today. The sample host is outside
  this change's scope, and the C4 context notes already say the app does not configure it.
- [jsDelivr drops or rebuilds the `+esm` bundle for 1.3.0] → jsDelivr serves published npm
  versions permanently. A rebuilt bundle comes from the same published files. If loading fails,
  the engine's existing error path warns and leaves the piano off.

## Migration Plan

None. Players get the same bundle on their next online open. To roll back, revert the commit.
