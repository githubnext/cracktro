---
keywords: creative direction, pre-production, operator interview, autopilot, storyboard, style frames, color script, band map, Cracktro-ness, decision provenance
---

# Direct the talk before building slides

The coordinator owns the conversation and the creative contract in the host's
**`.github/cracktro.md`**. In a [workspace](workspaces.md), use the selected
member's `Cracktro.md` or legacy layout throughout instead. Keep its storyboard
local and verify the workspace pin; never copy the release into the member.
Interactive and autopilot runs do the same work;
only the source of decisions changes. Use the [layout template](setup-layout.md#5-write-githubcracktromd)
and existing roles, not a second plan or a new runtime setting.
[Worked runs](creative-examples.md) show the handoff.

## Decide how to collaborate

Check the request, host mode and actual reply capabilities before any invitation.
Having a chat window or question tool does **not** mean someone is present.

| Situation | Coordinator action |
|---|---|
| Explicit autopilot, unattended job or no reply channel | Skip prompts and waits. Infer from the request, existing contract, event, research and constraints. Use the same independent story and visual reviews to choose autonomously. |
| Interactive with a host-enforced timeout and automatic resume | Offer one consequential choice, recommendation, reason and fallback. Announce a short deadline (e.g. 60 seconds); wait at most once for that choice. |
| Only blocking questions, or no reliable resume | Never invoke an unbounded prompt or end the turn for input. If possible post the proposal as a progress update; keep working and use the default unless feedback arrives. |
| Declined to decide, delegated, timed out or unanswered | Apply the best supported choice now. Don't retry or queue approvals. After silence continue on autopilot until the operator returns. |

Accept approval, correction, rejection, an alternative, delegation of one choice
or a switch to autopilot at any time. A rejected option stays out. Preserve
explicit choices; **silence is not confirmation**. Apply returning feedback at
the next relevant checkpoint, update the contract and rebrief only affected
work. Never infer permission to spend, transmit, publish or use restricted
material. Omit the restricted action, record the limitation and continue safely.

Research: [contract before query](adx/query-intent.md#first-read).
[Material ambiguity](adx/intent-validation.md#resolve-material-ambiguity):
interactive → clarify; autopilot → qualify or withhold.

## Research, then interview

1. **Find the surprise.** Before asking creative questions, use the
   [source scan](story-pitches.md) (repository phases 1–3) or
   [paper synthesis](paper/SKILL.md#2-synthesize). Start from the mined audience.
   Trace a mechanism, cite a discovery and its limits, find a misconception,
   rival explanation, teachable prediction and possible metaphor. Separate
   evidence from hypotheses. Don't send a questionnaire. Run this interview
   once, not again when a phase guide links back here.
2. **Test the brief.** Propose what these readers already know, vocabulary and
   depth (first intuition through PhD detail), what they should learn, feel,
   remember or do, and one way to observe transfer. Resolve the highest-impact
   unknown first. In interactive mode, invite correction. Example:
   "The same samples fit two speeds. I'd open with a
   wrong-way wheel and derive the ambiguity live. Does this signal-processing
   audience need the derivation, or should we spend that time on the instrument?"
3. **Reveal choices progressively.** Use replies to narrow the next proposal.
   Check event identity, duration, formality, brand, access, room, device and
   participation constraints only where they change the result. Don't ask
   what the brief or sources settle. Correct the audience summary and `## Audience`
   together. If prerequisites change, revisit dependent research and assessment.

## Map the whole adventure

Run the existing independent pitches and architect synthesis (papers: story
competition and judge instead). Give all candidates the same corrected brief.
Compare evidence, audience fit, surprise, feasibility and payoff. In interactive
mode offer the recommended opener and finale beside a credible alternative,
with the tradeoff. Invite a change to the premise or band order before drawing.
Keep rejected pitches in the [generation report](story-rank-procedure.md#generation-report).

Before assigning slides, walk the entire [adventure](adventure.md) aloud:
hook → central question → discoveries and reversals → climax → final image
and transferable takeaway. Trace what the audience knows and feels at each
turn. Check prerequisites, evidence, time, callbacks and unanswered questions;
repair gaps before visual development.

Derive bands from changes in the question, not a generic agenda. Respect
required repository structure only for that route. For each `bands[].arc` in
`stories/deck.json`, summarize in the layout: purpose in the argument, learning
objective, entry → discovery → exit into the next band, metaphor/technique,
energy and audience action. For hundreds of slides nest acts → band journeys →
scenes in the outline; keep existing flat band IDs and order in the dossier.
Test how each exit earns the next entrance. Make each band an adventure;
a quiet definition or held result can be exactly right.

## Preview and refine

Keep **audience**, **story**, **skin**, **energy** and **Cracktro-ness** independent.
A rigorous scientific talk can be spectacular. Compare a precise editorial
treatment with a more immersive alternative on the *same* difficult beat.
If drawing could explain the change, [explore sketch thumbnails](sketch-storytelling.md#thumbnail-exploration)
before polishing a style frame. Carry the winning sequence into the strip,
not necessarily the rough finish. Use the same comparison on autopilot.

- **Skin:** use [selection rules](theme-skins.md#choosing-a-skin). Ask the Theme
  designer for a preview only, not a theme commit. In the existing private
  `.cracktro-work/theme.md` mood board collect cleared references, palette,
  typography, material, illustration style, layout rules and recurring shapes.
  Draw style frames for a signature scene and a dense mock slide at audience
  size. Use [art direction](art-direction.md)
  to protect the evidence and reserve live copy. Compare 2D with 3D, voxels,
  procedural worlds or hybrids only where [depth helps](cracktro3d-storytelling.md#spatial-check).
- **Energy:** draw a color script across bands. Vary hue, pace, tension, visual
  density, motion, sound, spatial immersion and interaction load without changing
  the skin or semantic encodings. Plan rests. Coordinate reveals and holds on
  one [animation graph](animation-graph.md) per slide;
  [ambient motion](ambient.md) is scenery, never evidence or liveness.
- **Cracktro-ness:** choose how far a presenter-led explanation becomes a live
  demo, playable adventure or demoscene performance. Name who acts and why.
  Storyboard [metaphors](metaphors.md) as prediction → intervention → observable
  consequence, with a reset and equivalent keyboard, silent, reduced-motion
  and Reading path. Never paint a simulation result as if computed.

**Storyboard.** Have the designer assemble a numbered illustrated strip, like a
comic. Keep one subject, camera logic and motif across panels. Caption each
with band/beat, framing and focus, change, audience action, energy and cut to
the next. Show the opener, major crossings, simulation or other interaction,
climax and finale. Small talk: combine the mood board, mock and color script
in one annotated strip, review once. A 200-slide talk might need only 12–20
panels at story turns, not 200 thumbnails.

Use [image preflight](image-generation.md#preflight) for previews too:
`imageGeneration` governs, **not** `thumbnailGeneration`. Off or opted out →
no tool discovery, generation or AI edits. Where authorized, available and
suited to realistic shots, generate consistent plates within the agreed budget.
Keep comic linework, diagrams and labels native. Enforce [corporate safety and rights](content-rules.md#image-safety),
[attribution and disclosure](image-assets.md) and [independent quality review](image-quality.md).
Without permission, tools or usable results, draw SVG sketches, use approved
Cracktro primitives or write a panel-by-panel text board. Don't wait for images.
References are not evidence or ship-ready assets.

**Review before spending on production.** Have a fresh Editor compare the
strips for clarity at a glance, truth, continuity, accessibility, pacing and
cost. In interactive mode share permitted previews by handle, recommend a
treatment and invite revisions; coordinator receives text and paths only.
Revise weak panels and their transitions within budget. In autopilot perform the same comparison,
select and record why. Don't require sign-off.

## Hand off to production

**Fill the [layout template](setup-layout.md#5-write-githubcracktromd) in place**
in `.github/cracktro.md`, even for a tiny talk or an existing layout. Insert
`## Creative direction` if missing. Keep each of these nine `- Label:` bullets
exactly once, in order: `Brief`, `Story`, `Skin`, `Cracktro-ness`, `References`,
`Confirmed`, `Inferred`, `Acceptance`, `Production`. Use one concise line each,
not a transcript. Between `Cracktro-ness` and `References`, keep `Bands / storyboard:`
with one row per band: `- band-id: P1 entry → P2 discovery → exit; objective, action, energy`.
Number panels across the talk. Cite their range (e.g. `P1–P5`) and visual cues in `References`;
make the board recoverable without private files. Never commit or serve private art.

**Separate who decided from what was chosen.** `Confirmed` contains only explicit
operator choices, vetoes and the scope they delegated, or `none`. Put the
agent's solution, rationale and defaults for unknowns under `Inferred`, never
under `Confirmed`. For example:

- Confirmed: twelve-minute workshop, no photos; opener delegated.
- Inferred: open with a cutaway to expose the mechanism; use large labels because room size is unknown.

**Read back before announcing production.** Check the saved section against
the template and the operator's actual replies. Repair missing or duplicate
labels, misplaced assumptions and unresolved creative choices yourself; never
ask for sign-off. Verify the [layout and release](setup-layout.md#5-write-githubcracktromd)
without guessing metadata. If the release cannot be verified, retain the draft
and report the setup blocker, not a production start. Match every band and
panel to the dossier and theme brief; expand the route into ordered slide IDs
in `stories/deck.json`, not one slide per panel. The layout governs intent,
never overrides facts or safety.

Once ready, summarize the vision, delegated and open choices, defaults and work order.
Announce the handoff once (status or report if unattended), then **start
autonomous production immediately**. Example: "We're keeping the rigorous
wheel mystery, quiet proof and live speed test. You've delegated staging;
room audio is unknown, so the reveal works muted. The plan is set. I'm
starting extended autonomous production now: theme, sound, shell, bands,
then integrated review." No acknowledgement needed.

Pass the current contract excerpt, panel cues, constraints and acceptance
test through [role briefs](child-sessions-roles.md#brief-template). Keep blind
roles blind. No routine approval stops. Reopen consultation only if a material
discovery invalidates the direction and the operator is available; otherwise
correct the plan autonomously. On refresh inherit the contract, revise affected
decisions only; don't restart pre-production for a local edit.

## Review the complete experience

After verification use [blind playtesting](playtest/SKILL.md) and the
[whole-deck route](adventure.md#review-the-route-not-a-highlight-reel).
Editors compare the rendered journey and observations with the contract and
board, not pixel similarity. Did the opener pose the intended problem? Could
these readers follow the vocabulary, reasoning and every band transition?
Did each metaphor or simulation teach its objective? Check skin and motif
continuity, energy peaks and rests, agency versus promised Cracktro-ness,
access and confirmed preferences. Does the finale resolve the opening and
support transfer without prompting?

Record criterion → panel/band and slide IDs → observation or unknown → targeted
fix in the private generation report. Retest affected transitions and the whole
route after edits, within [refinement limits](story-rank-procedure.md#bounded-refinement).
Keep evidence, accessibility, Story Rank, finale and [liveness](story-rank.md#deck-liveness)
gates separate. Missing observations are not a pass.
