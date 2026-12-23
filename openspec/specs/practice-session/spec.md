# practice-session Specification

## Purpose

Defines how the practice starts and stops, and what Stop guarantees: once the player presses Stop, no further chord from that run is played or shown.

## Requirements

### Requirement: Stop ends the practice immediately
When the player presses Stop, the app SHALL play no further piano chord and show no further chord change or beat for the run that was stopped, even when a beat was already due within the next fraction of a second. The piano chord that is sounding and any metronome click not yet heard SHALL fall silent at Stop. The current chord SHALL show "–" and keep showing it until the practice is started again.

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

#### Scenario: Piano chord is cut off at Stop
- **GIVEN** the practice is running with the piano on at 2 bars per chord, and a chord has just started sounding
- **WHEN** the player presses Stop
- **THEN** the piano falls silent at once instead of ringing to the end of the chord

#### Scenario: No click after Stop
- **GIVEN** the practice is running with the click on
- **WHEN** the player presses Stop just before a beat
- **THEN** no click sounds for that beat or any later one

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

### Requirement: Changing bars per chord while playing keeps the chord's progress
When the player changes Bars / chord while the practice is running, the bars already played on the current chord SHALL count toward the new setting. The chord SHALL change at the first downbeat by which it has been played for at least the new number of bars, and not earlier.

#### Scenario: More bars per chord
- **GIVEN** the practice is running at 2 bars per chord and Dm7 is in its second bar
- **WHEN** the player selects 4 bars per chord
- **THEN** Dm7 is played for two more bars, and G7 starts on the downbeat after Dm7's fourth bar

#### Scenario: Fewer bars per chord
- **GIVEN** the practice is running at 4 bars per chord and Dm7 is in its second bar
- **WHEN** the player selects 1 bar per chord
- **THEN** G7 starts on the next downbeat

### Requirement: Changing the time signature while playing keeps the beat
When the player changes Time while the practice is running, the bar in progress SHALL take the new number of beats. Every bar SHALL start on a downbeat, accented if the click is on. A changed time signature SHALL NOT by itself make the chord change early.

#### Scenario: From 4/4 to 3/4 mid-bar
- **GIVEN** the practice is running in 4/4 at 1 bar per chord, with Dm7 current and its bar on beat 2
- **WHEN** the player selects 3/4
- **THEN** that bar ends after beat 3, G7 starts on the next beat as a downbeat, and the pulse shows 3 dots

#### Scenario: From 3/4 to 4/4 mid-bar
- **GIVEN** the practice is running in 3/4 at 1 bar per chord, with Dm7 current and its bar on beat 2
- **WHEN** the player selects 4/4
- **THEN** that bar continues to beat 4, and G7 starts on the beat after it as a downbeat
