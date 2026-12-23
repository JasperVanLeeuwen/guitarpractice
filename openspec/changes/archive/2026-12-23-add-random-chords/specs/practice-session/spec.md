## MODIFIED Requirements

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
