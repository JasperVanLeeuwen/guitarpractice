# Spec Delta

## ADDED Requirements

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
