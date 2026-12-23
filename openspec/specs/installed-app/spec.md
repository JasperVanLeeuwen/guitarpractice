# installed-app Specification

## Purpose

Defines how the app behaves once installed on a device: it opens without a connection, and it moves to a newly published version without the player reinstalling it or clearing data.

## Requirements

### Requirement: The installed app opens offline
Once the app has been opened online at least once, it SHALL open and run a practice with no network connection: progressions, chord display, tempo and metronome click all work. The piano sound and the web fonts need a connection and are not part of this guarantee.

#### Scenario: Opened in flight mode
- **GIVEN** the app was installed and opened while online
- **WHEN** the player opens it with no network connection
- **THEN** the practice screen loads, and pressing Play runs the practice with the metronome click

### Requirement: The installed app picks up a new version
When a new version of the app has been published and the device is online, the next time the player opens the app it SHALL run the new version. No reinstall, cache clearing or second reload is needed.

#### Scenario: Opened online after a release
- **GIVEN** the app is installed and a new version of the page and engine has since been published
- **WHEN** the player opens the app while online
- **THEN** the new version runs on that open

#### Scenario: Offline copy is refreshed
- **GIVEN** the player has opened the new version online
- **WHEN** they later open the app offline
- **THEN** the new version runs, not the one before it
