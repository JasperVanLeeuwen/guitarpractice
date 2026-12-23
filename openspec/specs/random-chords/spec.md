# random-chords Specification

## Purpose

Defines Random mode: instead of following a fixed form, each chord change plays a chord picked at random from the diatonic chords of the selected key, limited to the chord qualities the player has switched on.

## Requirements

### Requirement: Random is a form
The Form row SHALL offer a "Random" option next to the fixed forms. Selecting it SHALL turn Random mode on; selecting any fixed form SHALL turn it off. The Key row SHALL keep working in Random mode, and "Roll the dice" SHALL keep picking a fixed form and a key.

#### Scenario: Selecting Random
- **GIVEN** the ii–V–I form in C is selected
- **WHEN** the player selects "Random"
- **THEN** the Random chip is highlighted, no fixed form chip is highlighted, and the key stays C

#### Scenario: Back to a fixed form
- **GIVEN** Random mode is on in C
- **WHEN** the player selects I–IV–V
- **THEN** Random mode is off and the I–IV–V form in C is selected

#### Scenario: Roll the dice from Random mode
- **GIVEN** Random mode is on
- **WHEN** the player presses "Roll the dice"
- **THEN** a fixed form and a key are selected and Random mode is off

### Requirement: The player chooses the chord qualities
In Random mode the app SHALL show a Chords row with one chip each for major, minor, 7, maj7 and m7, which the player can switch on and off. Major, minor and 7 SHALL be on by default. At least one quality SHALL stay on: switching off the last one SHALL have no effect. The Chords row SHALL be hidden when a fixed form is selected.

#### Scenario: Default qualities
- **WHEN** the player selects "Random" for the first time
- **THEN** the Chords row is shown with major, minor and 7 on, and maj7 and m7 off

#### Scenario: Last quality cannot be switched off
- **GIVEN** Random mode is on with only minor switched on
- **WHEN** the player taps the minor chip
- **THEN** minor stays on

#### Scenario: Hidden for fixed forms
- **WHEN** a fixed form is selected
- **THEN** the Chords row is not shown

### Requirement: Random chords are diatonic to the key
In Random mode, the chords that can come up SHALL be the diatonic chords of the selected major key whose quality is switched on: major I, IV, V; minor ii, iii, vi; 7 V7; maj7 Imaj7, IVmaj7; m7 iim7, iiim7, vim7. The diminished vii chord SHALL NOT come up.

#### Scenario: Default qualities in C
- **GIVEN** Random mode is on in C with major, minor and 7 on
- **THEN** the chords that can come up are C, Dm, Em, F, G, G7 and Am

#### Scenario: Seventh chords only, in F
- **GIVEN** Random mode is on in F with only maj7 and m7 on
- **THEN** the chords that can come up are Fmaj7, Gm7, Am7, Bbmaj7 and Dm7

#### Scenario: Every key
- **GIVEN** Random mode is on with major on
- **WHEN** the player selects any of the 12 keys
- **THEN** the chords that can come up are the I, IV and V major chords of that key, named with the app's note spellings

### Requirement: No chord twice in a row
In Random mode, each chord change SHALL play a chord picked at random from the chords that can come up, other than the current chord. When only one chord can come up, that chord SHALL be played at every change.

#### Scenario: Consecutive changes differ
- **GIVEN** Random mode is running in C with major, minor and 7 on
- **WHEN** any chord change happens
- **THEN** the new chord differs from the chord before it

#### Scenario: Only one chord possible
- **GIVEN** Random mode is running in C with only 7 on
- **WHEN** any chord change happens
- **THEN** the chord is G7

### Requirement: Upcoming chord is the chord played next
In Random mode, the upcoming chord SHALL be the chord that the next chord change will play. When stopped, it SHALL be the chord the run will start with when the player presses Play.

#### Scenario: Upcoming chord is played
- **GIVEN** Random mode is running with the piano on and G upcoming
- **WHEN** the next chord change happens
- **THEN** the current chord shows G and the piano plays G

#### Scenario: Preview before Play
- **GIVEN** Random mode is stopped with Am upcoming
- **WHEN** the player presses Play
- **THEN** the first chord shown and played is Am

### Requirement: Key or quality change redraws the upcoming chord
In Random mode, when the player changes the key or the chord qualities, the upcoming chord SHALL immediately be redrawn from the new set of chords. While running, the current chord SHALL stay until the next chord change, which plays the redrawn upcoming chord.

#### Scenario: Key changed while running
- **GIVEN** Random mode is running in C with Dm current
- **WHEN** the player selects the key G
- **THEN** the upcoming chord immediately shows a chord from G's set, Dm stays current, and the next change plays that upcoming chord

#### Scenario: Quality switched off
- **GIVEN** Random mode is stopped in C with G7 upcoming
- **WHEN** the player switches 7 off
- **THEN** the upcoming chord immediately shows a chord from C, Dm, Em, F, G and Am

### Requirement: Degree notation in Random mode
In Random mode, the Show toggle SHALL work for the current and the upcoming chord. In degree notation, seventh chords SHALL carry their suffix (V7, Imaj7, IVmaj7, iim7, iiim7, vim7) and triads SHALL be shown as I, ii, iii, IV, V, vi.

#### Scenario: Dominant and major V look different
- **GIVEN** Random mode is running in C with the Show toggle set to "degree"
- **WHEN** G7 is the current chord and G is upcoming
- **THEN** the current chord shows V7 and the upcoming chord shows V

### Requirement: Staff and counter in Random mode
In Random mode, the staff SHALL show the chords that can come up in scale order, a triad before its seventh chord, each with its degree, with the current chord highlighted while running. The exercise name SHALL read "Random" with the key, and the counter SHALL show how many chords have been played in the current run.

#### Scenario: Staff while running
- **GIVEN** Random mode is running in C with major, minor and 7 on
- **WHEN** Em is the current chord and it is the fifth chord of the run
- **THEN** the staff shows C, Dm, Em, F, G, G7 and Am in that order, with Em highlighted, the exercise reads "Random" "in C", and the counter shows chord 5

#### Scenario: Staff when stopped
- **GIVEN** Random mode is stopped
- **THEN** the staff shows the chords that can come up with none highlighted, and the counter shows "·"
