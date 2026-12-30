---
keywords: visual review, child sessions, screenshots, integrated verification, revision, Playwright MCP, --browser, workspace member, requiredActivity, simulation checks
---

# Child sessions: visual review and integrated verification

## Visual handoff

Check opt-in citations per relevant step. Research review → [claim and source rubric](bibliography.md#optional-citation-review).
Screenshots and citation counts never prove support.

- Keep screenshots out of coordinator/producer context. Capture to private scratch by revision,
  slide id, step and theme. Reuse only identical revision and render settings.
- For localization context-only review, prior-revision captures may be used only
  when their source revision and composition are recorded and unchanged. Never
  use them as evidence of candidate rendering, fit or browser behavior; recapture
  after the candidate is accepted and promoted to a staged preview.
- Send a deck or band overview first: `verify/shoot.mjs --image-width 640`, optionally
  `--mosaic <file> --mosaic-width 960`. Recapture flagged slides at full resolution.
  Downsampling never replaces full-motion or Rank evidence.
- Send existing reviewer exact readable paths. No directories, inline images or base64.
  Prefer same-worktree `task`; isolated → [verified transfer](child-sessions-handoff.md#isolated-child-handoff),
  never cross-worktree paths.
- Brief: `story-rank.md` §Rubric and §Flags (inline or exact ranges), audience, anchors,
  compact records. No transcripts, methods, source or author reasoning.
- Producer review → batch final themes and flagged steps. Ranking → one reviewer per band,
  never per image. Keep returned agent id per band through confirmation. Send follow-ups by id,
  not display name. Resume unavailable → replace for outstanding cases only.
- Require full motion, not reduced PNGs alone. Separate Editor's all-step review.
- Report inspected ids/steps/themes plus `clean`, `{slide,step,theme,defect,suggestedFix}` entries
  or `blocked` reasons. Rank → separate text JSON array of `{id,scores,why,fix}`.
  Caller checks coverage, saves array, relays relevant defects only. Ambiguous finding →
  producer may inspect one targeted crop.
- "Fresh" means independent of the producer, not new per recheck. Send changed frames or new SHA paths
  to the reviewer id that found the defect. Replace only if resumption fails or for first integrated
  scoring per band (never the producer's reviewer).
- Use integrated scores as Rank for that SHA; never grade the same slides again in a separate pass.
  No image-capable reviewer or missing evidence: report blocked, never guess or skip.
- Profile trials: hold slide/revision/model constant. Compare actual `toolTokenCount`, peak context,
  compactions, total input including reviewers and missed defects. Filters may fail. Report missing
  metrics, never assume savings.

## Integrated revision verification

Before judging or storing scores, dispatch a fresh, read-only Integrated verifier per initial
revision, producer merge or revision-changing fix. Combine Rank runner and Verifier checks as needed.

- **Coordinator supplies**: full commit SHA, changed slide IDs, layout, host preview instructions,
  audience, required host checks and policy decisions. Never rerun checks yourself or reuse stale results.
- **Child**: match `HEAD` before and after. Extract full motion. Capture changes (initially all
  candidates). Run every applicable deterministic check. Prepare compact independent review inputs.
  Private scratch by full SHA/slide/step/theme. No source or Rank edits, commits, merges or gates.
- SHA drift or missing browser/check/artifact access → `blocked`. Never pass partial or stale evidence.

| Pass | Revision and scope | Required work |
|---|---|---|
| Initial rank | `<sha-1>`; all non-frozen rank candidates | Full-motion extract and captures; run the supplied host checks; prepare reviewer inputs for that revision. |
| Integrated remake | `<sha-2>` after the serial producer merge; changed slide IDs | Repeat extraction, captures and applicable checks on `<sha-2>`; prepare a fresh independent review. |
| Fix | `<sha-3>` after a fix changes the revision; affected slide IDs | Repeat on `<sha-3>`. Do not reuse `<sha-2>` captures, check results or reviewer scores; send the new paths to the `<sha-2>` band reviewer id for rescoring. |

**Return** only: full SHA, covered IDs, `passed`/`failed`/`blocked` and exit code per check, blockers,
first actionable failure and log path, and exact artifact paths verified readable by the reviewer
([Visual handoff](#visual-handoff)). Keep logs, images and extracts on disk. Only the coordinator merges,
gates and stores ranks. For inaccessible revisions or artifacts use a same-worktree read-only subagent
or report the missing prerequisite or artifact.

`verify/integrated.mjs` context JSON (checks run shell-free from the selected layout root):

```json
{
  "audience": "The intended audience",
  "previewInstructions": "How the host preview is provided",
  "policyDecisions": ["Applicable decisions"],
  "requiredActivity": { "trace": "animation", "queue": "simulation" },
  "checks": [
    { "name": "consumer-ci", "argv": ["node", "checks/ci.mjs"] }
  ]
}
```

For assigned live beats, copy `requiredActivity` from the brief **before** seeing the render.
Map only the slides doing the work, not every slide in a band. `animation` requires
[Rank motion](story-rank.md#deck-liveness); `simulation` requires a runtime `slide.sims`,
not a moving diagram or a `custom:live-simulation` label. Omit intentional stills.
Unknown or frozen IDs block verification. Each `--ids` run checks covered assignments
in `manifest.activity`; return misses to the producer now, not at full-deck Rank.
Still inspect the mechanism: change one input, watch the consequence, then go Back.
For example, narrowing a search should remove the unmatched path and leave the file
unchanged. A moving highlight alone cannot demonstrate that rule.

Pass `--sha <full-sha> --serve --context <json-file>` plus `--ids <changed-ids>` or
`--all` (initial rank, all non-frozen slides). Keep context outside the worktree.
For a workspace, pass `--root <member-directory>` (for example `--root demos/pi`),
not the gallery root. The verifier assembles a fresh member preview without reusing
cached pages and checks the workspace configuration, member inputs and shared files
against the same revision. Verification blocks `starter: tutorial` members because
preview generates fresh slides and deck sources instead of using the checkout.
Keep [metadata sources](deck-files.md) in JSON; the preview generates the browser
scripts. Changes to the metadata serializer invalidate prior captures, as do
changes to `build/index.js` or `starter/` for workspaces.
Resolve check commands relative to that member.
In the GitHub sandbox use `--browser mcp` only. Run attached in the background,
resize a dedicated Playwright MCP tab to 1280×720 and navigate to the printed URL.
Wait for the verifier's exit and check browser errors. Local drivers:
[`playwright`, `playwright-cli`, `chrome`](story-rank-procedure.md#1-extract).
The driver and full Chromium build must match for extensions.
Mutable `--url` previews are blocked. Optional `--metaphors <file>`: validated pass for
approved still-band liveness exemptions. Use only reviewed external engine scripts,
never driver-supplied JavaScript.

Default private bundle (OS temp `cracktro-integrated/<full-sha>`): `manifest.json`,
`extract.json`, `reviewer-input.json` (Rank fingerprints and revision), final frames and logs.
On the first integrated pass, confirm a reviewer can open a full-motion frame and
its matching reviewer input. Browser launch alone does not test this handoff.
If the default destination is unavailable, use `--out` with a **new** directory
under an approved writable private parent outside the worktree. Never reuse a
failed bundle or relax permissions. If no such destination is available, report
`blocked` with the first error. A partial pass never substitutes for `--all`.
Use fresh private capture directories per attempt. Nonzero exit blocks or fails verification.
Reject dirty or unrevisioned inputs (including ignored assets), changed or mismatched HEAD,
reduced motion, missing browser/checks, incomplete extracts, [heading mismatches](slides.md),
indeterminate frames or unreadable captures.

Extend passing bundles with `--extend --all --out <bundle-directory>` only with identical
revision, layout, context, metaphor pass, preview/render settings, browser build, verifier-source
fingerprint and checks. Reuse only digest-verified extracts and captures; replace bundle only
on success. Liveness stays `incomplete` until full non-frozen coverage. Verification neither
scores nor replaces independent review.
