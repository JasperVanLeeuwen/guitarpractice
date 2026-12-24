# screen-layout Specification

## Purpose

Defines what the player can see and reach on each screen size, so the app can be used on a phone in either orientation, on a tablet and on a desktop.

## Requirements

### Requirement: Every control can be reached
On every screen size and orientation, the player SHALL be able to reach every control, by scrolling the page vertically where it doesn't fit the screen. The page SHALL NOT scroll sideways, and nothing SHALL block a control from being used.

#### Scenario: Phone held sideways
- **GIVEN** the app is open on a phone held sideways
- **WHEN** the player scrolls down
- **THEN** the settings, Form, Key and Roll the dice all come into view and can be tapped

#### Scenario: Window too short for the page
- **WHEN** a desktop window is too short to show the whole page
- **THEN** the page scrolls

### Requirement: Playing needs no scrolling on a phone
On a phone, upright or sideways, the Play / Stop button SHALL stay at the bottom of the screen wherever the player has scrolled. With the page at the top, the current chord, the next chord and the pulse SHALL all be visible above it, for every form, key and notation and in Random mode.

#### Scenario: Practising upright
- **GIVEN** the app is open on a phone held upright, at the top of the page
- **WHEN** the player presses Play
- **THEN** the current chord, the next chord, the pulse and Stop are all visible without scrolling

#### Scenario: Turning the phone while playing
- **GIVEN** the practice is running on a phone held upright, at the top of the page
- **WHEN** the player turns the phone sideways
- **THEN** the practice keeps running, and the current chord, the next chord, the pulse and Stop are all visible

#### Scenario: Stopping from the bottom of the page
- **GIVEN** the practice is running and the player has scrolled down to the Key row
- **WHEN** they press Stop
- **THEN** the practice stops, without scrolling first

### Requirement: Controls are large enough to touch
On a device whose main input is touch, every button and the tempo field SHALL be at least 48 by 48 CSS pixels.

#### Scenario: Setting buttons on a phone
- **WHEN** the app is open on a phone
- **THEN** each Time, Bars / chord, Click, Piano, Show, Form, Key and Chords button is at least 48 pixels wide and high
