# Proposal

## Why

`engine.js` loads the piano library from `https://cdn.jsdelivr.net/npm/smplr/+esm`, with no version.
jsDelivr resolves that to the newest smplr release, so a new smplr version can reach players on
their next online open without anyone having checked it. The `dependencies` rules in `AGENTS.md`
(agent-toolkit v0.4.0) ask for pinned versions, and the v0.4.0 migration
(`openspec/changes/archive/2026-12-23-migrate-agent-toolkit-v0-4-0/`) left this as a follow-up.

## What Changes

- `_initPiano()` in `engine.js` imports `https://cdn.jsdelivr.net/npm/smplr@1.3.0/+esm`. 1.3.0 is
  the version jsDelivr serves today for the unpinned URL. The bundle at the pinned URL is
  byte-identical to the unpinned one, so players hear no difference.
- A new test fails when `engine.js` imports a jsDelivr npm package without an exact version.
- `README.md` names the pinned smplr version and its license (MIT). `AGENTS.md` says the import
  is pinned and that upgrading means changing the URL and re-checking the API.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The behaviour players rely on is unchanged, and specs do not name libraries, so this
change sets `skip_specs: true`.

## Impact

- Code: one line in `engine.js` (`_initPiano()`).
- Tests: a new `tests/engine-dependencies.test.mjs`.
- Docs: `README.md` (Technical notes), `AGENTS.md` (Piano playback). The C4 model is unchanged.
- Dependencies: smplr is pinned at 1.3.0, which is MIT-licensed and has no dependencies of its own.
  No dependency is added.
- No `CHANGELOG.md` line, because nothing changes for players (see design.md).
