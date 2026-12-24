# Spec Delta

## Purpose

Defines what the player is told about the piano sound: that it is loading, that it failed to load, and how to try again, so a silent piano is never left unexplained.

## ADDED Requirements

### Requirement: The player sees that the piano is loading
While the piano sound is loading, the practice screen SHALL show a short message under the Piano setting saying so. This SHALL hold whether loading started when the player switched the piano on or when they pressed Play with the piano already on. The message SHALL disappear once the piano is ready to play.

#### Scenario: Switching the piano on for the first time
- **GIVEN** the piano has not been loaded since the app was opened
- **WHEN** the player switches the piano on
- **THEN** a message under the Piano setting says the piano is loading, and it disappears once the piano is ready

#### Scenario: Pressing Play with the piano on
- **GIVEN** the piano is on but has not loaded yet, and the practice is stopped
- **WHEN** the player presses Play and loading starts
- **THEN** the loading message is shown while the practice runs, and it disappears once the piano is ready

#### Scenario: Piano already loaded
- **GIVEN** the piano has loaded earlier in this session
- **WHEN** the player switches the piano off and on again
- **THEN** no loading message is shown

### Requirement: A failed piano is reported and switched off
When the piano sound fails to load, the practice screen SHALL show a message under the Piano setting saying the piano couldn't load, and that the player can check the connection and switch it on again. The Piano setting SHALL switch back to off. The message SHALL stay until the player switches the piano on again.

#### Scenario: Switching the piano on while offline
- **GIVEN** the device has no network connection and the piano has not loaded yet
- **WHEN** the player switches the piano on
- **THEN** after the loading message, the screen says the piano couldn't load, and the Piano setting shows off

#### Scenario: Practice keeps running when the piano fails
- **GIVEN** the practice is running and the piano is loading
- **WHEN** loading fails
- **THEN** the practice keeps running with chords and click as before, the failure message is shown, and the Piano setting shows off

### Requirement: A failed piano can be tried again
After the piano has failed to load, switching it on again SHALL start a new attempt to load it, with the loading message shown again. If that attempt succeeds, the piano SHALL play from the next chord change as usual.

#### Scenario: Retry after the connection comes back
- **GIVEN** the piano failed to load because the device was offline, and the device is now online
- **WHEN** the player switches the piano on again
- **THEN** the loading message replaces the failure message, the piano loads, the message disappears, and the next chord is played on the piano
