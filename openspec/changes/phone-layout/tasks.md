# Tasks

## 1. Checks first

- [x] 1.1 Write a throwaway script that drives Chrome's phone emulation and checks each scenario of
  `specs/screen-layout/spec.md` at 360×660, 360×756, 412×785, 780×300, 915×350 and 768×800 (touch),
  for every form and key, both notations, and Random mode with all chord types on. Run it on the
  current page and verify that it fails on landscape, touch sizes and Play.

  Done 2026-12-24, headless Chrome 159 over DevTools from Node 24, no new dependencies. On the old
  page 15 checks failed: touch sizes everywhere, Play off the first screen on every phone size, and
  controls that could not be reached sideways and in a 1280×500 window.

## 2. Layout

- [x] 2.1 Let the page scroll wherever it doesn't fit (design: "The page may always scroll").
- [x] 2.2 Wrap Play in `.play-bar` and pin it on phones, with the smaller title and the pulse above
  the bars.
- [x] 2.3 Add the sideways phone layout.
- [x] 2.4 Add the 48 px touch sizes.
- [x] 2.5 Verify that the script passes at every size, and look at a screenshot of each.

  Done 2026-12-24: every check passes at all six sizes, with 1176 chord, next chord and notation
  combinations at each of the five phone sizes. Rotating while playing and Stop from the bottom of
  the page pass too. Screenshots were looked at for 360×660, 780×300 and 768×800.
- [x] 2.6 Verify that the page with a mouse at 1280×900 and 1920×1080 looks the same as before.

  Done 2026-12-24: 122 pixels differ in each full screenshot. At 1280×900 they are all in the tempo
  field's number, and in a fresh desktop window that field is identical on both pages, so that
  difference comes from the script switching out of phone mode. The layout is the same.

## 3. Docs and final checks

- [x] 3.1 Update `README.md`, the View section of `AGENTS.md` (outside the managed block) and
  `CHANGELOG.md`.
- [x] 3.2 Run `node --test`, `openspec validate phone-layout --strict` and the toolkit's `check`, and
  record the output here.

  Done 2026-12-24: `Change 'phone-layout' is valid`; `check: ok: agent-toolkit v0.5.1 (4457e75), 18
  generated files and the AGENTS.md block match`. `node --test`: one run, made while Chrome was
  busy alongside it, had 55 pass and 1 fail (which test was not captured); the next four had 56
  pass, 0 fail. `engine.js` and `tests/` are identical to `main`.

## 4. Review fixes

- [x] 4.1 Keep an upright phone in split screen on the upright layout (review, blocking). Check
  320×480, 360×400, 360×330, 412×420 and 480×320, seen failing first.
- [x] 4.2 Keep a hovered Play inside its bar in a narrow desktop window. Check at 700×800, seen
  failing first.
- [x] 4.3 Fit long degrees (IVmaj7) on a 320 px wide phone, found by the 320×480 check.
- [x] 4.4 Keep the settings on the page whatever chord shows (second review, blocking): on phones
  480 to 770 px wide held sideways, a wide chord pushed them off. Check every button with every
  chord showing, including the widest Random pairs, also at 568×320, 640×360, 667×375, 480×480,
  740×360, 768×500, 844×390 and 721×800. Seen failing first.
- [x] 4.5 Wrap the written-out bars on phones up to 340 px wide, and keep the widest chord clear of
  the settings on touch tablets 721 to 767 px wide. Both found by the check of 4.4.
- [x] 4.6 Rerun every check. Done 2026-12-24: all pass at the nineteen touch sizes and three mouse
  sizes, with the hover check.

## Workflow follow-up

- Get a review (`reviewer` role) and fix the blocking findings.
- Stop for the owner's approval before archiving, merging or pushing.
