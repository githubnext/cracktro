---
keywords: coordinator, child sessions, dispatch, Rig, batch planning, finish receipts, compaction, preview ports, model routing, reasoning
---

# Child sessions: coordinator rules and preview ports

Delegate each research, story, production and review task separately. Require role-only preloads
and short replies. Child commits and merges assume isolation; otherwise use the
[shared-checkout fallback](child-sessions-handoff.md#shared-checkout-subagent-fallback).

## Dispatch before reading

- For each phase, inspect only enough to name the next tasks, their dependencies and
  acceptance checks. Dispatch each bounded task before reading its detailed sources,
  slide code, logs or captures. Independent work can run in parallel within the limits
  below. Dependent work still gets a fresh child when its inputs are ready.
- If a task needs several sources, a broad search, or repeated tool output, put that
  investigation in a child first, even if it is read-only or concerns just one slide.
  Inline work is for routing, gates, integration and named, local decisions that need
  no broad reads, production or independent review.
- Give each child only its role preloads and assigned inputs. Ask for the outcome,
  key findings, blockers and artifact paths, plus the commit SHA when applicable.
  Keep raw evidence in artifacts; don't read it in the coordinator or paste it into
  the next kickoff. Use a fresh child when the role or evidence scope changes.
- If the coordinator starts accumulating detailed evidence, stop reading and move
  the remaining investigation into a child. Save decisions and next actions using
  the [restart checkpoint](child-sessions-restart.md#checkpoint-and-restart).

## Rig batch planning

For creation, remakes and multi-slide updates, [load Rig on demand](setup-install.md#rig-for-child-sessions)
before research or pitches. At each phase, use a Rig `workflow` for repeated typed
tasks and dependency checks. Don't spend a model call sorting IDs or checking limits. The coordinator
owns `create_session`, worktrees, operator gates and Git. Without Rig, apply these steps
directly; missing Rig alone is not a reason to give up isolation.

1. Pass the current phase, full base SHA and ordered tasks as typed `input` (`s.object`,
   `s.array`). Each task has a stable ID, role, dependencies, owned slide IDs and paths,
   required inputs, acceptance checks and state (`pending`, `running`, `blocked`, `accepted`).
   Use journal summaries, never raw evidence. Reject unknown dependencies and cycles.
2. In the workflow body, select pending tasks in plan order whose gates are open,
   inputs available and dependencies accepted. Reserve ownership against running and
   already selected tasks. Respect the [concurrency limits](#coordinator-rules).
   Return ready IDs and reasons for held tasks. For example, if C needs A's merged
   slide and B is independent, dispatch A and B together, not C.
3. Launch each ready ID once with its [role brief](child-sessions-roles.md#brief-template).
   Record the session ID and base SHA in the journal. Rig `call` is not an isolated
   worktree. Use `parallel` only for independent, authorized read-only Rig calls;
   `pipeline` streams items and cannot enforce a whole-batch review gate.
4. Match replies to assignment and revision. A null result, missing artifact, failed
   check or stale base blocks that task, not unrelated work. Preserve successful
   siblings. Accept production only after ordered integration and required verification.
   Refresh the SHA, ranges and briefs before selecting the next wave. On restart,
   [reconcile](child-sessions-restart.md#checkpoint-and-restart) before redispatch.

### Rig production handoff

Keep `RIG_WORK` and the same guarded launch settings through final handoff.
The [system prompt router](rig/README.md#guide-router) supplies stage-specific
craft guidance. Allow only its guide reader and keyword index, never general filesystem tools.
Use the [Rig programs](rig/README.md#production-and-review) when preflight passed,
including for short talks and shared checkouts. Record each stage's input revision,
IDs, outcome or specific fallback in the journal. Never send private scratch paths
to producers.

1. **Before dispatch:** after approval and shell integration, check [metadata
   hooks](setup-build.md#required-metadata-hooks) against the configured page
   URL before building. Don't invent a public URL for a local preview.
   Have the shell verifier check mobile landscape fit with `verify/ci.mjs --serve`
   before fan-out. Save the scoped
   evidence and slide assignments in `plan.json`. Use `packets.mjs` to prepare
   `draft.ts` for each ready batch needing new copy. Check each `reply.copy`
   against its assigned observations and proposals, including units, direction
   and causal claims. Exclude frozen, accepted and in-flight work.
   Draft retries once on a distinct discovered model if available. Use host
   drafting only for still-blocked IDs. Never relax explicit model pins.
2. **Assign one producer per slide.** Before dispatch, [challenge unsettled
   concepts](rig/README.md#challenge-the-concept-before-dispatch) with `design.ts`,
   especially the finale. Check `reviewGeometryWith` for repeated reveals
   even when names differ. Check the joined picks for repeated worlds,
   single-screen controls and matching comparison denominators. Resolve
   conflicts with existing alternatives first; adapt beats to the approved
   mechanism before filling missing dossier fields.
   Run [`packets.mjs contract`](rig/README.md#challenge-the-concept-before-dispatch)
   first; repair only its `edits` and return `design`/`plan` defects to their owners.
   Run `challenge.ts` on resolved picks; adjudicate premature reveals, scale
   errors and generic finales. `blocked: true` → keep valid issues and resolve
   invalid references before dispatch. Inline only that slide's approved draft,
   design, band ID and role, visible credits and expected chart count in its brief.
   For predictions include `copy.revealHeadline` when supplied: keep the initial
   heading in Markdown, and show the answer only after the audience guesses.
   Check opening, reset and settled frames, including whether step descriptions
   stay true for every reachable outcome. Keep URLs out of Summary.
   Before dispatch, check [deck liveness](story-rank.md#deck-liveness) by band:
   run [`card/handoff.mjs plan`](rig/README.md#producer-receipts-and-integration)
   against the seeded shell and private metaphor pass.
   For each band with at least three non-frozen content slides, name a simulation
   owner and specify the input and observable outcome unless the band has a
   validated `still` exemption. Animated charts alone don't meet this requirement.
   For each expected chart, explicitly assign a `data-cr-chart` container and
   a visible `data-cr-chart-mark` descendant with a finite animation of at
   least 200 ms that explains the data. Graph updates alone don't count.
   Give tick labels real layout width and reset transitions under
   `.still`. For non-chart mechanisms, CSS transitions can move a step without
   counting toward deck liveness. Use meaningful finite keyframes when the
   mechanism needs to count; a zero-chart receipt does not establish liveness.
   Use [starter seeding and finish receipts](rig/README.md#producer-receipts-and-integration).
   Require receipts before merging isolated work. Shared checkout: private
   fragments first, then finish on stable files, never during sibling edits.
   Run `card/handoff.mjs integrate` before independent review.
   Keep shell, theme and slide ownership separate. `--minimal` leaves the
   soundtrack and action sounds unchanged; skip synth work. For optional custom
   audio outside minimal mode, verify the shared shell before producer checks.
   Once the first skin and public copy are approved, route unsettled
   [branding](rig/README.md#branding-after-theme-approval) to the theme owner
   (`branding.ts` even with thumbnails off). Serialize application with shell edits.
   No whole-deck producer. Shared checkout → serialize conflicting writes,
   not the assignments. Rig suggests copy; the producer implements and verifies it.
3. **After integration:** use `packets.mjs review` with the plan and fresh Rank
   records. Run `review.ts` on the joined, ordered transcript from the verified
   revision. Check `blocked` even on exit zero. Keep valid findings and have
   the host cover `blockedIds` before reusing the transcript. Give the
   evidence-linked findings to the Editor for the all-step
   review. [Record decisions](rig/README.md#review-and-adjudicate) for subsequent
   revisions. Keep visual review, Rank and independent verification separate.
4. **Only on rejection:** use `packets.mjs repair` and `repair.ts` for flagged
   fields with numeric limits. Set `questionOnly: true` for a standalone
   prediction or decision question. It retries once without widening limits.
   For approved wording set `exactReplacement` to validate without inference.
   Verify each number **and its denominator** against the source after edits. Send each
   accepted change to its slide owner; visual or interaction defects go straight
   to that owner. Recheck the changed revision, not the original draft.

If scratch is lost, restore it once with `rig/setup.mjs` from the existing
installation. Restore routing and tool restrictions before inference. Resume
the pending stage from saved inputs; never repeat accepted pitches or drafts.

### Route once, reuse accepted work

- Before fan-out, reuse [Rig's discovered models](rig/README.md#model-discovery)
  in `RIG_WORK/env.sh` for Rig calls. SDK availability does not establish host
  child availability. For host tasks, read `roles` and `levels` from `story/model-routing.mjs`.
  For each named role, `roles[role][0]` selects the level; use its `models` and
  [substitution rules](#model-and-reasoning). Set `model` per agent or call, not
  once for the workflow. Apply effort through a supported engine or host option,
  not an invented `agent` field. Log task ID, role, requested route, observed
  model/effort (unknown if unreported), substitution and outcome outside blind inputs.
- For read-only subtasks use **one** execution path, Rig or host, not both.
  Example: three independent pitches in `parallel`, each with its own model
  choice and lens. Check diversity before dispatch. Require three valid results
  before one architect synthesizes them. Pass only the agreed direction and
  assigned evidence to each producer after approval. Never replace isolated edits,
  browser checks or independent reviewers with a text-only call.
- Save validated outputs by task, input revision and route. For a caption repair,
  filter by failing ID **before** fan-out. Send only that caption, defect,
  constraints and assigned evidence, then validate the joined result.
  Don't rerun pitches or unaffected drafts.
  Changed evidence or routing requirements invalidate affected outputs; integrated
  verification and fresh review still apply to every new revision.

## Coordinator rules

- **Target check** before dispatch: `gh repo view "$REPO" --json isArchived,pushedAt`.
  Archived/inactive → disclose; add retrospective window (`default-deck-context.md` §Window)
  to every research brief.
- **Ownership**: manage user conversation, layout, phase 4 gate, `stories/deck.json`, merge order and
  final report. Read only `.cracktro-work/` briefs and summaries (`inventory.json`, `clusters.json`,
  `stories/deck.json`), short replies, check summaries and capture paths (`coordinator-card.md`).
  No images, child transcripts or raw API output; slide code only for merge conflicts.
  Never run `story/check.mjs`, `verify/*`, rank extraction or captures yourself. Send evidence gaps
  to the child or an Integrated verifier.
- **Setup**: write `.github/cracktro.md` from Layout scout proposal. Run
  `node <skill-dir>/scaffold.mjs --minimal` (default `deck/<id>.js`); commit both on deck branch.
  Shell builder replaces stubs and runs `node <skill-dir>/scaffold.mjs --sync-scripts`.
  Never scaffold tutorial for default decks.
- **Creating children**: `create_session`, one task each, coordinated with the creator.
  - Resolve [model and reasoning](#model-and-reasoning) from the assigned role before each kickoff.
  - Set `base_branch` to the deck branch; merge prerequisites before launching committing children.
  - Every isolated kickoff: full expected integrated deck SHA. Prefer exact-base launch.
    Coordinator alone may authorize `--fast-forward` for fresh isolated children;
    no shared checkout may be updated.
  - Missing inputs, install access or `create_session`: use the shared-checkout fallback.
    Prefer resumable owners for production and review. If a synchronous task
    cannot resume, pass only its rejected fields and current files to a new owner.
    No subagents: run all roles and checks sequentially and disclose at handoff.
- **Waiting for children only**: end turn; host wakes on idle. No `sleep` polling or `read_agent`
  for child sessions. Never wait this way for [operator feedback](creative-direction.md#decide-how-to-collaborate).
- **Concurrency**: run up to four independent slide producers in parallel, including their browser checks, for new
  slides, updates and remakes; one isolated worktree per slide. Memory/port pressure → keep
  four producers drafting and queue only their `verify/slide.mjs` runs; never fall back
  to one producer at a time. Other limits: four browserless research/story children;
  two browser/voice/deck-loading children. Shared `.git` → initialize branches serially.
  Missing audience → record scout profile before dependent work.
- **Batches**: start each batch from the same committed deck SHA after the shell and prerequisites land.
  Assign distinct slide IDs, source ranges, scratch directories and visual concepts; defer slides that need
  another producer's result. Put the [preview rule](#preview-ports) in **every kickoff**; producers do not
  preload this guide.
- **Commit identity**: before first commit check name/email (`SKILL.md`). Missing either →
  follow `SKILL.md`'s identity policy. With confirmed values, include
  `git -c user.name=<name> -c user.email=<email> commit` in every committing brief.
  Otherwise report the SHA gate blocked before production. A shared preview
  and fresh local scores cannot substitute for integrated revision verification.
- **Self-contained kickoffs**: inline full brief. Optional `.cracktro-work/kickoffs/<role>-<id>.md`
  for coordinator only. Deliver per
  [Isolated child handoff](child-sessions-handoff.md#isolated-child-handoff).
- **Generated files**: coordinator owns tracked captions (`captions.js`, legacy `reading.js`) and
  `#### Rank`. Children commit slide code, canonical `slides.md` fields and voice clips. Preview
  regeneration OK; never stage captions or run `rank.mjs store`. Each merge → regenerate once
  (`node <skill-dir>/scaffold.mjs --reading` or host build), require exit 0, commit with merge.
- **Merging**: Merge finished producers **one at a time** in planned order, not completion order.
  - For split decks, resolve link order in the index and use `story/merge-slides.mjs --fragment`
    only on conflicting `slides/<id>.md` files. Validate the assembled deck before committing.
  - Monolithic `slides.md` conflict/divergence (Rank `store` vs caption edits) →
    `story/merge-slides.mjs` (`story-rank-remake.md` §Parallel sessions). Preserve untouched ranks
    and sections; take child edits without stale ranks. Both changed same slide → stop; never pick sides.
  - Generated captions conflict: take either side and regenerate; never hand-merge generated files.
  - Monolithic `deck.js`: preserve each assigned block.
  - Voice index conflict: start from the coordinator's index, rebuild the child's entries from merged
    captions (`voice.md`) and check sync.
  - Store ranks only after every child that touched a ranked slide has merged and its slides were
    re-extracted and judged.
- **Closing**: after integration and follow-ups, archive (`archive_session` or equivalent) before
  reusing a slot. Never archive unmerged commits, open PRs or running work.
- **Replies**: check the stop condition (output file exists, check exit 0, commit SHA), update the plan and
  move on. Follow up only on a concrete defect; after two round-trips fix it in a new child.

### Model and reasoning

Apply [role hints](child-sessions-roles.md#roles-and-preloads) to children, replacements and
shared-checkout subagents. User choices, host policy and experiment pins override.

| Model / effort | When | Example host model IDs |
|---|---|---|
| large/high | Plan or choose the story: thesis, arc, band order, transitions and payoff | `claude-opus-5.5` or `gpt-6.3-astra` |
| small/high | Research, design, implement or judge an assigned slice | `claude-haiku-5.5` or `gpt-6-luna`; `claude-sonnet-5.5` or `gpt-6.2-sol` if needed |
| small/low | Follow a fixed checklist, scout paths, extract or capture | `claude-haiku-5.5` or `gpt-6-luna` |

Keep the assigned effort and size the response to the model's output limit, not its input
context. Split large assignments at slide or evidence boundaries before
escalating. Require coverage by ID and retry only missing or invalid items.

- `create_session`: set `kickoff.model` to available ID, `kickoff.reasoning_effort` to `high`
  or `low`. Keep context tier. `task`: override `model` and `reasoning_effort` only if permitted.
  Unavailable → comparable supported model with required tools/image access. Omit unsupported
  options. Blind briefs: no routing metadata.
- Three independent Story pitchers: both planning examples plus Neon (host-advertised ID only).
  Missing pick → distinct planning model if possible. Log substitutions/diversity loss for phase 4.
- Band arc → Story architect; builds/migrations/remakes → Slide producer; scoring → Rank reviewer.
  Other → cheapest capable model; raise effort before size. Arc changes → planner.

### Preview ports

- Bind **distinct port** per slide across workers, coordinator and verifiers.
- `verify/slide.mjs`: omit URL for auto-closed loopback port `0`.
- For a separate preview: `node "$SKILL_DIR/serve.mjs" --port 0` in the worker's checkout (`--room-port 0`
  with `--room`). Never probe-then-release a port, use default 4329, or derive ports from slot numbers.
- Keep handle and exact printed URL (port and deck path) slide-local. Use only that URL.
- `EADDRINUSE` → retry port `0`, read new URL. Never attach to or stop existing listener.
  Fixed host port → serialize check.
- Stop only your own servers, on success, failure or cancellation.
