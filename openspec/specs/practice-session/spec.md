# practice-session Specification

## Purpose

Defines how the practice starts and stops, and what Stop guarantees: once the player presses Stop, no further chord from that run is played or shown.

## Requirements

### Requirement: Stop ends the practice immediately
When the player presses Stop, the app SHALL play no further piano chord and show no further chord change or beat for the run that was stopped, even when a beat was already due within the next fraction of a second. The current chord SHALL show "–" and keep showing it until the practice is started again.

#### Scenario: Stop right before a chord change
- **GIVEN** the practice is running at 200 BPM in 3/4 with 1 bar per chord and the piano on
- **WHEN** the player presses Stop during the last beat before a chord change
- **THEN** no further piano chord is played, the current chord shows "–" and stays "–", and no beat indicator lights up

#### Scenario: Stop during the chord-change animation
- **GIVEN** the practice is running and a chord change has just started animating
- **WHEN** the player presses Stop before the new chord has appeared
- **THEN** the current chord shows "–", fully visible, and is not replaced by the chord that was animating in

#### Scenario: Upcoming chord after stopping right before a chord change
- **GIVEN** the ii–V–I progression in C is running with any chord current
- **WHEN** the player presses Stop during the last beat before a chord change
- **THEN** the upcoming chord shows Dm7

### Requirement: A new run starts clean
When the player presses Play after Stop, the new run SHALL begin from the chord the upcoming chord showed before Play (for a fixed form, the first chord of the selected progression), and nothing left over from the previous run SHALL be played or shown in it, however quickly Play follows Stop.

#### Scenario: Quick Stop then Play
- **GIVEN** the ii–V–I progression in C is running at 200 BPM in 3/4 with 1 bar per chord
- **WHEN** the player presses Stop right before a chord change and presses Play again immediately
- **THEN** the first chord shown and played in the new run is Dm7, and no chord from the previous run appears or sounds

#### Scenario: Quick Stop then Play in Random mode
- **GIVEN** Random mode is running at 200 BPM in 3/4 with 1 bar per chord
- **WHEN** the player presses Stop right before a chord change and presses Play again immediately
- **THEN** the first chord shown and played in the new run is the chord the upcoming chord showed after Stop, and no chord from the previous run appears or sounds
