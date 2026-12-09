# Child sessions: keep the coordinator's context small

Load when creating a deck (`default-deck.md`), remaking slides (`story-rank.md`), or updating a deck with
several slide changes (`update.md`). Deck work reads large files (`deck.js`, slide code, API dumps,
screenshots, voice logs). Done in one session, that context is compacted and loses the plan. So one
**coordinator** session plans, gates and merges; every research, story, production and review task runs in
its own **child session** that preloads only the files its role needs and replies with a short summary.

## Coordinator rules

- The coordinator owns the user conversation, the layout, the phase 4 gate, `deck.json`, the merge order
  and the final report. It reads files under `.cracktro-work/` (briefs, `inventory.json`, `clusters.json`,
  `deck.json`), child replies and one capture per finished slide; never child transcripts, raw API output,
  `deck.js` or `deck/<id>.js`, except to resolve a merge conflict.
- Create children with `create_session` (one task each, coordinated with the creator, model
  `claude-opus-5.5`). Without `create_session`, use fresh subagents with the same briefs; without either,
  run the roles in order in one session and state that limitation at handoff. Never skip a role's checks.
- Concurrency: up to four research or story children (no browser) at a time; at most **two** children that
  open a browser, build voice or load the deck (shell, slide producers, reviewers with captures, verifier).
  Start the next child when one finishes.
- Write each brief to `.cracktro-work/kickoffs/<role>-<id>.md` and keep the kickoff message short: the
  user's request verbatim, then "read the brief at `<absolute path>` first and follow it exactly". Generate
  many briefs with a script file in `.cracktro-work/` (for example `gen-kickoffs.mjs` reading `deck.json`),
  not a long inline shell command.
- Children run in their own worktrees, where ignored files are absent. Give every path as an absolute path
  in the coordinator's checkout: the scratch folder, `<skill-dir>` (the installed skill is ignored; a child
  that needs it inside its worktree copies it there and never commits it), and shared `raw/` caches.
- Merge each finished child branch before starting a child whose slide neighbours it. On a `captions.js`
  or generated-metadata conflict, take either side and regenerate (`node <skill-dir>/scaffold.mjs
  --reading` or the host build); never hand-merge generated files.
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
| Context researcher | 1 | `default-deck.md` §Rules, §1; `content-rules.md`; `brand.md` | repository, landing page | `context.md`, `brand.json`, `brand/` |
| Inventory researcher | 2 | `default-deck.md` §Rules, §2; `gh-aw-experiments.md`; `ado-pipelines.md` only when `# @ado-aw` lock files exist | `context.md` | `inventory.json` |
| Intent researcher | 3 | `storytelling.md`; `story-intent.md`; `workflow-prompts.md` | `context.md`, `inventory.json` rows of its batch | dossier `intent` per AW |
| Evidence researcher | 3 | `storytelling.md`; `story-evidence.md`; `default-deck.md` §3; `data-refresh.md`; `refresh/evidence.md`; `content-rules.md` | dossiers with `intent`, `raw/` | dossier `evidence[]`, `raw/` cache, evidence ranges |
| Story architect | 4 | `storytelling.md`; `story-craft.md`; `default-deck.md` §4; `slide-patterns.md` (archetype names only) | `context.md`, `inventory.json`, all dossiers | `clusters.json`, dossier `narrative`, `deck.json` with bands, roles, archetypes and transition questions |
| Skin and synth designer | 5 | `default-deck.md` §5; `brand.md`; `theme.md`; `mechanics.md` §Themes, sound and audio isolation | `context.md`, `brand.json` | skin, themes, `MUSIC` and `sound` sections of `deck.js`; commit |
| Shell builder | 6 | `default-deck.md` §Execution contract, §6; `mechanics.md`; `slide-patterns.md` §Title slide | `deck.json`, skin commit | `index.html` script tags, one stub `deck/<id>.js` and `slides.md` section per planned id (in order), band headers, `TOURS`, shared kit helpers; commit |
| Slide producer | 5–6 | `storytelling.md`; `story-delight.md`; `story-craft.md` §5; `data-stories.md`; `visual-language.md`; `slide-patterns.md`; `mechanics.md`; `content-rules.md`; `speaker-notes.md`; `arrows.md` when it draws arrows; `voice.md` when voice is configured | its dossier, its band from `deck.json`, `context.md` | its `deck/<id>.js`, its `slides.md` section (with Visualization), its `refresh/<slug>.md`, its voice clip, dossier `concepts[]`, `layout`; commit |
| Editor | 7 | `story-review.md`; `storytelling.md` | one band's dossiers and captures, `deck.json` | dossier `review`, change requests in its reply; read-only for slide code |
| Rank reviewer | 7 | `story-rank.md` §Rubric, §Flags; calibration anchors | one band's records and captures | JSON scores file; read-only |
| Verifier | 7 | `SKILL.md` §Preview loop; `default-deck.md` §7; `a11y.md`; `diagnose.md`; `perf.md` | merged branch | defect list per slide id, check results; fixes only shared-shell defects |

- A small deck (fewer than about 12 AWs) may combine Intent and Evidence researchers per batch, and the
  Story architect may draft `deck.json` without a separate Narrative analyst; never combine research with
  slide production, and the Editor and Rank reviewers are always fresh.
- Batch research children by cluster or by about five AWs each; they share `raw/` and never repeat a query
  another child cached.
- One slide producer per slide. It owns exactly its `deck/<id>.js` file and its `slides.md` section; it
  never edits `deck.js`, `index.html`, other slides or `captions.js` by hand. When it needs a shared helper,
  it defines it locally in its slide file and names it in its reply; the coordinator decides whether a
  shell child promotes it.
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
Commit only <paths> with the trailer the host requires. Do not push or open a PR.
Reply in at most 10 lines: commit SHA, files changed, one-line description of the result,
checks run and their results, capture path, blockers and helpers you added.
```

## Pipeline

```mermaid
flowchart LR
  S[Layout scout] --> C[Context] --> I[Inventory] --> R[Intent + evidence batches]
  R --> A[Story architect] --> G{Phase 4 gate}
  G --> K[Skin and synth] --> H[Shell builder] --> P[Slide producers, 2 at a time]
  P --> E[Editors per band] --> Q[Rank reviewers per band] --> V[Verifier]
  Q -->|below 80| P
```

The coordinator merges after the skin, shell and each slide producer; runs the Editor and Rank reviewers
on the merged branch; sends change requests and sub-80 slides back to new slide-producer children
(`story-rank.md` Remaking the selected slides); then runs the Verifier and prepares the PR itself.
