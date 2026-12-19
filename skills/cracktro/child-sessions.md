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
  retrospective window rule (`default-deck-context.md` §Window) in every research brief.
- The coordinator owns the user conversation, the layout, the phase 4 gate, `stories/deck.json`, the merge
  order and the final report. It reads files under `.cracktro-work/` (briefs, `inventory.json`,
  `clusters.json`, `stories/deck.json`), short child replies, check summaries and capture paths only
  (`coordinator-card.md`). Never load images, child transcripts or raw API output. Open slide code
  only for a merge conflict.
- The coordinator also writes `.github/cracktro.md` from the Layout scout's proposal and runs
  `node <skill-dir>/scaffold.mjs --minimal` itself (setup, not slide work; per-slide `deck/<id>.js` is the default), then commits both on the deck
  branch. The Shell builder replaces the minimal skeleton's slides and syncs `index.html` script order with
  `node <skill-dir>/scaffold.mjs --sync-scripts`; never scaffold the tutorial for a
  default deck.
- Create children with `create_session` (one task each, coordinated with the creator). Leave the model,
  reasoning effort and context tier unset so children inherit the coordinator's, unless the user chose
  one for children (if the user opts into tiered cost routing, keep Opus-class reasoning on Story architect,
  Theme designer, Slide producer, Editor and Rank reviewer, and use a fast/standard tier only for mechanical
  scouts or deterministic verifiers). Set `base_branch` to the deck branch for every child, and create a committing child
  only after merging every commit it builds on; a worktree from the default branch misses the layout, skin
  and shell. If isolated children cannot obtain their inputs or install the skill, or `create_session`
  is unavailable, use the shared-checkout fallback below; without subagents either, run the roles in
  order in one session and state that limitation at handoff. Never skip a role's checks.
- Wait for children by ending your turn: the host wakes the coordinator with an idle notification when a
  child finishes. Never poll output files with `sleep`; `read_agent` does not read child sessions.
- Run up to four independent slide producers in parallel, including their browser checks, for new
  slides, updates and remakes. Use one isolated worktree per slide. For other roles, keep the limits
  of four research or story children (no browser) and two browser, voice or deck-loading children.
  In a shared `.git`, wait for each branch to initialize before creating the next, not for the child
  to finish. If the audience is missing, record the Layout scout's mined profile before launching
  audience-dependent work.
- Start each batch from the same committed deck SHA after the shell and prerequisites land. Assign
  distinct slide IDs, source ranges, scratch directories and visual concepts. Defer slides that need
  another producer's result to the next batch. Include the preview rule below in **every kickoff**;
  producers do not preload this guide.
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
- Merge finished producers **one at a time** in planned order, not completion order. When `slides.md`
  conflicts (or already diverged, such as a Rank-only `store` on the deck branch against a child's
  caption edits), merge it with `story/merge-slides.mjs` (`story-rank.md` §Parallel sessions), never by
  taking a side: it keeps untouched sections and their ranks, takes the child's changed sections, drops
  their stale ranks and stops when both sides changed the same slide. On a generated captions conflict,
  take either side and regenerate; never hand-merge generated files. Preserve each assigned block in a
  monolithic `deck.js`. On a voice index conflict, start with the coordinator's index, rebuild the
  child's entries from merged captions (`voice.md`) and check sync. Store ranks only after every
  child that touched a ranked slide has merged and its slides were re-extracted and judged.
- Close each child once it is done: after its branch has merged (or its reply was integrated) and no
  follow-up is pending, archive the child session (`archive_session` or the host's equivalent) before
  reusing its slot. Finished children left open keep their worktree, browser and voice model and
  count against the applicable concurrency limit. Never archive a child with
  unmerged commits, an open pull request or work still running.
- After a child replies, check its stop condition (output file exists, check command exit 0, commit SHA),
  update the plan, and move on. Ask the child a follow-up only for a concrete defect; two round-trips at
  most, then fix it in a new child.

### Preview ports

Each slide must bind a **distinct port** from every other active worker, including the coordinator
and verifiers. Worktrees share the host's ports. Run `verify/slide.mjs` without a URL: it binds
loopback port `0` and closes its own server. For a separate preview run `node "$SKILL_DIR/serve.mjs" --port 0`
in the worker's checkout (`--room-port 0` too if using `--room`). The OS assigns and holds the port
in one operation. Never probe then release a port, use the default 4329, or derive ports from slot numbers.

Keep the process handle and exact printed URL (including port and deck path) local to that slide.
Use only that URL for its browser and standalone checks. On `EADDRINUSE`, retry with port `0` and
read the new URL; never attach to or stop the existing listener. If a host preview cannot bind
dynamically, serialize that check. Stop only your own servers on success, failure or cancellation.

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

`plannedSlides` comes from the explicit plan, not from the slides currently loaded. For parallel work,
set `activeSlide` to the next ID to integrate and list every in-flight ID and its work in `unfinished`.
List checks still owed. Record per-slide checks with their exact commit SHA; a pass from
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
   For a read-only rank reviewer, the caller verifies the release and delivers the two sections
   instead of requiring shell access. Otherwise include this bootstrap with the exact tag:

   ```bash
   gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force </dev/null
   node .agents/skills/cracktro/scaffold.mjs --version
   ```

   Run from the child's repository root, keep the installation ignored, and require the printed tag to
   match before loading the role preloads. Reuse an existing child-local installation only if its
   reviewed tag and version already match. If that path differs, resolve the child-local
   installed directory. If installation stalls at preview, stop that install and report the blocker
   rather than retrying the same prompt. On failure use `setup.md`'s Git install at the same tag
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
   research, caches and captures need a host transfer back. Only small text may be returned inline.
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
branches to merge. Allow up to four slide producers to draft disjoint modules in parallel; keep the
two-subagent limit for other roles. Serialize edits to a single-file deck. Distinct ports isolate
listeners, **not files**.

- Assign disjoint output paths. Producers write only their slide module and assigned refresh
  files; return their canonical slide fields as a separate ignored per-slide text fragment or inline
  reply. Wait for all writers to pause, then the coordinator alone integrates these into `slides.md`,
  handles shared-shell changes, regenerates captions and updates recorded voice. Run producer checks
  on the stable checkout using the same preview port rules. Commit and archive after checks; store
  ranks only after the changed slides are re-judged.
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

Every child receives its brief inline and uses the same skill release. **Slide producer and Rank
reviewer start directly at their row**, not `SKILL.md`, this guide or the coordinator's
reading list. Other roles start with `SKILL.md` once, then their row. Do not reread auto-loaded
instructions. `§` means read just that section (locate headings, then use `view_range`).
Follow a reference only to answer a specific outstanding question, not as another preload.

| Role | Phase | Preload | Inputs | Writes, then stops |
|---|---|---|---|---|
| Layout scout | setup | `setup.md` | repository | proposed `.github/cracktro.md` and open questions in its reply; read-only |
| Context researcher | 1 | `default-deck.md` §Rules; `default-deck-context.md`; `repo-analysis.md` §Frame the questions, §Qualify the repository first; `content-rules.md`; `brand.md` | repository, landing page | `context.md`, `brand.json`, `brand/` |
| Inventory researcher | 2 | `default-deck.md` §Rules; `default-deck-inventory.md`; AW decks: `gh-aw-experiments.md`; Actions-only decks: `github-actions.md` §Read one workflow, §Map the pipeline; `ado-pipelines.md` only when `# @ado-aw` lock files exist | `context.md` | `inventory.json` |
| Intent researcher | 3 | `storytelling.md`; `story-intent.md`; AW decks: `workflow-prompts.md`; Actions-only decks: `github-actions.md` §Intent and evidence | `context.md`, `inventory.json` rows of its batch | dossier `intent` per AW or pipeline |
| Evidence researcher | 3 | `storytelling.md`; `story-evidence.md`; `default-deck-evidence.md`; `repo-analysis.md` §Collect per lens, §Check validity; Actions-only decks: `github-actions.md` §Intent and evidence; `data-refresh.md`; `refresh/evidence.md`; `content-rules.md` | dossiers with `intent`, `raw/` | dossier `evidence[]`, `raw/` cache, evidence ranges |
| Story architect | 4 | `storytelling.md`; `story-craft.md`; `default-deck-arc.md`; `slide-patterns-archetypes.md` §Pick an archetype | `context.md`, `inventory.json`, all dossiers | `clusters.json`, dossier `narrative`, `stories/deck.json` with bands, roles, archetypes and transition questions |
| Theme designer | 5 | `default-deck-theme.md`; `brand.md`; `theme-design.md`; `mechanics-styling.md` §Themes | `context.md`, `brand.json`, `brand/`, band list from `stories/deck.json` | its own brand research in `brand/`, moodboard `theme.md`, first skin, band `THEME`s, tokens and loader colours in `deck.js`, themed `favicon.svg` linked from `index.html` and `og.html`, captures; commit |
| Synth designer | 5 | `default-deck-synth.md`; `mechanics-styling.md` §Themes, sound and audio isolation | `context.md`, moodboard, theme commit | `MUSIC`, `THEME.prog` and `sound` sections of `deck.js`; commit |
| Shell builder | 6 | `default-deck.md` §Execution contract; `default-deck-slides.md`; `mechanics-slides.md`; `slide-patterns-title.md` §Title slide | `stories/deck.json`, theme and synth commits | `index.html` script tags, one stub `deck/<id>.js` and `slides.md` section per planned id (in order), band headers, `TOURS`, shared kit helpers; commit |
| Slide producer | 5–6 | `remake-card.md` | its dossier, band and relevant audience, policy and evidence excerpts, source ranges | its slide block or module, its slide-list section (with Visualization), assigned refresh plan with `review.stage: plan`, recorded clip and voice index, dossier `concepts[]`, `layout`; commit |
| Editor | 7 | `story-review.md`; `storytelling.md` | one band's dossiers and captures, `stories/deck.json` | dossier `review` and the persisted refresh Story block updated to `review.stage: slide`; change requests in its reply; read-only for slide code |
| Rank runner | 7 | `story-rank.md` §Procedure; `SKILL.md` §Preview loop | merged branch | full-motion extract, records and captures on disk; rank summary and confirmation inputs for the coordinator; never stores or commits ranks |
| Rank reviewer | 7 | `story-rank.md` §Rubric, §Flags | audience, compact records, calibration anchors and accessible capture paths | read-only; return scores and visual defects as text, never images or files |
| Verifier | 7 | `SKILL.md` §Preview loop; `default-deck-review.md`; `a11y.md`; `diagnose.md`; `perf.md` | merged branch | defect list per slide id, check results; fixes only shared-shell defects |
| Integrated verifier | after every merge or fix | this guide §Integrated revision verification; `story-rank.md` §Procedure; `SKILL.md` §Preview loop; applicable Verifier check guides | exact integrated SHA, changed slide IDs, audience and required host checks | revision-scoped extraction, captures, check summary and fresh reviewer inputs; read-only |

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
  visual identity itself and must not reuse the starter's green grid look (`default-deck-theme.md`). Give it
  web access for the landing page, docs and brand pages, and count it as a browser child.
- Batch research children by cluster or by about five AWs each; deliver relevant `raw/` cache entries
  using the handoff above and coordinate queries so children do not repeat delivered cached work.
- One slide producer per slide. It owns its `deck/<id>.js` file (single-file deck: only its assigned
  block and slide-specific CSS in `deck.js`) and its `<slides>` section; it never edits shared shell
  code, `index.html`, other slides or Rank fields, and never commits `captions.js`. When
  it needs a shared helper, it defines it locally in its slide file and names it in its reply; the
  coordinator decides whether a shell child promotes it. A remake never deletes or edits the hero/title
  slide or band-title slides; these structural slides are outside the selected content slide's ownership.
- Before the next batch, commit regenerated captions, archive integrated producers and refresh
  source ranges, neighbours and the visualization inventory from the merged deck.

## Small slide handoffs

- Prefer `kickoff.agent: "cracktro-slide"` for producers and `cracktro-review` for rank reviewers
  when registered, supported and not overridden by the user. The host owner can install
  `agents/cracktro-slide.agent.md` and `agents/cracktro-review.agent.md` in `.github/agents/`
  before starting. Installing the skill alone does not register profiles. Do not change host
  configuration during a remake. If tool filtering prevents required checks, use the default
  agent with the same brief and role restrictions. Verify image access before assigning review.
- On the integrated base run `node <skill-dir>/story/rank.mjs locate <id>` from the host root.
  Pass its repository-relative `slides` and `js` files and inclusive line ranges, **not** their
  contents. Have the rank runner or shell builder pin the local CSS selector/range and relevant
  helper names, e.g. `rg -n -F -o -- "$SELECTOR" "$JS_FILE"` for selector lines, not source dumps. If a block
  is ambiguous, retry with a current `--extract <file>` or have the owning role confirm boundaries
  before editing. A range is a navigation hint, not permission to edit neighbouring slides.
- Deliver only the assigned record, dossier, evidence and visual findings, not an entire extract,
  research cache, skill, band dossiers or check logs. Condense neighbours to one line each, in order.
  Include relevant layout and host policy decisions, not a chain of guides to read. The card contains
  the checklist; `story/dossier.mjs` (`vocab`, `init`, `slide-md`) and `story/check.mjs --print-schema`
  supply the current vocabulary, valid starter JSON and canonical `slides.md` section skeleton on demand.
  Do not paste either into the kickoff or ask the child to read validator source.

## Visual handoff

- Keep screenshots out of coordinator and producer context. The capturing role writes files to
  private scratch, grouped by revision, slide id, step and theme. Reuse existing captures only for
  the same revision and rendering settings. Give the **existing** reviewer exact readable paths,
  never a directory to explore, inline images or base64. Prefer a same-worktree `task` reviewer.
  For isolated sessions use the verified transfer above; never reference another worktree.
- Brief the reviewer with §Rubric and §Flags from `story-rank.md` inline or by exact ranges, audience,
  anchors and compact judging records. No transcript, methods, source or prior author reasoning.
  Batch both final themes and flagged steps together for producer review; one reviewer per band
  for ranking, never per image. Keep the returned agent id per band until confirmation finishes.
  Send follow-up paths to that id, not its display name. If the host cannot resume reviewers,
  assign just the outstanding cases to a replacement. Include full-motion evidence; reduced-motion PNGs
  alone cannot establish animation quality. Keep the Editor's all-step review separate.
- Report inspected ids, steps and themes with `clean`, `{slide,step,theme,defect,suggestedFix}`
  entries or `blocked` with reasons. For ranking return a separate JSON array of `{id,scores,why,fix}`
  as text. The caller checks coverage and saves the array; send only the relevant defects to the
  producer. Only for an ambiguous finding may the producer inspect one targeted crop.
  Recheck changed frames; a fresh reviewer independently
  scores the merged slide. No image-capable reviewer or missing required evidence: report blocked,
  never guess, skip review or silently pass it.
- For a profile trial compare the same slide, revision and model. Check actual `toolTokenCount`
  (not just tool count), peak context, compactions, total input including reviewers and missed
  defects. Hosts may ignore filters. Report unavailable metrics rather than claiming savings.

## Integrated revision verification

After the initial ranking revision, every producer merge, and every later fix that changes the
integrated deck, dispatch a fresh, read-only Integrated verifier child before judging or storing
scores for that revision. One child may combine the Rank runner's browser work with the applicable
Verifier checks. The coordinator supplies the full commit SHA, changed slide IDs, layout and host
preview instructions, audience, required host checks, and relevant policy decisions. Do not make the
coordinator repeat these tasks or assume checks from another revision still apply.

The child confirms `HEAD` matches the supplied SHA before and after work, extracts with full motion,
captures the changed slides (all rank candidates on the initial pass), runs every supplied applicable
deterministic check, and prepares compact inputs for a fresh independent reviewer. Keep outputs in
private scratch grouped by full SHA, slide ID, step and theme. The child makes no source or Rank
changes, commits, merges or gate decisions. If the SHA changes during the work, or required browser,
check or artifact access is unavailable, return `blocked`; do not present partial or stale evidence
as a pass.

Example sequence:

| Pass | Revision and scope | Required work |
|---|---|---|
| Initial rank | `<sha-1>`; all non-frozen rank candidates | Full-motion extract and captures; run the supplied host checks; prepare reviewer inputs for that revision. |
| Integrated remake | `<sha-2>` after the serial producer merge; changed slide IDs | Repeat extraction, captures and applicable checks on `<sha-2>`; prepare a fresh independent review. |
| Fix | `<sha-3>` after a fix changes the revision; affected slide IDs | Repeat on `<sha-3>`. Do not reuse `<sha-2>` captures, check results or reviewer scores. |

Return only a compact handoff: full SHA; slide IDs covered; each required check's `passed`,
`failed` or `blocked` status and exit code; the first actionable failure; and exact reviewer-readable
artifact paths verified readable by the assigned reviewer. Keep raw logs, image bytes and full
extraction records on disk. A failure includes its log path; a blocker names the missing prerequisite
or inaccessible artifact. The coordinator retains
the merge and gate decisions and is the only session that stores ranks. Prefer a same-worktree
read-only subagent when an isolated child cannot access the exact revision or reviewer artifacts;
otherwise report the access blocker rather than forwarding unusable paths. Follow §Visual handoff
for reviewer access and coverage.

## Brief template

Inline the complete brief in the kickoff. Aim for ≤30 lines before input payloads. Omit unused
placeholders and sections. Deliver larger inputs as above; never substitute a parent path.

For a rank reviewer use this instead of the producer template, even on the default agent:

```markdown
Review <band, ids, revision>. Read only: <Rubric and Flags excerpts>, <audience and anchors>,
<compact records and exact capture paths>. No shell, file writes, browser or delegation.
Inspect the assigned frames. Return text only: coverage and clean, defects or blocked reasons;
separately return [{id,scores,why,fix}] for judged ids. I will validate and save the scores.
```

```markdown
<Role> for <deck>. Request: <relevant verbatim request>. Own only <paths or fields>.
Base: <branch, SHA>. Reviewed release: <tag>. <child-local install command and version check>
Preload: <only this role's list; producer: remake-card.md alone>.
Inputs: <inline or verified child-local destinations, delivery and return route>.
Producer: <SKILL_DIR, DECK_DIR, SLIDE_ID, STORY_FILE, SLIDES_FILE and JS_FILE with ranges,
CSS anchor, helper names, caption/voice commands and host checks>.
Preview: distinct port per slide. Omit the URL for verify/slide.mjs; otherwise use serve.mjs --port 0
and only its printed URL. Never share ports or stop another worker's server. Close yours on exit.

## Context
Audience: <layout audience summary, familiarity, goal, tone, depth, evidence and assumptions>.
<Repository mode, layout, people, visibility, host rules, phase decisions and frozen slides>.
<Slide: rank row if remaking, band thesis/question, role, incoming/outgoing questions,
same-band neighbours in order: id, heading, Summary, archetype/Visualization>.

Keep the id. Preserve the hero/title slide and every band-title slide. Label visualizations derived from synthetic data `SYNTHETIC`; leave conceptual slides unlabelled.
Before using a suggested point, verify it against the delivered data plan; flag discrepancies.
<Role checks and stop condition. Producer: card checklist plus host checks; save the fresh
reviewer's text score array at SCORES_FILE.>

## Finish
<Commit only owned paths with confirmed identity and required trailer, or no commit for read-only
and shared checkout unless granted the serialized Git writer slot.> Do not push or open a PR.
Reply in ≤10 lines: SHA, files, result, check outcomes with skip reasons, delivered capture paths,
blockers and added helpers. Return any required small inline outputs separately.
```

## Pipeline

```mermaid
flowchart LR
  S[Layout scout] --> L[Coordinator: layout + scaffold --minimal]
  C[Context] --> R[Intent + evidence batches]
  I[Inventory] --> R
  R --> A[Story architect] --> G{Phase 4 gate}
  L --> G
  G --> K[Theme designer] --> Y[Synth designer] --> H[Shell builder] --> P[Slide producers, up to four in parallel]
  P --> M[Serial merges and verification] --> E[Editors per band] --> N[Rank runner] --> Q[Rank reviewers per band] --> N2[Coordinator: store] --> V[Verifier]
  N2 -->|below 80| P
```

The coordinator merges after the theme, synth, shell and each slide producer; runs the Editors, the Rank runner
and the Rank reviewers on the merged branch; sends change requests and sub-80 slides back to new slide-producer children
(`story-rank.md` Remaking the selected slides); then runs the Verifier and prepares the PR itself.
