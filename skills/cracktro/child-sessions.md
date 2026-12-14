# Child sessions: keep the coordinator's context small

Load when creating a deck (`default-deck.md`), remaking slides (`story-rank.md`), or updating a deck with
several slide changes (`update.md`). Deck work reads large files (`deck.js`, slide code, API dumps,
screenshots, voice logs). Done in one session, that context is compacted and loses the plan. So one
**coordinator** session plans, gates and merges; every research, story, production and review task runs in
its own **child session** that preloads only the files its role needs and replies with a short summary.

## Coordinator rules

Branch merges and per-child commits below apply to isolated worktrees. The shared-checkout fallback
overrides those rules with serialized Git writes and coordinator integration of shared files.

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
  and shell. If isolated children cannot obtain their inputs or install the skill, or `create_session`
  is unavailable, use the shared-checkout fallback below; without subagents either, run the roles in
  order in one session and state that limitation at handoff. Never skip a role's checks.
- Wait for children by ending your turn: the host wakes the coordinator with an idle notification when a
  child finishes. Never poll output files with `sleep`; `read_agent` does not read child sessions.
- Concurrency: up to four research or story children (no browser) at a time; at most **two** children
  that open a browser, build voice or load the deck (theme designer, shell, slide producer, rank runner,
  verifier). Within that limit, run one slide producer at a time for every deck layout, including remakes.
  Finish it, merge its branch,
  regenerate captions and commit them, then archive it before starting the next producer from the updated
  deck branch. In a shared checkout, integrate its output instead of merging its branch. In a shared `.git`,
  start the first child and wait until its branch is initialized
  before creating the second, so concurrent branch renames do not contend on shared refs. If the audience
  is missing, get the Layout scout's mined profile and record it before launching audience-dependent
  research or authoring.
- Commit identity: follow `SKILL.md`'s name/email check before the coordinator's first commit.
  When either is missing, give every committing brief the exact
  `git -c user.name=<name> -c user.email=<email> commit` form with the confirmed identity.
- Make every kickoff self-contained by default: include the complete role brief, not an instruction to
  read a coordinator-local file. An optional `.cracktro-work/kickoffs/<role>-<id>.md` is the coordinator's
  record, not the child's delivery mechanism. Follow the input and skill handoff below.
- The coordinator is the only writer of tracked generated files (`captions.js`, or `reading.js` in older
  decks) and of `#### Rank` fields. Children commit their slide code, canonical `slides.md` fields and
  voice clips; they may regenerate captions locally to preview but never stage them, and never run
  `rank.mjs store`. After merging a child, regenerate once (`node <skill-dir>/scaffold.mjs --reading` or
  the host build), check it exits 0 and commit the result with the merge.
- Merge each finished slide producer before starting the next. When `slides.md`
  conflicts (or already diverged, such as a Rank-only `store` on the deck branch against a child's
  caption edits), merge it with `story/merge-slides.mjs` (`story-rank.md` §Parallel sessions), never by
  taking a side: it keeps untouched sections and their ranks, takes the child's changed sections, drops
  their stale ranks and stops when both sides changed the same slide. On a generated captions conflict,
  take either side and regenerate; never hand-merge generated files. Store ranks only after every child
  that touched a ranked slide has merged and its slides were re-extracted and judged.
- Close each child once it is done: after its branch has merged (or its reply was integrated) and no
  follow-up is pending, archive the child session (`archive_session` or the host's equivalent) before
  starting the next one. Finished children left open keep their worktree, browser and voice model and
  count against the applicable concurrency limit. Never archive a child with
  unmerged commits, an open pull request or work still running.
- After a child replies, check its stop condition (output file exists, check command exit 0, commit SHA),
  update the plan, and move on. Ask the child a follow-up only for a concrete defect; two round-trips at
  most, then fix it in a new child.

## Checkpoint and restart

At a requested checkpoint, record a portable handoff in an authorized draft update or in user-visible
output the user can preserve. Do not rely on the conversation transcript, ignored `.cracktro-work/`
files, or the branch name. Do not automatically push. Record the current integrated revision only after
the coordinator has integrated the completed ownership set; record a pushed revision only after
confirming that exact commit was pushed. Keep uncommitted local work separate from both revisions.

The handoff is JSON with this shape:

```json
{
  "version": 1,
  "lastIntegratedRevision": "<full commit SHA>",
  "lastPushedRevision": null,
  "plannedSlides": ["slide-a", "slide-b", "slide-c"],
  "activeSlide": "slide-b",
  "unfinished": ["Add slide-b's required Reading equivalent, then verify it."],
  "checksOwed": ["Run the story and build checks on the integrated revision."],
  "partialSave": false,
  "verified": {
    "slide-a": {
      "revision": "<full commit SHA>",
      "result": "pass",
      "checks": ["story check", "reading check"]
    }
  }
}
```

`plannedSlides` comes from the explicit plan, not from the slides currently loaded. List the active ID,
unfinished work and checks still owed. Record per-slide checks with their exact commit SHA; a pass from
another revision is not current verification. `partialSave` describes whether the checkpoint record
itself is incomplete, not whether slide work remains: an explicit partial save stays incomplete and
cannot claim any slide verified. Scratch and raw evidence stay out of Git.

On restart, first reconcile the handoff against the checkout; do not infer recovery from the draft
branch or an earlier successful check. Save the handoff JSON as a local input file, then run:

```bash
node <skill-dir>/story/handoff.mjs --handoff <handoff.json>
```

This read-only command compares planned IDs with the canonical `slides.md`, per-slide source files,
`index.html` registrations and required Reading equivalents. It reuses the slide parser, missing-reading
check, deck diagnostics and script-registration check; it never edits deck files. It reports whether
the checkout matches the integrated revision, whether that revision is confirmed pushed, and whether
uncommitted local changes are invisible to a fresh checkout. A single-file deck cannot be attributed
per slide statically, so its implementation status requires manual inspection.

Use the report as a routing gate:

- `planned-only`: absent from the current canonical list and without slide-module artifacts. Do not
  describe it as recovered.
- `partially-integrated`: some of its canonical section, code, registration or required Reading work
  exists, but the report lists missing pieces. Route only those missing pieces to its one producer.
- `integrated-but-unverified`: canonical section, implementation, registration and required Reading
  equivalent are present, but no current pass is established. Re-run the owed checks before proceeding.
- `integrated-and-verified`: all of the above is present, the handoff is not partial, the checkout is
  clean at the integrated SHA, source captions are current, and the recorded pass is for that exact
  SHA.

For example, after a restart with A integrated and verified, B registered with code but missing
Reading, and C planned only, preserve A, send only B's missing Reading work to one producer, integrate
and re-run reconciliation and checks, then start C. Reconciliation is read-only and repeatable: it
does not append registrations or Reading sections. If the draft is older than the integrated revision,
report the revision mismatch and missing work as-is; do not claim local edits were recovered. Always
distinguish local-only changes from what the last confirmed pushed revision exposes.

## Isolated child handoff

Children may be sandboxed to their own worktree. Neither an absolute coordinator path nor a sibling
worktree makes a file readable there. Ignored `.cracktro-work/` inputs, installed skills and caches do
not arrive through a branch merge. Never ask a child to read or copy from the coordinator worktree,
weaken isolation, or retry a denied cross-worktree read.

Before launching each child:

1. Include the task, ownership, relevant user requirements, repository mode, layout values, audience
   summary and Audience section (familiarity, goal, tone, depth, evidence and assumptions; the Layout
   scout mines these when missing), phase-gate
   decisions, checks and stop condition in the kickoff. Include the role's preload list from the table
   below; guide names resolve against the child's own installation, not the coordinator's.
2. Name the exact reviewed immutable release tag used by the coordinator. Read it from the installed
   `SKILL.md` `metadata.github-ref` and confirm with `node <skill-dir>/scaffold.mjs --version`;
   use the layout's pinned release only if it agrees. Never choose latest independently in each child,
   substitute a branch or SHA, or use `--pin`. Resolve an unversioned install or mismatch before launch.
   Include this bootstrap in the kickoff, replacing `vX.Y.Z` with that exact tag:

   ```bash
   gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force </dev/null
   node .agents/skills/cracktro/scaffold.mjs --version
   ```

   Run from the child's repository root, keep the installation ignored, and require the printed tag to
   match before loading `SKILL.md` and the role preloads. If that path differs, resolve the child-local
   installed directory. On an install failure, report it; use `setup.md`'s Git install at the same tag
   only when permitted, or return to the coordinator for the fallback. Do not copy the parent's install.
3. Inventory the role-specific inputs in the table: inline small text/JSON (for example its dossier,
   band context and inventory batch); transfer larger files, brand assets, records and captures through
   host-supported attachments or an explicit copy into the child's worktree by an authorized host.
   List each destination relative to the child's root and verify it exists before work starts.
   For a slide producer, seed its dossier as `.cracktro-work/stories/<slide-id>.json` in that worktree
   (create the ignored directory when needed) and name that child-local file as `STORY_FILE` in the
   brief; never leave the child to infer or copy it from a coordinator path.
   A committed input may instead arrive on the named base branch; merge its prerequisite commit first.
   Keep scratch ignored: never force-add `.cracktro-work/` or commit raw/private evidence to transport it.
   Reference paths only after delivery is confirmed, and expand repository-relative paths in the child.
4. Specify the return route too. Tracked outputs arrive through the child's commit; ignored dossiers,
   research, caches and captures need a host transfer back or inline contents in the reply when small.
   A reply naming an inaccessible path is not a handoff. The coordinator verifies received files before
   starting dependent roles. If no supported transfer exists, choose the shared-checkout fallback.

`raw/` is a logical cache, not a cross-worktree shared directory. Give researchers only the relevant
cached responses and their query/window/snapshot metadata; merge returned cache additions before
dispatching dependent batches. If a response was not delivered, record and coordinate any new query
rather than assuming the child can read another session's cache.

## Shared-checkout subagent fallback

Use fresh `task` subagents (or the host's equivalent) sharing the coordinator's checkout when isolated
children cannot bootstrap. Keep the same role boundaries, self-contained briefs, preloads and checks;
state this fallback in the handoff. These agents share files, the index and HEAD: there are no child
branches to merge. Use at most **two** active subagents, including research-only roles, and run dependent
roles only after their inputs are complete. Run slide producers one at a time for every deck layout.

- Assign disjoint output paths. Producers write only their slide module and assigned refresh/voice
  files; return their canonical slide fields as a separate ignored per-slide text fragment or inline
  reply. After each producer finishes, the coordinator alone integrates these into `slides.md`,
  handles shared-shell changes, regenerates and commits captions, and archives the producer before
  starting the next. The coordinator stores ranks only after the changed slides are re-judged.
  The Shell builder still owns shell setup in its earlier, sequential phase. Never let concurrent agents edit
  separate sections of the same file. No brief-generator or splice helper is required.
- Default to subagents making no commits: the coordinator reviews and commits each completed ownership
  set. If agents must commit, serialize **all** Git mutations (add, commit, merge, rebase, checkout);
  the coordinator grants one writer at a time. Stage new owned files explicitly and commit only the
  owned paths with every option before `--`:
  `git -c user.name=<name> -c user.email=<email> commit --only -m "<subject>" -m "<trailer>" -- <owned-paths>`.
  Anything after `--` is a pathspec, so a `-m` placed there fails with `pathspec '-m' did not match`.
  This excludes unrelated staged work. Never use `git add .`, `git add -A` or `git commit -a`.
- Do not stash another agent's work, switch branches under running agents, or delete an `index.lock`
  to make progress. On a lock collision, stop Git writes, wait for the known writer to finish, inspect
  status and retry serially; an unexplained persistent lock is a blocker, not permission to remove it.
  Worktrees also share refs and the stash list; do not use stash for cross-session handoff.
- Validate the integrated deck after all writers finish. Report which outputs and checks belong to each
  role; do not treat a shared-checkout subagent's intermediate HEAD as an isolated child commit.

## Roles and preloads

Every child receives its brief inline, bootstraps the same skill release locally, then reads
`<skill-dir>/SKILL.md` and **only** the preload files below, in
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
| Theme designer | 5 | `default-deck.md` §5. Build the branded theme, §Theme designer; `brand.md`; `theme.md`; `mechanics.md` §Themes | `context.md`, `brand.json`, `brand/`, band list from `stories/deck.json` | its own brand research in `brand/`, moodboard `theme.md`, first skin, band `THEME`s, tokens and loader colours in `deck.js`, captures; commit |
| Synth designer | 5 | `default-deck.md` §Synth designer; `mechanics.md` §Themes, sound and audio isolation | `context.md`, moodboard, theme commit | `MUSIC`, `THEME.prog` and `sound` sections of `deck.js`; commit |
| Shell builder | 6 | `default-deck.md` §Execution contract, §6; `mechanics.md`; `slide-patterns.md` §Title slide | `stories/deck.json`, theme and synth commits | `index.html` script tags, one stub `deck/<id>.js` and `slides.md` section per planned id (in order), band headers, `TOURS`, shared kit helpers; commit |
| Slide producer | 5–6 | `storytelling.md`; `story-delight.md`; `story-craft.md` §5; `data-stories.md`; `visual-language.md`; `slide-patterns.md`; `mechanics.md`; `content-rules.md`; `speaker-notes.md`; `arrows.md` when it draws arrows; `voice.md` when voice is configured | its dossier, its band from `stories/deck.json`, `context.md` | its `deck/<id>.js`, its `slides.md` section (with Visualization), its `refresh/<slug>.md` with `review.stage: plan`, its voice clip, dossier `concepts[]`, `layout`; commit |
| Editor | 7 | `story-review.md`; `storytelling.md` | one band's dossiers and captures, `stories/deck.json` | dossier `review` and the persisted refresh Story block updated to `review.stage: slide`; change requests in its reply; read-only for slide code |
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
- The Theme designer is always a dedicated child, even for a small deck: it researches the repository's
  visual identity itself and must not reuse the starter's green grid look (`default-deck.md` §5). Give it
  web access for the landing page, docs and brand pages, and count it as a browser child.
- Batch research children by cluster or by about five AWs each; deliver relevant `raw/` cache entries
  using the handoff above and coordinate queries so children do not repeat delivered cached work.
- One slide producer per slide. It owns exactly its `deck/<id>.js` file and its `slides.md` section; it
  never edits `deck.js`, `index.html`, other slides or Rank fields, and never commits `captions.js`. When
  it needs a shared helper, it defines it locally in its slide file and names it in its reply; the
  coordinator decides whether a shell child promotes it. A remake never deletes or edits the hero/title
  slide or band-title slides; these structural slides are outside the selected content slide's ownership.
- For single-file and split decks alike, each slide producer starts from the deck branch after the
  previous producer's work and regenerated captions are committed.

## Brief template

Inline the complete brief in the kickoff. Aim for about 120 lines before input payloads; inline small
inputs and deliver larger ones as described above, never replace required context with a parent path.

```markdown
<Role> for the <product> cracktro deck. The user asked: "<verbatim request>".
You own: <files or dossier fields>, in YOUR worktree. Do not edit anything else.

## Bootstrap
Reviewed Cracktro release: <exact tag>. Base branch/prerequisite commit: <branch, SHA>.
<child-local install command and version check from Isolated child handoff>
Shared-checkout fallback: <if applicable, existing local skill path, output ownership and Git writer>.

## Preload (read in this order, nothing else unless a preload points there)
1. <child-local skill-dir>/SKILL.md
2. <child-local skill-dir>/<guide>.md §<section>
...

## Inputs
- <inline content, or confirmed child-local destination>: <what it holds and how it was delivered>

## Context
Audience: <layout audience summary, prior knowledge, goal, tone, depth, evidence and assumptions;
distinguish deck readers from product users; do not re-infer it independently>.
<For a slide: its id, dossier path, band thesis and question, its role (Establisher, build, Peak,
Release), incoming and outgoing transition questions, and the other slides of its band in order
(id, heading, Summary, archetype). Never slides from other bands.>

## Rules
- Never invent data; label illustrative numbers. Keep the slide id. Headings stay unique deck-wide.
- Preserve the hero/title slide and every band-title slide; a remake owns only its assigned content slide.
- Use only the canonical slide-list vocabulary: Notes is `illustrative` or omitted. Visualization keys and ids:
  - `slide-type`: `data`, `diagram`, `concept`, `guide`, `code`, `header`, `title`
  - `analytical-intent`: `comparison`, `ranking`, `distribution`, `correlation`, `part-to-whole`, `temporal`, `flow`, `hierarchy`, `uncertainty`, `spatial`
  - `narrative-pattern`: `contrast`, `reveal`, `accumulation`, `transformation`, `journey`, `anomaly`, `contextualization`, `rhythm`, `overview-to-detail`
  - `techniques`: `bar-chart`, `dot-plot`, `slope-chart`, `dumbbell`, `bump-chart`, `histogram`, `strip-plot`,
    `beeswarm`, `box-plot`, `quantile-dotplot`, `hops`, `interval-plot`, `scatter-plot`, `connected-scatter`,
    `line-chart`, `area-chart`, `sparkline`, `timeline`, `calendar-heatmap`, `heatmap`, `stacked-bar`,
    `waterfall`, `treemap`, `pie-chart`, `unit-chart`, `sankey`, `funnel`, `flow-diagram`, `swimlane`,
    `network-graph`, `tree-diagram`, `map`, `small-multiples`, `big-number`, `table`, `data-comic`,
    `code-listing`, `illustration`
  - `composition`: `single`, `juxtaposed`, `superposed`, `sequential`, `nested`, `panels`, `dashboard`
  - `animation`: `none`, `progressive-reveal`, `staged-transition`, `morph`, `playhead`, `semantic-zoom`, `outcome-loop`, `ambient`
  - `devices`: `annotation`, `highlight`, `direct-labels`, `reference-line`, `pictograms`, `perspective`, `predict-reveal`, `evidence-drill`
  - `continuity` is free text. `custom:<kebab-name>` is accepted for `techniques`, `composition` and `animation`.
- Before including a suggested key point, verify it against the delivered data plan; omit it or flag the
  discrepancy instead of repeating an unverified figure.
- <role-specific rules: archetype to avoid, frozen slides, people mode, visibility gate>

## Verify
Run from the repository root. Set `SKILL_DIR`, `DECK_DIR`, `JS_FILE`, `SLIDE_ID`, `STORY_FILE`,
`SCORES_FILE` and `PREVIEW_URL` to the confirmed child-local paths and printed URL. `JS_FILE` is the
owned slide module, whether the deck is split or single-file; `SCORES_FILE` is a temporary JSON array
with this slide's current `{ "id": "<slide-id>", "scores": { ... } }` rubric entry.
Use the editor rather than Python or heredoc string replacement for JS changes; after each edit run
`node --check "$JS_FILE"`. Then run:

```bash
node "$SKILL_DIR/story/rank.mjs" total "$SLIDE_ID" --scores "$SCORES_FILE" --slides "$DECK_DIR/slides.md"
node "$SKILL_DIR/story/check.mjs" --deck "$DECK_DIR" --slides "$DECK_DIR/slides.md" --no-rank "$STORY_FILE"
node "$SKILL_DIR/refresh/evidence.mjs"
# Run only if the repository root is safe to expose to local clients; start async and use its URL as PREVIEW_URL.
node "$SKILL_DIR/serve.mjs" --dir "$DECK_DIR" --serve . --port 0
node "$SKILL_DIR/verify/smoke.mjs" "$PREVIEW_URL"
node "$SKILL_DIR/verify/overflow.mjs" "$PREVIEW_URL" "$SLIDE_ID"
node "$SKILL_DIR/verify/diagnose.mjs" "$PREVIEW_URL" scan "$SLIDE_ID"
node "$SKILL_DIR/verify/shoot.mjs" "$PREVIEW_URL" "$SLIDE_ID" --theme light --out "$TMPDIR/shoot-light"
node "$SKILL_DIR/verify/shoot.mjs" "$PREVIEW_URL" "$SLIDE_ID" --theme dark --out "$TMPDIR/shoot-dark"
```

In the reply, list each check as `pass`, `skip` or `fail`, with a reason for every skip. Record
`rank-total`, `node-check`, `story-check`, `evidence`, `smoke`, `overflow`, `diagnose`, `shoot-light` and
`shoot-dark` separately. If the evidence check finds zero panels, report `skip` rather than `pass`.
Stop your preview server afterwards.

## Finish
Commit only <paths> with the trailer the host requires<, using `git -c user.name=… -c user.email=… commit`
when the coordinator found no identity>. Do not push or open a PR. Read-only roles: make no commits.
Shared-checkout fallback: no commits unless the coordinator grants the serialized Git writer slot;
then use a pathspec-only commit. Return ignored outputs via <host transfer or inline reply>.
Reply in at most 10 lines: commit SHA, files changed, one-line description of the result,
checks run and their results, delivered capture location, blockers and helpers you added. Small inline
output payloads are separate from this summary. Add up to 3 lines on anything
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
  G --> K[Theme designer] --> Y[Synth designer] --> H[Shell builder] --> P[Slide producers, one at a time]
  P --> E[Editors per band] --> N[Rank runner] --> Q[Rank reviewers per band] --> N2[Rank runner: store] --> V[Verifier]
  N2 -->|below 80| P
```

The coordinator merges after the theme, synth, shell and each slide producer; runs the Editors, the Rank runner
and the Rank reviewers on the merged branch; sends change requests and sub-80 slides back to new slide-producer children
(`story-rank.md` Remaking the selected slides); then runs the Verifier and prepares the PR itself.
