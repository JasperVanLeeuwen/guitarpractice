# Tasks

## 1. Checks first

- [ ] 1.1 Write a throwaway script that drives Chrome's phone emulation and checks each scenario of
  `specs/screen-layout/spec.md` at 360×660, 360×756, 412×785, 780×300, 915×350 and 768×800 (touch),
  for every form and key, both notations, and Random mode with all chord types on. Run it on the
  current page and verify that it fails on landscape, touch sizes and Play.

## 2. Layout

- [ ] 2.1 Let the page scroll wherever it doesn't fit (design: "The page may always scroll").
- [ ] 2.2 Wrap Play in `.play-bar` and pin it on phones, with the smaller title and the pulse above
  the bars.
- [ ] 2.3 Add the sideways phone layout.
- [ ] 2.4 Add the 48 px touch sizes.
- [ ] 2.5 Verify that the script passes at every size, and look at a screenshot of each.
- [ ] 2.6 Verify that the page with a mouse at 1280×900 and 1920×1080 looks the same as before.

## 3. Docs and final checks

- [ ] 3.1 Update `README.md`, the View section of `AGENTS.md` (outside the managed block) and
  `CHANGELOG.md`.
- [ ] 3.2 Run `node --test`, `openspec validate phone-layout --strict` and the toolkit's `check`, and
  record the output here.

## Workflow follow-up

- Get a review (`reviewer` role) and fix the blocking findings.
- Stop for the owner's approval before archiving, merging or pushing.
