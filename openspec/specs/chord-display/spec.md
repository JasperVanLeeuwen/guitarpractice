# chord-display Specification

## Purpose

Defines what the practice screen shows about the chords of the selected progression, so the player always knows which chord to play now and which one comes next.

## Requirements

### Requirement: Upcoming chord is shown while playing
While the practice is running, the screen SHALL show the upcoming chord: the chord that will be played at the next chord change. It SHALL be shown next to the current chord and be visibly secondary to it (smaller and labelled as the next chord).

#### Scenario: First chord of the progression is playing
- **GIVEN** the ii–V–I progression in C is running
- **WHEN** Dm7 is the current chord
- **THEN** the upcoming chord shows G7

#### Scenario: Last chord wraps to the first
- **GIVEN** the ii–V–I progression in C is running
- **WHEN** Cmaj7 is the current chord
- **THEN** the upcoming chord shows Dm7

#### Scenario: Visually secondary
- **WHEN** the practice is running
- **THEN** the upcoming chord is rendered smaller than the current chord and carries a "next" label

### Requirement: Upcoming chord changes together with the current chord
At each chord change, the upcoming chord SHALL update at the same moment the current chord changes, never before it.

#### Scenario: Chord change on the downbeat
- **GIVEN** the ii–V–I progression in C is running with Dm7 current and G7 upcoming
- **WHEN** the next chord change happens
- **THEN** the current chord shows G7 and the upcoming chord shows Cmaj7, and both update at the same time

### Requirement: Upcoming chord follows the chord/degree toggle
The upcoming chord SHALL use the same notation as the current chord: chord names when the Show toggle is set to "chord", Roman numeral degrees when it is set to "degree".

#### Scenario: Degree mode
- **GIVEN** the ii–V–I progression is running with the Show toggle set to "degree"
- **WHEN** ii is the current chord
- **THEN** the upcoming chord shows V

#### Scenario: Toggling while running
- **GIVEN** the ii–V–I progression in C is running in chord mode with G7 upcoming
- **WHEN** the player switches the Show toggle to "degree"
- **THEN** the upcoming chord immediately shows V, without waiting for the next chord change

### Requirement: Upcoming chord reflects a progression change while playing
When the player selects a different progression or key while the practice is running, the upcoming chord SHALL immediately show the chord the next chord change will play: for a fixed form, the first chord of the newly selected progression; in Random mode, a chord drawn from the newly selected key's chords.

#### Scenario: Key changed mid-progression
- **GIVEN** the ii–V–I progression in C is running with Dm7 current and G7 upcoming
- **WHEN** the player selects the key F
- **THEN** the upcoming chord immediately shows Gm7, and Dm7 stays the current chord until the next chord change

#### Scenario: Roll the dice while playing
- **GIVEN** the practice is running
- **WHEN** the player presses "Roll the dice" and a new progression and key are selected
- **THEN** the upcoming chord immediately shows the first chord of the new progression in the new key

#### Scenario: Random selected while playing
- **GIVEN** the ii–V–I progression in C is running with Dm7 current
- **WHEN** the player selects "Random"
- **THEN** the upcoming chord immediately shows one of the chords Random mode can play in C, and Dm7 stays the current chord until the next chord change

### Requirement: Upcoming chord previews the first chord when stopped
When the practice is not running, the upcoming chord SHALL show the chord the run will start with: for a fixed form, the first chord of the selected progression in the selected key; in Random mode, the chord drawn for the start of the run. It SHALL update as soon as the player selects a different progression or key.

#### Scenario: Initial screen
- **WHEN** the app opens with the ii–V–I progression in C selected
- **THEN** the current chord shows "–" and the upcoming chord shows Dm7

#### Scenario: Selection changed while stopped
- **GIVEN** the practice is stopped
- **WHEN** the player selects the I–IV–V progression in G
- **THEN** the upcoming chord shows G

#### Scenario: After pressing Stop
- **GIVEN** the ii–V–I progression in C is running with any chord current
- **WHEN** the player presses Stop
- **THEN** the current chord shows "–" and the upcoming chord shows Dm7

#### Scenario: Random mode stopped
- **GIVEN** the practice is stopped
- **WHEN** the player selects "Random" in C
- **THEN** the current chord shows "–" and the upcoming chord shows one of the chords Random mode can play in C

### Requirement: Current bar stays highlighted while playing
While the practice is running, the staff SHALL keep highlighting the bar of the current chord, and the bar counter SHALL keep showing its position. This SHALL hold through any control change that does not select a new form or key: tempo, Time, Bars / chord, Click, Piano and Show.

#### Scenario: Tempo changed while playing
- **GIVEN** the ii–V–I progression in C is running with G7 current, so bar 2 of the staff is highlighted
- **WHEN** the player types a new tempo
- **THEN** bar 2 stays highlighted and the bar counter still shows "bar 2/3"

#### Scenario: Click or piano switched while playing
- **GIVEN** the practice is running with a chord current
- **WHEN** the player switches Click or Piano on or off, or changes Time or Bars / chord
- **THEN** the current chord's bar stays highlighted

#### Scenario: New form or key while playing
- **GIVEN** the practice is running
- **WHEN** the player selects a different form or key
- **THEN** the staff shows the new progression with no bar highlighted until its first chord starts at the next chord change
