# Child sessions: coordinator rules and preview ports

One **coordinator** plans, gates and merges; every research, story, production and review task runs in its
own **child session** that preloads only its role's files and replies with a short summary. Branch merges
and per-child commits assume isolated worktrees; the
[shared-checkout fallback](child-sessions-handoff.md#shared-checkout-subagent-fallback) overrides them.

## Coordinator rules

- **Target check**, before the first child: `gh repo view "$REPO" --json isArchived,pushedAt`. Archived or
  inactive: tell the user (interactive) or state it (autopilot), and put the retrospective window rule
  (`default-deck-context.md` §Window) in every research brief.
- **Ownership**: the coordinator owns the user conversation, layout, phase 4 gate, `stories/deck.json`,
  merge order and final report. It reads only `.cracktro-work/` files (briefs, `inventory.json`,
  `clusters.json`, `stories/deck.json`), short child replies, check summaries and capture paths
  (`coordinator-card.md`). Never load images, child transcripts or raw API output; open slide code only
  for a merge conflict. Never run `story/check.mjs`, `verify/*`, rank extraction or captures yourself, even
  to double-check a reply: a reply missing evidence goes back to its child or to an Integrated verifier.
  Coordinator-side checking fills its context and forces long compactions.
- **Setup**: the coordinator writes `.github/cracktro.md` from the Layout scout's proposal, runs
  `node <skill-dir>/scaffold.mjs --minimal` itself (per-slide `deck/<id>.js` is the default) and commits
  both on the deck branch. The Shell builder
  replaces the skeleton's slides and runs `node <skill-dir>/scaffold.mjs --sync-scripts`. Never scaffold
  the tutorial for a default deck.
- **Creating children**: `create_session`, one task each, coordinated with the creator.
  - Resolve [model and reasoning](#model-and-reasoning) from the assigned role before each kickoff.
  - Set `base_branch` to the deck branch, and create a committing child only after merging every commit it
    builds on (a default-branch worktree misses layout, skin and shell).
  - Put the full expected integrated deck SHA in every isolated kickoff. Prefer exact-base launch support
    where the host provides it. A fresh isolated child may receive explicit
    `--fast-forward` preflight authorization only from the coordinator; no shared checkout may be updated.
  - Isolated children cannot get inputs or install the skill, or no `create_session`: use the shared-checkout
    fallback. Without subagents either, run roles in order in one session and state that at handoff. Never
    skip a role's checks.
- **Waiting**: end your turn; the host wakes the coordinator when a child goes idle. Never poll files with
  `sleep`; `read_agent` does not read child sessions.
- **Concurrency**: run up to four independent slide producers in parallel, including their browser checks, for new
  slides, updates and remakes, one isolated worktree per slide. If memory or ports force fewer browsers, keep
  four producers drafting (most of their time) and queue only their `verify/slide.mjs` runs; never fall back
  to one producer at a time. Other roles: four research or story children
  (no browser), two browser, voice or deck-loading children. In a shared `.git`, wait for each branch to
  initialize before creating the next. If the audience is missing, record the Layout scout's mined profile
  before launching audience-dependent work.
- **Batches**: start each batch from the same committed deck SHA after the shell and prerequisites land.
  Assign distinct slide IDs, source ranges, scratch directories and visual concepts; defer slides that need
  another producer's result. Put the [preview rule](#preview-ports) in **every kickoff**; producers do not
  preload this guide.
- **Commit identity**: run `SKILL.md`'s name/email check before the first commit. If either is missing, give
  every committing brief the exact `git -c user.name=<name> -c user.email=<email> commit` form.
- **Self-contained kickoffs**: include the complete role brief, never "read this coordinator file". An
  optional `.cracktro-work/kickoffs/<role>-<id>.md` is the coordinator's record only. Deliver inputs per
  [Isolated child handoff](child-sessions-handoff.md#isolated-child-handoff).
- **Generated files**: the coordinator alone writes tracked captions (`captions.js`, or `reading.js` in older
  decks) and `#### Rank` fields. Children commit slide code, canonical `slides.md` fields and voice clips;
  they may regenerate captions to preview but never stage them or run `rank.mjs store`. After each merge
  regenerate once (`node <skill-dir>/scaffold.mjs --reading` or the host build), check exit 0 and commit
  with the merge.
- **Merging**: Merge finished producers **one at a time** in planned order, not completion order.
  - For split decks, resolve link order in the index and use `story/merge-slides.mjs --fragment`
    only on conflicting `slides/<id>.md` files. Validate the assembled deck before committing.
  - Monolithic `slides.md` conflicts or divergence (e.g. a Rank-only `store` against a child's caption edits): use
    `story/merge-slides.mjs` (`story-rank-remake.md` §Parallel sessions), never take a side. It keeps untouched
    sections and ranks, takes the child's changed sections, drops their stale ranks and stops when both
    sides changed one slide.
  - Generated captions conflict: take either side and regenerate; never hand-merge generated files.
  - Monolithic `deck.js`: preserve each assigned block.
  - Voice index conflict: start from the coordinator's index, rebuild the child's entries from merged
    captions (`voice.md`) and check sync.
  - Store ranks only after every child that touched a ranked slide has merged and its slides were
    re-extracted and judged.
- **Closing**: once a child's branch merged (or reply integrated) and no follow-up is pending, archive it
  (`archive_session` or equivalent) before reusing its slot; open children keep worktree, browser and voice
  model and count against limits. Never archive one with unmerged commits, an open PR or running work.
- **Replies**: check the stop condition (output file exists, check exit 0, commit SHA), update the plan and
  move on. Follow up only on a concrete defect; after two round-trips fix it in a new child.

### Model and reasoning

Use the [role table](child-sessions-roles.md#roles-and-preloads) for every child, including
replacements and shared-checkout subagents. These are hints: explicit user choices, host
policy and pinned experiment settings take precedence.

| Model / effort | When | Example host model IDs |
|---|---|---|
| large/high | Plan or choose the story: thesis, arc, band order, transitions and payoff | `claude-opus-5.5` or `gpt-6.3-astra` |
| small/high | Research, design, implement or judge an assigned slice | `claude-haiku-5.5` or `gpt-6-luna`; `claude-sonnet-5.5` or `gpt-6.2-sol` if needed |
| small/low | Follow a fixed checklist, scout paths, extract or capture | `claude-haiku-5.5` or `gpt-6-luna` |

Set `create_session`'s `kickoff.model` to an available model ID and `kickoff.reasoning_effort`
to `high` or `low`, not the combined label. Leave context tier unchanged. For `task` use
`model` and `reasoning_effort` only when the host permits overrides. If a model is unavailable,
use a comparable supported model with the required tools and image access; omit unsupported
options. Keep routing metadata out of blind briefs.

For the three independent Story pitchers, use the two story-planning examples above and Neon.
Resolve Neon by its actual host-advertised model ID; do not guess an ID. For any unavailable pick,
use a different available story-planning model when possible. Keep the sessions independent and
record substitutions or reduced model diversity for the phase 4 gate.

Route by the decision, not the file name. Use the Story architect hint for a band arc pass,
Slide producer for builds, migrations and remakes, and Rank reviewer for scoring. For unlisted
work use the cheapest capable model, raising effort before size. Send arc changes back to the planner.

### Preview ports

- Every slide binds a **distinct port** from all other active workers, including the coordinator and
  verifiers; worktrees share the host's ports.
- Run `verify/slide.mjs` without a URL: it binds loopback port `0` and closes its own server.
- For a separate preview: `node "$SKILL_DIR/serve.mjs" --port 0` in the worker's checkout (`--room-port 0`
  with `--room`). Never probe-then-release a port, use default 4329, or derive ports from slot numbers.
- Keep the process handle and exact printed URL (port and deck path) local to that slide; use only that URL.
- On `EADDRINUSE`, retry with port `0` and read the new URL; never attach to or stop the existing listener.
  If a host preview cannot bind dynamically, serialize that check.
- Stop only your own servers, on success, failure or cancellation.
