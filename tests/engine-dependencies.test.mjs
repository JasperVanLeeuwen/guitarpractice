// Third-party code loaded from jsDelivr must name an exact version (AGENTS.md, Dependencies:
// "Pin and lock"), so a new release cannot reach players until someone upgrades it on purpose.
// Covers literal https://cdn.jsdelivr.net/npm/ URLs in engine.js only: a URL built at run time, or
// one on another CDN, is not seen (if smplr moves, the first test below fails).
// Run from the repo root: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../engine.js', import.meta.url), 'utf8');
const cdnUrls = source.match(/https:\/\/cdn\.jsdelivr\.net\/npm\/[^'"`\s)]+/g) ?? [];

test('engine.js loads at least one package from jsDelivr', () => {
  // Without this, removing or renaming the import would let the pin test below pass vacuously.
  assert.ok(cdnUrls.length > 0, 'no https://cdn.jsdelivr.net/npm/ URL found in engine.js');
});

test('every jsDelivr npm import in engine.js is pinned to an exact version', () => {
  // <package> or @scope/<package>, then @MAJOR.MINOR.PATCH (optionally a prerelease), then / or end.
  const pinned = /^https:\/\/cdn\.jsdelivr\.net\/npm\/(@[^/@]+\/)?[^/@]+@\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\/|$)/;
  const unpinned = cdnUrls.filter(url => !pinned.test(url));
  assert.deepEqual(unpinned, [], `unpinned jsDelivr imports: ${unpinned.join(', ')}`);
});
