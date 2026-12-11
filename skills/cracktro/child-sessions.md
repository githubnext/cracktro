# Child sessions: keep the coordinator's context small

Load when creating a deck (`default-deck.md`), remaking slides (`story-rank.md`), or updating a deck with
several slide changes (`update.md`). Deck work reads large files (`deck.js`, slide code, API dumps,
screenshots, voice logs). Done in one session, that context is compacted and loses the plan. So one
**coordinator** session plans, gates and merges; every research, story, production and review task runs in
its own **child session** that preloads only the files its role needs and replies with a short summary.

## Coordinator rules

- Before the first child, check the target: `gh repo view "$REPO" --json isArchived,pushedAt`. For an
  archived or inactive repository, tell the user (interactive) or state it (autopilot), and put the
  retrospective window rule (`default-deck.md` §1) in every research brief.
- The coordinator owns the user conversation, the layout, the phase 4 gate, `stories/deck.json`, the merge
  order and the final report. It reads files under `.cracktro-work/` (briefs, `inventory.json`,
  `clusters.json`, `stories/deck.json`), child replies and one capture per finished slide; never child
  transcripts, raw API output, `deck.js` or `deck/<id>.js`, except to resolve a merge conflict.
- The coordinator also writes `.github/cracktro.md` from the Layout scout's proposal and runs
  `node <skill-dir>/scaffold.mjs --minimal` itself (setup, not slide work), then commits both on the deck
  branch. The Shell builder replaces the minimal skeleton's slides; never scaffold the tutorial for a
  default deck.
- Create children with `create_session` (one task each, coordinated with the creator). Leave the model,
  reasoning effort and context tier unset so children inherit the coordinator's, unless the user chose
  one for children. Set `base_branch` to the deck branch for every child, and create a committing child
  only after merging every commit it builds on; a worktree from the default branch misses the layout, skin
  and shell. Without `create_session`, use fresh subagents with the same briefs; without either, run the
  roles in order in one session and state that limitation at handoff. Never skip a role's checks.
- Wait for children by ending your turn: the host wakes the coordinator with an idle notification when a
  child finishes. Never poll output files with `sleep`; `read_agent` does not read child sessions.
- Concurrency: up to four research or story children (no browser) at a time; at most **two** children that
  open a browser, build voice or load the deck (shell, slide producers, rank runner, verifier). Start the
  next child when one finishes. The Layout scout, Context and Inventory researchers have no dependency on
  each other: start them together.
- Commit identity: follow `SKILL.md`'s name/email check before the coordinator's first commit.
  When either is missing, give every committing brief the exact
  `git -c user.name=<name> -c user.email=<email> commit` form with the confirmed identity.
- Write each brief to `.cracktro-work/kickoffs/<role>-<id>.md` and keep the kickoff message short: the
  user's request verbatim, then "read the brief at `<absolute path>` first and follow it exactly". Generate
  many briefs with a script file in `.cracktro-work/` (for example `gen-kickoffs.mjs` reading `stories/deck.json`),
  not a heredoc or long inline shell command: shell guards block `${…}` inside them.
- Children run in their own worktrees, where ignored files are absent. Give every path as an absolute path
  in the coordinator's checkout: the scratch folder, `<skill-dir>` (the installed skill is ignored; a child
  that needs it inside its worktree copies it there and never commits it), and shared `raw/` caches.
- The coordinator is the only writer of tracked generated files (`captions.js`, or `reading.js` in older
  decks) and of `#### Rank` fields. Children commit their slide code, canonical `slides.md` fields and
  voice clips; they may regenerate captions locally to preview but never stage them, and never run
  `rank.mjs store`. After merging a child, regenerate once (`node <skill-dir>/scaffold.mjs --reading` or
  the host build), check it exits 0 and commit the result with the merge.
- Merge each finished child branch before starting a child whose slide neighbours it. When `slides.md`
  conflicts (or already diverged, such as a Rank-only `store` on the deck branch against a child's
  caption edits), merge it with `story/merge-slides.mjs` (`story-rank.md` §Parallel sessions), never by
  taking a side: it keeps untouched sections and their ranks, takes the child's changed sections, drops
  their stale ranks and stops when both sides changed the same slide. On a generated captions conflict,
  take either side and regenerate; never hand-merge generated files. Store ranks only after every child
  that touched a ranked slide has merged and its slides were re-extracted and judged.
- After a child replies, check its stop condition (output file exists, check command exit 0, commit SHA),
  update the plan, and move on. Ask the child a follow-up only for a concrete defect; two round-trips at
  most, then fix it in a new child.

## Roles and preloads

Every child first reads `<skill-dir>/SKILL.md` and its brief, then **only** the preload files below, in
order. Reading other guides is allowed only when the brief or a preload points there for the task at hand.
`§` names a section heading to read; the rest of that file is skipped.

| Role | Phase | Preload (after `SKILL.md`) | Inputs | Writes, then stops |
|---|---|---|---|---|
| Layout scout | setup | `setup.md` | repository | proposed `.github/cracktro.md` and open questions in its reply; read-only |
| Context researcher | 1 | `default-deck.md` §Rules, §1; `repo-analysis.md` §Frame the questions, §Qualify the repository first; `content-rules.md`; `brand.md` | repository, landing page | `context.md`, `brand.json`, `brand/` |
| Inventory researcher | 2 | `default-deck.md` §Rules, §2; AW decks: `gh-aw-experiments.md`; Actions-only decks: `github-actions.md` §Read one workflow, §Map the pipeline; `ado-pipelines.md` only when `# @ado-aw` lock files exist | `context.md` | `inventory.json` |
| Intent researcher | 3 | `storytelling.md`; `story-intent.md`; AW decks: `workflow-prompts.md`; Actions-only decks: `github-actions.md` §Intent and evidence | `context.md`, `inventory.json` rows of its batch | dossier `intent` per AW or pipeline |
| Evidence researcher | 3 | `storytelling.md`; `story-evidence.md`; `default-deck.md` §3; `repo-analysis.md` §Collect per lens, §Check validity; Actions-only decks: `github-actions.md` §Intent and evidence; `data-refresh.md`; `refresh/evidence.md`; `content-rules.md` | dossiers with `intent`, `raw/` | dossier `evidence[]`, `raw/` cache, evidence ranges |
| Story architect | 4 | `storytelling.md`; `story-craft.md`; `default-deck.md` §4; `slide-patterns.md` (archetype names only) | `context.md`, `inventory.json`, all dossiers | `clusters.json`, dossier `narrative`, `stories/deck.json` with bands, roles, archetypes and transition questions |
| Skin and synth designer | 5 | `default-deck.md` §5; `brand.md`; `theme.md`; `mechanics.md` §Themes, sound and audio isolation | `context.md`, `brand.json` | skin, themes, `MUSIC` and `sound` sections of `deck.js`; commit |
| Shell builder | 6 | `default-deck.md` §Execution contract, §6; `mechanics.md`; `slide-patterns.md` §Title slide | `stories/deck.json`, skin commit | `index.html` script tags, one stub `deck/<id>.js` and `slides.md` section per planned id (in order), band headers, `TOURS`, shared kit helpers; commit |
| Slide producer | 5–6 | `storytelling.md`; `story-delight.md`; `story-craft.md` §5; `data-stories.md`; `visual-language.md`; `slide-patterns.md`; `mechanics.md`; `content-rules.md`; `speaker-notes.md`; `arrows.md` when it draws arrows; `voice.md` when voice is configured | its dossier, its band from `stories/deck.json`, `context.md` | its `deck/<id>.js`, its `slides.md` section (with Visualization), its `refresh/<slug>.md`, its voice clip, dossier `concepts[]`, `layout`; commit |
| Editor | 7 | `story-review.md`; `storytelling.md` | one band's dossiers and captures, `stories/deck.json` | dossier `review`, change requests in its reply; read-only for slide code |
| Rank runner | 7 | `story-rank.md` §Procedure; `SKILL.md` §Preview loop | merged branch | before the reviewers: `extract.json`, `records.json` and last-step captures of the slides to judge (steps 1, 2); after: rank, confirm, select and store (steps 4 to 7); commits only the Rank fields, after every child it judged has merged |
| Rank reviewer | 7 | `story-rank.md` §Rubric, §Flags | one band's records and captures, the anchor ids the brief names | JSON scores file; read-only |
| Verifier | 7 | `SKILL.md` §Preview loop; `default-deck.md` §7; `a11y.md`; `diagnose.md`; `perf.md` | merged branch | defect list per slide id, check results; fixes only shared-shell defects |

- No AWs (Actions-only, `default-deck.md` "Repository modes"): batch Intent + Evidence researchers per
  pipeline role, not AW cluster. Preload `github-actions.md`; drop `gh-aw-data.md`, `gh-aw-experiments.md`,
  `workflow-prompts.md`. Story architect: Actions deck arc (`github-actions.md` §Story strategies for
  Actions); no campaign, experiment, AW-proposal slide unless user asks.
- Calibration anchors: in a deck's first build there are none; the brief says so and the reviewers score
  against the rubric alone. On later passes, the coordinator names three slides that already scored at
  least 80.
- A small deck (fewer than about 12 AWs) may combine Intent and Evidence researchers per batch, and the
  Story architect may draft `deck.json` without a separate Narrative analyst; never combine research with
  slide production, and the Editor and Rank reviewers are always fresh.
- Batch research children by cluster or by about five AWs each; they share `raw/` and never repeat a query
  another child cached.
- One slide producer per slide. It owns exactly its `deck/<id>.js` file and its `slides.md` section; it
  never edits `deck.js`, `index.html`, other slides or Rank fields, and never commits `captions.js`. When
  it needs a shared helper, it defines it locally in its slide file and names it in its reply; the
  coordinator decides whether a shell child promotes it.
- In a single-file deck (`deck.js` only), run slide producers one at a time, each rebasing on the last.

## Brief template

Each brief is one Markdown file. Keep it under about 120 lines; link inputs rather than pasting them.

```markdown
<Role> for the <product> cracktro deck. The user asked: "<verbatim request>".
You own: <files or dossier fields>, in YOUR worktree. Do not edit anything else.

## Preload (read in this order, nothing else unless a preload points there)
1. <absolute skill-dir>/SKILL.md
2. <absolute skill-dir>/<guide>.md §<section>
...

## Inputs
- <absolute path>: <what it holds>

## Context
<For a slide: its id, dossier path, band thesis and question, its role (Establisher, build, Peak,
Release), incoming and outgoing transition questions, and the other slides of its band in order
(id, heading, Summary, archetype). Never slides from other bands.>

## Rules
- Never invent data; label illustrative numbers. Keep the slide id. Headings stay unique deck-wide.
- <role-specific rules: archetype to avoid, frozen slides, people mode, visibility gate>

## Verify
<the exact commands: node --check, story/check.mjs, serve.mjs --port 0 and the printed URL,
verify/diagnose.mjs, verify/overflow.mjs, verify/shoot.mjs for <id>, light and dark captures>
Stop your preview server afterwards.

## Finish
Commit only <paths> with the trailer the host requires<, using `git -c user.name=… -c user.email=… commit`
when the coordinator found no identity>. Do not push or open a PR. Read-only roles: make no commits.
Reply in at most 10 lines: commit SHA, files changed, one-line description of the result,
checks run and their results, capture path, blockers and helpers you added. Add up to 3 lines on anything
unclear or wrong in your preloads.
```

## Pipeline

```mermaid
flowchart LR
  S[Layout scout] --> L[Coordinator: layout + scaffold --minimal]
  C[Context] --> R[Intent + evidence batches]
  I[Inventory] --> R
  R --> A[Story architect] --> G{Phase 4 gate}
  L --> G
  G --> K[Skin and synth] --> H[Shell builder] --> P[Slide producers, 2 at a time]
  P --> E[Editors per band] --> N[Rank runner] --> Q[Rank reviewers per band] --> N2[Rank runner: store] --> V[Verifier]
  N2 -->|below 80| P
```

The coordinator merges after the skin, shell and each slide producer; runs the Editors, the Rank runner
and the Rank reviewers on the merged branch; sends change requests and sub-80 slides back to new slide-producer children
(`story-rank.md` Remaking the selected slides); then runs the Verifier and prepares the PR itself.
