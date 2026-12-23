# Proposal

## Why

This repository's agent setup is written by hand: all rules live in `CLAUDE.md`, and the
`c4-architecture` skill is a hand-vendored copy in `.claude/skills/` and `.agents/skills/`. The
same rules and skill are now shipped, pinned and drift-checked by agent-toolkit
(https://github.com/JasperVanLeeuwen/coding). Moving onto it at v0.3.0 replaces the hand copies
with generated ones that `check` verifies, and keeps only this repository's own facts and rules
in its own file.

## What Changes

The procedure is the toolkit's migration guide, `docs/migrating.md` at v0.3.0; `tasks.md`
follows its sections.

- Add `.agents/toolkit.json` (the manifest, pinned to `v0.3.0`) and `.agents/toolkit.lock.json`
  (generated).
- Add `AGENTS.md`: this repository's Commands, Architecture and Conventions above the
  toolkit-managed block.
- `CLAUDE.md` becomes only the `@AGENTS.md` import. Each of its rules is either covered by a
  selected toolkit fragment and deleted, or moved into `AGENTS.md` (see `design.md`, "Sorting
  `CLAUDE.md`").
- Replace the hand copies of `c4-architecture` in `.claude/skills/` and `.agents/skills/` with
  the toolkit's generated copies (`--adopt c4-architecture`). They match the toolkit's copy
  file for file today.
- Add the toolkit's `reviewer` role, generated into `.claude/agents/` and `.agents/roles/`.
- Add `.claude/settings.json` that enables Superpowers, pinned (`superpowers@superpowers-dev`
  from `obra/superpowers` at `v7.1.0`), taken from the toolkit's Claude settings snippet without
  the toolkit's own plugin.
- `README.md`: the sentence that points at `CLAUDE.md` for the architecture notes and workflow
  rules points at `AGENTS.md` instead.

Not changed: OpenSpec's skills (`openspec*`) and `.agents/skills/.openspec-target` in either
folder; `openspec/config.yaml`; the app (`index.html`, `engine.js`, `sw.js`, tests).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This changes how agents are instructed, not what the app does, so the change sets
`skip_specs: true`.

## Impact

- Files: `CLAUDE.md`, new `AGENTS.md`, new `.agents/toolkit.json` and
  `.agents/toolkit.lock.json`, `.claude/skills/c4-architecture/`,
  `.agents/skills/c4-architecture/`, new `.claude/agents/reviewer.md` and
  `.agents/roles/reviewer.md`, new `.claude/settings.json`, `README.md`.
- Workflow: before every merge, `python <toolkit>/agent-toolkit.py check` must exit 0.
  Generated files are changed in the toolkit, then upgraded, never by hand.
- Dependency: agent-toolkit v0.3.0 from GitHub, plus Python 3.11+ and git for whoever runs
  `install`, `check` or `upgrade`. The app's own development (`node --test`) does not change.
- Blocked: agent-toolkit `v0.3.0` is not tagged on GitHub yet. The owner chose to wait for the
  release (`design.md`, "Answers to the open questions").

## Inventory (before the change)

Output of the guide's inventory command (`git ls-files CLAUDE.md AGENTS.md .mcp.json .claude
.agents .github/copilot-instructions.md .cursor GEMINI.md .gemini .codex`) at `2c0172c`, sorted:

| Item | What it is | Decision |
| --- | --- | --- |
| `CLAUDE.md` | All agent rules and repository facts | Sorted rule by rule into fragments or `AGENTS.md`; becomes `@AGENTS.md` |
| `AGENTS.md` | Not present | Created by `install` |
| `.claude/skills/c4-architecture/` (6 files) | Hand copy of a skill the toolkit ships; identical to the toolkit's `skills/c4-architecture/` | Replaced by the generated copy (`--adopt`) |
| `.agents/skills/c4-architecture/` (6 files) | Same as above | Replaced by the generated copy (`--adopt`) |
| `.claude/skills/openspec*` (7 skills) | OpenSpec's | Left alone; proven unchanged |
| `.agents/skills/openspec*` (7 skills) | OpenSpec's | Left alone; proven unchanged |
| `.agents/skills/.openspec-target` | OpenSpec's marker file | Left alone; proven unchanged |
| `.claude/agents/`, `.agents/roles/` | Not present | The toolkit's `reviewer` role is added |
| `.mcp.json` | Not present | Still not present: no MCP servers selected (the toolkit ships none) |
| `.github/copilot-instructions.md`, `.cursor/`, `GEMINI.md`, `.gemini/`, `.codex/` | Not present | Nothing to do |

`.claude/settings.local.json` exists in checkouts but is personal and ignored by git; the guide's
inventory does not cover it and the change does not touch it. `.claude/settings.json` does not
exist yet; the change adds it for the Superpowers entries.
