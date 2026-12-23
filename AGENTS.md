# Agent instructions

For agents and people working in this repository. This repository's own facts and rules are in
the sections below. The shared rules from agent-toolkit are in the managed block at the end; do
not edit between its markers.

## Commands

- Run: serve the repo root over HTTP (`npx serve .` or `python -m http.server`) and open `index.html`. No build step, no package manager. `file://` does not work: the page's module script imports `./engine.js`.
- Test: `node --test` from the repo root (Node's built-in runner discovers `tests/*.test.mjs`; no dependencies). The tests cover `engine.js` only; check `index.html` changes in a browser.
- Agent setup check: `python <toolkit>/agent-toolkit.py check` must exit 0 before every merge. `<toolkit>` is a clone of the release pinned in `.agents/toolkit.json`, outside the repository: `git clone --quiet --depth 1 --branch v0.3.0 https://github.com/JasperVanLeeuwen/coding.git <toolkit>`. On Windows, `py` works in place of `python`. The generated files (the managed block below, `CLAUDE.md`, `.agents/toolkit.lock.json`, `.claude/skills/c4-architecture/`, `.agents/skills/c4-architecture/`, `.claude/agents/reviewer.md`, `.agents/roles/reviewer.md`) are changed in the toolkit and upgraded with `python <toolkit>/agent-toolkit.py upgrade <ref>`, never by hand.

## Architecture

What the app does for the player, and the file list, are in `README.md`. Required behaviour is in `openspec/specs/`. The structure is drawn as a C4 model in `docs/architecture/` (Mermaid: context, containers, and the components of the practice page).

The live app is two files: `index.html` (markup, inline `<style>`, and an inline module script that is the view layer) and `engine.js` (all music theory, timing and audio).

### engine.js

Exports `NOTES`, `PROGRESSION_TYPES`, `CHORD_INTERVALS`, `buildProgression()`, the Random-mode helpers (`RANDOM_FORM_ID`, `DIATONIC_CHORDS`, `buildRandomPool()`, `pickRandomChord()`) and the `ChordEngine` class. The engine knows nothing about the DOM; the view subscribes with `engine.on(event, fn)` to `state`, `beat` and `chord` events (the engine also emits `pianoStatus`, which the view does not use) and calls setters (`setBpm`, `selectProgression`, `toggle`, …).

**Music theory** — `NOTES` (12 chromatic notes) and `PROGRESSION_TYPES` (each step is semitone offset + chord quality + Roman numeral). `buildProgression(typeId, keyIndex)` computes the chords on the fly from intervals (names, degrees, and each chord's root pitch class and quality); nothing is hardcoded per key.

**Random mode** — selected as form id `'random'` (`RANDOM_FORM_ID`), which is not in `PROGRESSION_TYPES`. `buildRandomPool(keyIndex, qualities)` filters `DIATONIC_CHORDS` (the major key's chords, in staff order, degrees with seventh suffix) by `state.randomQualities` and returns the same shape as `buildProgression()`. `selectedProgression()` gives the pool or the fixed form for the current selection; use it instead of calling `buildProgression()` with the selection.

**Timing engine** — Web Audio lookahead scheduler: `setInterval` fires every 25 ms and `_scheduler()` looks 100 ms ahead. `_scheduleClick()` places metronome oscillators at exact `AudioContext` times; `_onBeatVisual()` is queued with `setTimeout` for the same beat time. Each queued beat carries the run id (`_runId`, changed by `start()` and `stop()`) and is dropped if the run has ended, so Stop takes effect immediately.

**Chord advancement** — `_onBeatVisual` → `_transitionToNextChord` → `_advanceChord`. Chord changes happen on a downbeat once the current chord has had `measuresPerChord` bars; `measureCount` counts the bars played on the current chord, so changing Bars / chord while running keeps the chord's progress. `_scheduler()` wraps the beat number when it queues a beat, so a Time change applies to the bar in progress. `_nextChordPosition()` decides where the next change goes; `peekUpcoming()` reports it and `_advanceChord()` moves there, so the two cannot disagree. In Random mode `_nextChordPosition()` draws the next chord once, on the first ask, into `_randomNext` (never the chord playing now, `_lastChord`), and `_advanceChord()` plays exactly that; `selectProgression()`, `toggleRandomQuality()` and `stop()` clear it, `start()` keeps it so a run begins with the previewed chord. Tests replace `engine.random` (default `Math.random`).

**Piano playback** — `SplendidGrandPiano` from [smplr](https://github.com/danigb/smplr), loaded with a dynamic `import()` from jsDelivr by `_initPiano()` on first use (Piano toggled on, or Play with piano on). `_playChord(root, quality)` takes the chord's root and quality from the progression, maps the quality to intervals via `CHORD_INTERVALS`, builds MIDI notes from C3 (MIDI 48) and calls `piano.start()` with no duration. It keeps the stop functions `piano.start()` returns; `_transitionToNextChord()` releases them before the next chord starts, so a chord is held until the next change whatever the settings do in between. `stop()` calls `piano.stop()`.

**State** — single `state` object (bpm, time signature, measuresPerChord, progression/key selection, toggles, `isRunning`). A progression/key change while running takes effect at the next chord change by resetting `currentChordIndex = -1` and `measureCount = 0`.

### View (index.html)

No framework; the DOM is updated imperatively from engine events. A chord change (`transition: true`) runs a 180 ms swap animation before the new chord and the upcoming chord are written; `swapPending` holds back upcoming-chord renders during it, and `swapRun` cancels a swap interrupted by Stop.

### PWA

`sw.js` precaches `ASSETS` at install and serves same-origin GET requests network-first (`cache: 'no-cache'`), storing each fresh response in `CACHE` and falling back to it offline. An installed PWA therefore runs the latest `index.html` and `engine.js` on its next online open without a cache bump. Bump `CACHE` when the `ASSETS` list changes. Cross-origin requests (the smplr CDN and its samples, the web fonts) are not intercepted and not cached.

## Conventions

These are this repository's own rules. Where one differs from the managed block below, this one wins.

- **README.** When a change adds, removes or renames a user-visible feature or a file, update `README.md` too.
- **Carrying out an OpenSpec change.** Work through its `tasks.md` with `openspec-apply-change`. Do not use `superpowers:executing-plans` or `superpowers:subagent-driven-development` for an OpenSpec change. This differs from the Superpowers section below, which offers them for carrying out the plan.
- **The C4 model in OpenSpec changes.** Read `docs/architecture/` during `openspec-explore` and `openspec-propose`. A change that adds, removes, renames or rewires a container, component or outside service says so in `design.md` with the updated diagrams, gets a `tasks.md` task to update them, and has them checked against the code before archiving. These rules are also set in `openspec/config.yaml` (its `context`, the `design` and `tasks` rules, and the archive guidance).
- **Worktrees.** Worktrees go in `.claude/worktrees/<name>` inside the repository (ignored in `.gitignore`), created with the agent's own worktree command where it has one. This differs from the Git section below, which places them outside the repository folder.
- **Superpowers plugin.** `.claude/settings.json` enables Superpowers for Claude Code, pinned to a release: `superpowers@superpowers-dev` from `obra/superpowers` at `v7.1.0`. Enabling it there does not install it: each person installs it once (`claude plugin marketplace add obra/superpowers#v7.1.0`, then `claude plugin install superpowers@superpowers-dev`). Disable or uninstall any copy of Superpowers from another marketplace first, or every skill loads twice. The toolkit's own `team-workflow` plugin is not enabled: its skills are installed here as generated copies, and both together would load every skill twice.

<!-- agent-toolkit:begin ref=v0.3.0 -->
<!-- Generated by agent-toolkit v0.3.0 from instructions/core.md, instructions/workflow.md, instructions/testing.md, instructions/git.md, instructions/architecture-docs.md, instructions/openspec.md, instructions/superpowers.md. Do not edit between these markers: change the toolkit or .agents/toolkit.json and run install. -->

## Working agreements

These rules come from the shared agent toolkit and apply to every agent working in this
repository. This repository's own facts (commands, architecture, conventions) are written in
this file outside the managed block; where they are more specific than a rule here, follow them.

- **Do not edit generated files by hand.** Files that say "Generated by agent-toolkit", and the
  text between the `agent-toolkit:begin` and `agent-toolkit:end` markers, come from the toolkit.
  Change them in the toolkit and run `install`; `check` fails when they drift.
- **Put repository facts outside the managed block.** Commands, architecture notes and rules
  that only this repository has go in this file outside the markers, or in the docs it points to.
- **Never commit secrets.** Configuration names environment variables; it never holds tokens,
  passwords or keys. If you find a secret in the tree, stop and tell a person.
- **Show the evidence.** Before you say work is done, run the checks that prove it (tests,
  linters, builds) and show their output. Say plainly what you did not verify.
- **Hooks, CI and tests are the rules that hold.** Never skip or disable them to get a change
  through; fix what they found. An instruction in this file never replaces them.
- **Ask when the decision is not yours.** When the request, the code and these rules leave open
  a choice that changes the outcome, ask instead of guessing.

## Workflow

- **Plan before you build.** For anything beyond a small, obvious fix, write down what will
  change and why before changing code, and agree on it with the person who owns the decision.
  Where this repository uses OpenSpec, the plan is an OpenSpec change: explore, propose, apply,
  archive, with the change's `tasks.md` as the plan you work through in order.
- **Find the root cause before fixing a bug.** Reproduce it, read the whole error and the code
  path, and test one hypothesis at a time. Fix the cause, not the symptom, and add a test that
  fails without the fix.
- **Keep changes small and focused.** One change does one thing. Note unrelated problems you
  find instead of fixing them on the side.
- **Get a review before merging or archiving.** When a branch or change is ready, have it
  reviewed (the `reviewer` role brief describes how), fix the blocking findings, and only then
  merge it or archive its plan.

## Testing

- **Write a failing test first.** For anything that can be tested, write the test, run it and
  watch it fail for the reason you expect, then write the code that makes it pass.
- **Test behaviour, not implementation.** A test says what the code must do, so it survives a
  refactor and fails when the behaviour breaks.
- **Keep tests reliable.** Tests do not depend on each other, on their order, on the time of day
  or on the network, unless that is what they test. A flaky test is a bug to fix, not to retry.
- **Show the test output.** Run the full test suite before you say work is done and include its
  result in your report. A test you did not run is not evidence.

## Git

- **Work in a git worktree, never on the main branch.** Start each piece of work on its own
  branch in its own worktree, placed outside the repository folder (for example
  `../<repository>-worktrees/<branch>`), so parallel work and the main checkout stay apart.
- **Commit in small steps that each make sense.** The message says what changed and why.
  Do not commit generated build output, local settings or secrets.
- **Do not rewrite shared history.** No force-pushing shared branches and no moving release tags.
- **Do not bypass hooks.** Never commit with `--no-verify` or skip signing; fix what the hook found.
- **Merge only after review**, and only when the person who owns the branch asks for it.

## Architecture documentation

- The architecture model lives in `docs/architecture/` as C4 diagrams in Mermaid: a system
  context and a container diagram always; component, deployment and dynamic diagrams only where
  they help a reader.
- **Keep the model in step with the code.** A change that adds, removes or renames a container,
  an external system, a component shown in a diagram, or a relationship between them updates the
  diagrams in the same change. A reviewer treats a stale diagram as a finding.
- Diagrams describe what exists. Planned structure belongs in the change's design document until
  it is built.
- If the `c4-architecture` skill is installed, use it to create and update the diagrams.

## OpenSpec

This repository plans its changes with OpenSpec. A change lives in `openspec/changes/<name>/`
(proposal, specs, design and `tasks.md`) and is archived into `openspec/specs/` when it is done.

- Follow the OpenSpec workflow: explore, propose, apply, archive. Work through `tasks.md` in
  order and tick each task when it is done.
- **The OpenSpec skills and marker files belong to OpenSpec.** Skills named `openspec*`, or with
  `author: openspec` in their metadata, and files such as `.agents/skills/.openspec-target` are
  written by the `openspec` command. Never edit them by hand, copy them, move them or delete them.
  To refresh them, run `openspec update`.
- The agent toolkit does not manage them either: `install` and `check` leave them alone.

## Superpowers

When the Superpowers skills (https://github.com/obra/superpowers) are available, use them to
follow the rules in this file. They are a way of following those rules, not extra rules: where a
skill's default differs from anything else in this `AGENTS.md`, `AGENTS.md` wins.

| Step | Skill |
| --- | --- |
| Work out what is wanted, choose an approach, agree on a design | `brainstorming` |
| Turn the agreed design into a plan | `writing-plans` |
| Carry out the plan | `executing-plans`, or `subagent-driven-development` to hand tasks to subagents |
| Write a failing test first | `test-driven-development` |
| Find a bug's root cause before fixing it | `systematic-debugging` |
| Show the evidence before saying work is done | `verification-before-completion` |
| Get a review, and act on its findings | `requesting-code-review`, `receiving-code-review` |
| Start work in its own worktree | `using-git-worktrees` |
| Finish a branch | `finishing-a-development-branch` |

- **Where this repository uses OpenSpec, the OpenSpec change holds the design and the plan.**
  - Once the design from `brainstorming` is agreed, OpenSpec's propose step takes the place of
    `writing-plans`: it writes the change (proposal, specs and `design.md`) and its `tasks.md`,
    which is the plan, in OpenSpec's task format. Do not also run `writing-plans`, and save no
    design or plan file under `docs/superpowers/`.
  - Carry the plan out with `executing-plans` or `subagent-driven-development`, ticking each task
    in `tasks.md` when it is done.
  - Finishing a branch means: review, fix the blocking findings, archive the change on the branch,
    then merge when the owner asks.
- **Worktrees go where the Git rules say.** Where the Git rules say where worktrees go, put them
  there, even when your tool has its own worktree command: if that command cannot create the
  worktree there, use `git worktree add`. Clean up only worktrees in that place.
- **If these skills are not available, follow the rules in this file as written.** Do not stop,
  and do not ask the person to install anything.

<!-- agent-toolkit:end -->
