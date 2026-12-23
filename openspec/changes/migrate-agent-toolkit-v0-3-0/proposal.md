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
- Release: agent-toolkit `v0.3.0` was not tagged when the change was planned; the owner chose to
  wait for it (`design.md`, "Answers to the open questions"). It was released on 2026-12-23 at
  `6c0bf9a` before the change was applied.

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

## Verification (after the change)

Run on branch `worktree-migrate-agent-toolkit-v0.3.0` at the migration commit `bb4e992`, with
agent-toolkit `v0.3.0` (`6c0bf9a`) cloned at `$HOME/agent-toolkit-v0.3.0`.

- **`check` exits 0**, in the worktree and in a fresh clone of the branch (checked out with CRLF
  line endings by `core.autocrlf`): `check: ok: agent-toolkit v0.3.0 (6c0bf9a), 14 generated
  files and the AGENTS.md block match`.
- **`node --test`**: 45 pass, 0 fail (the same as the baseline; no app file differs from `main`).
- **OpenSpec's files are unchanged.** `git diff --stat main -- ".claude/skills/openspec*"
  ".agents/skills/openspec*" .agents/skills/.openspec-target` and the matching `git status
  --short` both print nothing. No `openspec*` skill is in the manifest, and the lock lists no
  `openspec*` path.
- **`CLAUDE.md`** is exactly `@AGENTS.md` and a newline; `AGENTS.md` has no `## Migrated from
  CLAUDE.md`.
- **Every old rule is accounted for.** `git show main:CLAUDE.md`, line by line:
  - Lines 1, 3 and 12: the old file's heading, its intro line and a section heading. Removed,
    as the guide says.
  - Lines 7, 8 and 26–48 (Run, Test, and the `engine.js`, View and PWA subsections): in
    `AGENTS.md` Commands and Architecture, word for word.
  - Line 10: `AGENTS.md` Architecture, with the list of C4 diagrams from line 20 added.
  - Line 14: the `superpowers` fragment (`AGENTS.md` wins over a skill's defaults).
  - Line 16: the `openspec`, `workflow` and `superpowers` fragments (the workflow, where changes
    live, no `docs/superpowers/`, no `writing-plans`, `tasks.md` is the plan). The ban on
    `executing-plans` and `subagent-driven-development` for OpenSpec changes was put in
    Conventions, because the fragment offers them (later dropped by the owner).
  - Line 17: the `superpowers` fragment (`brainstorming`, then the propose step).
  - Line 18: the `superpowers` fragment's table (`test-driven-development`,
    `systematic-debugging`, `verification-before-completion`), with the `testing` and
    `openspec` fragments.
  - Line 19: the `superpowers` fragment's table and its "Finishing a branch" bullet
    (`requesting-code-review`, `finishing-a-development-branch`), with the `workflow` fragment.
  - Line 20: the `architecture-docs` fragment (the model in step with the code; use the
    `c4-architecture` skill). The when-to-read rule, the `design.md`/`tasks.md`/before-archive
    rules and the `openspec/config.yaml` pointer were put in Conventions (later dropped by the
    owner; the rules still stand in `openspec/config.yaml`). The diagram list is in
    Architecture. Dropped on purpose: "vendored … from softaworks/agent-toolkit at `3027f20`
    (MIT)". The skill is now generated by the toolkit, whose `vendor/vendor.json` records the
    same source, commit and license.
  - Line 24: its first sentence is in Architecture; the `README.md` rule was put in Conventions (later dropped by the owner).
- **Inventory.** Every item has its decision:
  - `CLAUDE.md`: now the generated import.
  - `AGENTS.md`: created.
  - Both `c4-architecture` copies: generated, and listed in the lock.
  - The `openspec*` skills and `.openspec-target`: unchanged.
  - The reviewer role: generated in `.claude/agents/` and `.agents/roles/`.
  - `.mcp.json`: still absent, with `mcp: []`.
  - `.claude/settings.json`: added, with only the Superpowers entries.
  - The other tools' files: still absent.
- **C4 model unchanged.** `git diff --stat main -- docs/` prints nothing, and
  `docs/architecture/README.md` still points at `.claude/skills/c4-architecture/`, which exists.

## Verification after the owner's revision

The owner had four Conventions entries removed (see `design.md`, "Owner revision after apply"):
the `README.md` rule, the `executing-plans`/`subagent-driven-development` ban, the stricter C4
rules for OpenSpec changes, and the Superpowers install notes. Those old `CLAUDE.md` rules (parts
of lines 16, 20 and 24) are now deliberately dropped instead of kept in `AGENTS.md`. The C4 rules
still stand in `openspec/config.yaml`. Everything else in "Verification (after the change)"
stands. `check` exits 0 after the revision.
