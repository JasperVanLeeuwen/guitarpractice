# Proposal

## Why

On a phone held sideways the app can't be used: the page gets the desktop layout, which doesn't
scroll, so Play, Form and Key are off the screen. Upright, Play sits about 780 px down the page, so
the player can't see the chord and stop the practice without scrolling. The setting buttons are
about 24 px high, half of what Android recommends for touch.

## What Changes

- On phones, upright and sideways, Play / Stop is pinned to the bottom of the screen. The current
  chord, the next chord and the pulse show above it without scrolling.
- The page scrolls whenever it doesn't fit the screen, so no control is ever out of reach.
- On touchscreens every button and the tempo field is at least 48 × 48 px.
- On phones the title area shrinks to its title, and the pulse moves above the written-out bars.
- With a mouse the page looks as it did, except that a window too short for it now scrolls.

Out of scope: keeping the screen awake, and clicks that come late on slow phones.

## Capabilities

### New Capabilities

- `screen-layout`: what stays visible and reachable on each screen size, and how large touch
  controls are.

### Modified Capabilities

None.

## Impact

- Code: `index.html` only (styles, and a wrapper element around the Play button).
- Docs: `README.md`, the View section of `AGENTS.md`, `CHANGELOG.md`. The C4 model doesn't change.
- Dependencies: none. The service worker's `ASSETS` list is unchanged.
