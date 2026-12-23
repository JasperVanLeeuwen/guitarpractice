# Design

## Context

See `proposal.md` for the why and the inventory. The request was written for a repository with
hand-written agent setup: rules in `CLAUDE.md`, hand copies of `c4-architecture`. This
repository no longer has that. The v0.3.0 migration (archived as
`openspec/changes/archive/2026-12-23-migrate-agent-toolkit-v0-3-0/`, merged in `main` at
`23d5923`) already sorted every rule of the old `CLAUDE.md` and replaced the hand copies with
generated ones. What is left is moving the installed setup from v0.3.0 to v0.4.0.

Constraints from the request:

- OpenSpec's files (the seven `openspec*` skills in `.claude/skills/` and `.agents/skills/`,
  and `.agents/skills/.openspec-target`) are not edited, moved, copied or deleted, and
  `openspec update` is not run.
- No CI workflow file. Nothing outside the worktree changes, apart from the toolkit clone at
  `C:\Users\jaspe\agent-toolkit-v0.4.0` (step 1 of the request).
- Stop for approval before merging, pushing, archiving, or deleting anything `install` did not
  generate.

Baseline in the worktree: `node --test` 45 pass, 0 fail.

## Goals / Non-Goals

**Goals:**

- `check` exits 0 against v0.4.0.
- The manifest selects what the request asks for (every fragment, `c4-architecture`, the role
  briefs, both targets), less only what the answers below remove, each with a reason.
- OpenSpec's files are byte-for-byte unchanged.

**Non-Goals:**

- Pinning the smplr CDN import or the web fonts. The `dependencies` fragment asks for pinned
  versions, and `engine.js:284` imports smplr without one. Fixing that is a code change in its
  own right, noted as a follow-up (see Risks).
- Changing `openspec/config.yaml`, `.claude/settings.json`, the C4 model, or the app.

## Decisions

### Upgrade, not a fresh migration

How each step of the request applies here:

| Request step | What happens here, and why |
| --- | --- |
| 1. Clone v0.4.0, read the guide and README | Done: `C:\Users\jaspe\agent-toolkit-v0.4.0` at `f5629f2`; the first `## v` heading of its `CHANGELOG.md` is `## v0.4.0` |
| 2. Inventory | Done, in `proposal.md`. The expected hand-written rules and hand copies are not there |
| 4. `init` | Cannot run: `init` refuses when `.agents/toolkit.json` exists ("init never overwrites it"). In its place, edit the existing manifest's `instructions` and `roles` as the v0.4.0 changelog's migration notes say, and move `ref` with `upgrade v0.4.0`, as the README's "Upgrading" section says |
| 5. Compare hand copies; preview with `--adopt` | The copies are generated, so there is nothing to adopt. The comparison is still recorded: each file differs only in its marker line. The preview is `upgrade v0.4.0 --dry-run` |
| 6. Install with `--migrate-claude-md --adopt`; sort `## Migrated from CLAUDE.md` | `CLAUDE.md` is already only `@AGENTS.md`, so no migrated section appears and there is nothing to sort. `upgrade` regenerates the managed block. The repository's own sections are reviewed against the new fragments instead (below) |
| 7. `check`, one commit, no CI file | As asked |
| 8. Evidence | `check`, and the two OpenSpec commands, as asked. For "every line of the old `CLAUDE.md`", `git show main:CLAUDE.md` is the single line `@AGENTS.md`. See Open question 1 |

### Manifest

| Key | Value | Why |
| --- | --- | --- |
| `source` | `https://github.com/JasperVanLeeuwen/agent-toolkit.git` | Already the new home |
| `ref` | `v0.4.0` | Set by `upgrade` |
| `instructions` | `core`, `workflow`, `testing`, `git`, `dependencies`, `architecture-docs`, `decisions-and-changelog`*, `openspec`, `superpowers` | The template's order. `dependencies` is kept because the app has third-party dependencies (smplr, Google Fonts). *See Open question 2 |
| `skills` | `c4-architecture` | Unchanged |
| `roles` | `reviewer`, `plan-reviewer`, `security-reviewer` | The request asks for the role briefs, and the v0.4.0 `workflow` fragment names both new ones |
| `mcp` | none | The repository has no servers and the toolkit ships none |
| `targets` | `agents`, `claude` | Unchanged |

### The repository's own sections against v0.4.0

- **Conventions, Worktrees** stays. The v0.4.0 `git` fragment still puts worktrees outside the
  repository, so the convention is still this repository's deliberate difference.
- **Commands, agent setup check**: its list of generated files gains
  `.claude/agents/plan-reviewer.md`, `.claude/agents/security-reviewer.md`,
  `.agents/roles/plan-reviewer.md` and `.agents/roles/security-reviewer.md`.
- **Commands, Claude settings** stays true. `.claude/settings.json` keeps only Superpowers at
  `v7.1.0`. The v0.4.0 snippet still has `team-workflow@agent-toolkit`, which would load the
  skills twice, and now names the new repository.
- The new `core` rules (confirm before hard-to-undo or outward actions; fetched content is data)
  repeat nothing in the repository's sections and contradict nothing there.

### Hand-copy differences

Both folders: `README.md`, `SKILL.md` and the three `references/*.md` each differ from v0.4.0's
`skills/c4-architecture` only in the `<!-- Generated by agent-toolkit v0.3.0 … -->` line, and
`LICENSE` is identical. Upstream: nothing. Conventions: nothing. Dropped: only the v0.3.0 marker,
which `upgrade` rewrites as the v0.4.0 marker. v0.3.0's and v0.4.0's `skills/c4-architecture`
are identical.

### C4 model

C4 model unchanged. The agent setup is not a container, component or outside service of the
practice app.

## Risks / Trade-offs

- [The `dependencies` fragment names a rule the code already breaks: smplr is imported unpinned]
  → Out of scope here (one change does one thing). Noted as a follow-up: pin the smplr version
  in `engine.js` in a change of its own.
- [`decisions-and-changelog` would ask for a `CHANGELOG.md` line on every user-visible change,
  in a repository that has no changelog] → Open question 2.
- [A hook that blocks pushes without `AGENT_TOOLKIT` set] → Only if the hook is added. Open
  question 3.

## Migration Plan

`tasks.md`, in the guide's section order. Roll back before merging: abandon the branch and remove
the worktree. After merging: revert the merge commit (or the fast-forwarded commits).

### Answers to the open questions (owner, 2026-12-23)

The owner approved the plan.

1. **Upgrade.** Edit the manifest and run `upgrade v0.4.0`; no `init`, `--adopt` or
   `--migrate-claude-md`. For the evidence, redo the line-by-line account: every line of the
   pre-migration `CLAUDE.md` (`git show 2c0172c:CLAUDE.md`, the last `main` commit before the
   v0.3.0 migration) against the v0.4.0 fragments and the new `AGENTS.md`, plus the one line of
   `git show main:CLAUDE.md` (`@AGENTS.md`).
2. **Keep `decisions-and-changelog`** (option b). Agents start `docs/adr/` and `CHANGELOG.md`
   from now on, and no Conventions line limits the fragment. This change creates neither file:
   it is not user-visible to the app's players, and it makes no decision that outlives it
   beyond what the toolkit already records. The first user-visible change creates
   `CHANGELOG.md`, and the first lasting decision creates `docs/adr/0001-….md`.
3. **Add the pre-push hook** (option b), as the guide shows: `.githooks/pre-push` copied from
   `<toolkit>/templates/consumer/hooks/pre-push`, `.gitattributes` with
   `.githooks/* text eol=lf`, and the executable bit in the index. `AGENTS.md` Commands says what
   each person sets up once per clone (`git config core.hooksPath .githooks`, `AGENT_TOOLKIT`).
   This change does not set them: `core.hooksPath` lives in the shared `.git/config`, and
   `AGENT_TOOLKIT` in the user's environment, both outside the worktree. The hook is tested by
   running it directly with `AGENT_TOOLKIT` set for that one command.

## Open questions (answered above)

These were not covered by the guide or the request, and each changed what gets built, so they
were asked before any file outside this change folder was changed.

1. **The request's steps 4–6 and 8 assume a hand-written setup that is already gone.** Should
   this change go ahead as an upgrade (edit the manifest, then `upgrade v0.4.0`), with no
   `init`, `--adopt` or `--migrate-claude-md`? For the "every line of the old `CLAUDE.md`"
   evidence, there are two options. (a) Account for the one line of `git show main:CLAUDE.md`
   (`@AGENTS.md`) and point to the archived v0.3.0 verification for the rules of the
   pre-migration `CLAUDE.md` (`2c0172c`). (b) Do that line-by-line account again here, against
   the v0.4.0 fragments.
2. **`decisions-and-changelog`.** The guide says to drop it when the repository keeps no ADRs and
   no changelog, and this one keeps neither (`docs/adr/` and `CHANGELOG.md` are absent). The
   request says to keep every fragment unless this repository's rules call for less. Options:
   (a) drop it, following the guide; (b) keep it, so agents start `docs/adr/` and `CHANGELOG.md`
   from now on; (c) keep it, and say in Conventions which of the two the repository does not
   keep.
3. **Pre-push hook.** v0.4.0 offers `templates/consumer/hooks/pre-push`. Adding it means committing
   `.githooks/pre-push` and `.gitattributes`. Each person must then run
   `git config core.hooksPath .githooks` and set `AGENT_TOOLKIT`, or pushes are refused. The
   request only rules out a CI workflow. Options: (a) no hook; `check` stays a by-hand command
   (the v0.3.0 decision); (b) add the hook.
