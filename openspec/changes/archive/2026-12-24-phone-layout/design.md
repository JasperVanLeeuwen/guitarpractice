# Design

## Context

`index.html` picks its layout by width only (960, 720 and 420 px). `html, body` have
`overflow: hidden` and a fixed height, lifted only below 720 px. A phone held sideways is 780 to
915 px wide and about 300 to 350 px high in the browser, so it gets the desktop layout with no
scrolling. Play is the last item of the settings column.

## Goals / Non-Goals

Goals: the requirements in `specs/screen-layout/spec.md`. Non-goals: a new look, a wake lock, any
change to `engine.js`.

## Decisions

### The page may always scroll

`body` gets a minimum height instead of a fixed one, and the desk and page grow with their content.
Where the page fits, nothing changes. Lifting `overflow: hidden` only for phones would leave the same
trap for any other short window.

### Play is pinned with a wrapper

The owner chose a pinned Play over placing it under the chord, where it would scroll away. A
`.play-bar` wrapper holds the button: `display: contents` normally, so the desktop layout is
untouched, and `position: fixed` at the bottom on phones. `position: sticky` doesn't work here,
because `.page` clips its overflow. The desk's bottom padding and the root's `scroll-padding-bottom`
keep the last controls and focused fields clear of the bar.

### What counts as a phone

- Upright: at most 720 px wide, the existing phone breakpoint. A narrow desktop window already gets
  the phone layout, so it gets the pinned Play too.
- Sideways: at most 500 px high and at least 480 px wide, with touch as the main input. The touch
  condition keeps a short desktop window looking as it does now. The width condition keeps an upright
  phone in split screen on the upright layout: two columns don't fit there, and cut controls off.

Sideways keeps two columns (chord left, settings right) above 720 px wide. Up to 720 px there is no
room for both, so the settings go below the chord. The chord is sized by the screen's height and
width. The chord column is `minmax(0, 1fr)`: a plain `1fr` grows with a wide chord and pushed the
settings off the page.

### Pulse above the bars

On phones the pulse is moved above the written-out bars with `order`. In Random mode the bars wrap to
several rows, which would push the pulse under the pinned Play. Neither part takes focus, so the
visual order differing from the document order does no harm.

### Touch sizes follow the input, not the width

`(pointer: coarse)` sets the 48 px minimum, so tablets and an unfolded Fold get it too. The settings
column widens there, because three 48 px buttons and a label don't fit 180 px. The decorative page
curl is hidden there, because it covers Roll the dice.

## Risks / Trade-offs

- In a split-screen window under about 370 px high and 480 px wide, the pulse or next chord can fall
  behind the pinned Play. Everything can still be reached by scrolling.
- The page gets longer on phones. The pinned Play makes that acceptable.
- Checked in Chrome's phone emulation only, not on a real phone or in Samsung Internet. The owner
  checks on their phone after release.
- The repository has no browser tests, and adding a browser test library needs its own decision.
  The checks run from a throwaway script, and their results are recorded in `tasks.md`.
