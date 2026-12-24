# Design

## Context

See `proposal.md` for the why and the inventory. The request is written for a repository with
hand-written agent setup: rules in `CLAUDE.md`, and hand copies of `c4-architecture`. This
repository no longer has that:

- The v0.3.0 migration (`openspec/changes/archive/2026-12-23-migrate-agent-toolkit-v0-3-0/`)
  sorted every rule of the old `CLAUDE.md` and replaced the hand copies with generated ones.
- The v0.4.0 change (`…/2026-12-23-migrate-agent-toolkit-v0-4-0/`) upgraded the setup, with the
  owner's approval of the same deviation.

What is left is moving the installed setup from v0.4.0 to v0.5.1.

Constraints from the request:

- OpenSpec's files (the seven `openspec*` skills in `.claude/skills/` and in `.agents/skills/`,
  and `.agents/skills/.openspec-target`) are not edited, moved, copied or deleted, and
  `openspec update` is not run.
- No CI workflow file is added.
- Nothing outside the worktree changes, apart from the toolkit clone (step 1 of the request)
  and the toolkit's own fetch cache, which `check` and `upgrade` use.
- Stop for approval before merging, pushing, archiving, or deleting anything `install` did not
  generate.

## Goals / Non-Goals

**Goals:**

- `check` exits 0 against v0.5.1.
- The manifest keeps everything the request asks for: every fragment (`superpowers`
  included), `c4-architecture`, the three role briefs and both targets.
- OpenSpec's files are byte-for-byte unchanged.
- Every step the README's "Upgrading" section leaves to the consumer is done or decided.

**Non-Goals:**

- Changing `openspec/config.yaml`, the C4 model, or the app.
- Changing this machine's `core.hooksPath` or `AGENT_TOOLKIT` (outside the worktree).
- Creating `CHANGELOG.md` or `docs/adr/` (see Decisions).

## Decisions

### Upgrade, not a fresh migration (Open question 1)

How each step of the request applies:

| Request step | What happens here, and why |
| --- | --- |
| 1. Clone v0.5.1; read the guide and the README | Done. Clone at `4457e75`; the first `## v` heading of its `CHANGELOG.md` is `## v0.5.1` |
| 2. Inventory | Done, in `proposal.md`. The expected hand-written rules and hand copies are not there |
| 4. `init` | Not run. The guide: "A repository with `.agents/toolkit.json` skips this guide (`init` refuses an existing manifest). Move it to a new release with `upgrade <ref>`." The manifest already selects every fragment, `c4-architecture`, the three roles and both targets, which is exactly the v0.5.1 template. Nothing is dropped |
| 5. Compare the copies; preview with `--adopt` | The copies are generated, so there is nothing to adopt. The comparison is still recorded (below). The preview is `upgrade v0.5.1 --dry-run`, which was already run: 18 updates, no refusals, no `openspec*` path |
| 6. Install with `--migrate-claude-md --adopt`; sort `## Migrated from CLAUDE.md` | `CLAUDE.md` is already only `@AGENTS.md`, so no migrated section appears and there is nothing to sort. `upgrade` regenerates the managed block. In its place, the repository's own sections are reviewed against the new fragments (below) |
| 7. `check`, one commit, no CI file | As asked |
| 8. Evidence | As asked. "Every line of the old `CLAUDE.md`": `git show main:CLAUDE.md` is the single line `@AGENTS.md`. As in v0.4.0, the line-by-line account is also redone for the pre-migration file (`git show 2c0172c:CLAUDE.md`, 48 lines), against the v0.5.1 fragments |

### Manifest

Unchanged except `ref`, which `upgrade` sets:

| Key | Value | Why |
| --- | --- | --- |
| `source` | `https://github.com/JasperVanLeeuwen/agent-toolkit.git` | Unchanged |
| `ref` | `v0.5.1` | Set by `upgrade` |
| `instructions` | `core`, `workflow`, `testing`, `git`, `dependencies`, `architecture-docs`, `decisions-and-changelog`, `openspec`, `superpowers` | All of them, in the template's order. v0.5.x adds no fragment. `dependencies`: the app loads smplr and web fonts. `decisions-and-changelog`: the owner's v0.4.0 decision (keep it; the first change that needs a file creates it), which v0.5.1 now states in the fragment itself |
| `skills` | `c4-architecture` | Unchanged; v0.5.x adds no skill |
| `roles` | `reviewer`, `plan-reviewer`, `security-reviewer` | Unchanged; v0.5.x adds no role |
| `mcp` | none | The toolkit ships no servers |
| `targets` | `agents`, `claude` | Unchanged |

### What the README's "Upgrading" section leaves to the consumer

| Step | Decision |
| --- | --- |
| New items | None in v0.5.0 or v0.5.1 |
| The hook | v0.5.0 changed `templates/consumer/hooks/pre-push` (header comment only). The README says to copy it again, so `.githooks/pre-push` is replaced with the v0.5.1 template, keeping LF and mode `100755` |
| Claude settings | The repository pasted the Superpowers snippet. v0.5.0's `settings-recommended.json` pins the marketplace to commit `522986dabe61efd8bee711a6ffe30df679cf6195` (tag `v7.1.0`) instead of the tag. Taken: answer 2a |
| Your own notes | `AGENTS.md` Commands lists the generated files by hand ("The generated files (the managed block below, `.agents/toolkit.lock.json`, `.claude/skills/c4-architecture/`, …) are changed in the toolkit…"). Replace the list with: the managed block below and the files listed in `.agents/toolkit.lock.json` are generated. The rest of the line stays |

### The repository's own sections against v0.5.1

- **Conventions, Worktrees.** It stays: it is the "Conventions name another place" case that the
  v0.5.1 `git` fragment now defers to. Its second sentence now reads "This differs from the Git
  section's default below", because the fragment itself defers to Conventions (review nit).
- **Commands, Claude settings.** Rewritten for answer 2a: it names the commit and its tag, the
  Claude Code minimum, the one-time install, and how to move a machine registered at the tag
  (remove, register again, install the plugin again). It also says the file is a copy of the
  pinned release's snippet, which `check` does not watch.
- **Commands, Pre-push hook.** Brought in line with the v0.5.x guide: a worktree without the
  hook gets `main` merged in or `check` run by hand, and `.githooks/` joins the files to look at
  before pushing someone else's branch (review finding).
- **The new `workflow` owner-review rule** matches the request ("Stop and wait for my approval
  before merging, pushing, archiving…"). Nothing in the repository's sections contradicts it.
- **Superpowers.** The fragment covers how the skills are used. The repository's sections hold no
  Superpowers rules except the settings note above, and there is nothing in which it
  deliberately differs.

### Hand-copy differences

In both folders, `README.md`, `SKILL.md` and the three `references/*.md` each differ from
v0.5.1's `skills/c4-architecture` in one line only:
`<!-- Generated by agent-toolkit v0.4.0 from skills/c4-architecture/<file>. Do not edit: … -->`.
`LICENSE` is identical. So:

- moves upstream: nothing;
- goes to Conventions: nothing;
- dropped: only the v0.4.0 marker, which `upgrade` rewrites as the v0.5.1 marker.

### No changelog line, no ADR

This change is not user-visible to the app's players, so `decisions-and-changelog` asks for no
`CHANGELOG.md` line. It makes no decision that outlives it beyond what the toolkit already
records. The new fragment line says the first change that needs either file creates it.

### C4 model

C4 model unchanged. The agent setup is not a container, component or outside service of the
practice app.

## Risks / Trade-offs

- [Agents now wait for the owner before merging or archiving] → Intended by the release. The
  owner can approve in advance ("merge when the review passes").
- [Pinning Superpowers to a commit needs Claude Code v2.1.324 or later on every machine; a
  machine that registered `superpowers-dev` at the tag keeps that registration until it is
  removed and added again] → Answer 2a. This machine has 2.1.357, but its `superpowers-dev`
  registration is still at `v7.1.0`: re-registering is the owner's per-machine step.
- [The toolkit clone sits in a session scratch folder that may be cleared] → It is only needed
  for this change's `upgrade` and `check`. `AGENTS.md` already says to keep a clone at the
  pinned release for the hook (for example `%USERPROFILE%\agent-toolkit-v0.5.1`); making one is
  the owner's per-machine step and outside the worktree.
- [`core.hooksPath` on this machine is absolute, pointing at the main checkout's `.githooks`]
  → Not changed here. Pushes from this worktree run the main checkout's hook, which is the same
  file apart from the comment. Reported to the owner.

## Migration Plan

`tasks.md`, in the guide's section order. Roll back before merging: abandon the branch and remove
the worktree. After merging: revert the commit.

### Answers to the open questions (owner, 2026-12-24)

The owner approved the plan.

1. **Upgrade.** Run `upgrade v0.5.1`; no `init`, `--adopt` or `--migrate-claude-md`. The evidence
   covers both the one line of `git show main:CLAUDE.md` and the 48-line pre-migration file
   (`2c0172c`).
2. **(a) Pin Superpowers to the commit.** `.claude/settings.json` takes v0.5.1's
   `settings-recommended.json` (`ref` `522986dabe61efd8bee711a6ffe30df679cf6195`, tag
   `v7.1.0`). The Claude settings line in `AGENTS.md` Commands names the commit and its tag, the
   Claude Code 2.1.324 minimum, and how to re-register a machine that registered the tag.

## Open questions (answered above)

These are not settled by the guide or the request, and each changes what gets built. They were
asked before any file outside this change folder was changed.

1. **Upgrade instead of the request's steps 4–6.** The request says to run `init`,
   `install --migrate-claude-md --adopt c4-architecture`, and sort `## Migrated from CLAUDE.md`.
   The guide says a repository with `.agents/toolkit.json` skips it and uses `upgrade <ref>`;
   `init` would refuse; and there is no hand-written `CLAUDE.md` or hand copy left. Proposal: run
   `upgrade v0.5.1` and keep the guide's sections as the task structure. For step 8, account for
   the one line of `git show main:CLAUDE.md` and redo the 48-line account of the pre-migration
   `CLAUDE.md` (`2c0172c`) against v0.5.1, as the owner chose for v0.4.0.
2. **`.claude/settings.json`: pin Superpowers to the commit?** The README asks for the new
   snippet. Options:
   - (a) Replace `"ref": "v7.1.0"` with `"ref": "522986dabe61efd8bee711a6ffe30df679cf6195"`
     (v0.5.1's `settings-recommended.json`; the same `v7.1.0` code, but the tag can no longer
     move under you), and update the Claude settings line in `AGENTS.md`. Every machine then needs
     Claude Code 2.1.324 or later, and once per machine, `claude plugin marketplace remove
     superpowers-dev` (which uninstalls its plugins), then registering it again.
   - (b) Keep the tag pin for now. `check` does not cover this file, so it passes either way.
