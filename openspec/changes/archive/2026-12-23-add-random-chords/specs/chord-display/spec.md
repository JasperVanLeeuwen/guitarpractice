## MODIFIED Requirements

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
