---
keywords: visual review, child sessions, screenshots, integrated verification, revision, consumer-ci, host checks, run.jsonl, reviewBands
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
  `--mosaic <file> --mosaic-width 960`. Built-in Bibliography and Ontology slides
  need no mosaic tiles. For [improvement mosaics](setup-verify.md#required-impacted-slide-mosaic)
  use `--refine` with only this round's repair IDs; skip if none. Recapture flagged slides at full resolution.
  Downsampling never replaces full-motion or Rank evidence.
- Send existing reviewer exact readable paths. No directories, inline images or base64.
  Prefer same-worktree `task`; isolated → [verified transfer](child-sessions-handoff.md#isolated-child-handoff),
  never cross-worktree paths.
- Brief: `story-rank.md` §Rubric and §Flags (inline or exact ranges), audience, anchors,
  compact records. Use [the Rank template](child-sessions-roles.md#brief-template):
  0–3 per criterion, never 0–2. Use exact CLI totals, not rounded reviewer estimates.
  No transcripts, methods, source or author reasoning.
- Producer review → batch final themes and flagged steps. Integrated Rank → at least two independent reviewers per band,
  never per image. Use resumable background reviewers when synchronous handles
  are one-shot. Keep each returned agent id per band through refinement and confirmation. Send follow-ups by id,
  not display name. Resume unavailable → replace for outstanding cases only.
- Require full motion, not reduced PNGs alone. Separate Editor's all-step review.
- Report inspected ids/steps/themes plus `clean`, `{slide,step,theme,defect,suggestedFix}` entries
  or `blocked` reasons. Rank → separate text JSON array of `{id,scores,why,fix}`.
  For integrated review include `revision` from the packet on each row.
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

`artifacts.runLog` points to private `run.jsonl`: one verdict per bundle attempt
with SHA, requested IDs, status and full failures. Failed extensions append only
in their staging copy. Per-check `.log` files retain raw command output.

`verify/integrated.mjs` context JSON (checks run shell-free from repo root):

```json
{
  "audience": "The intended audience",
  "previewInstructions": "How the host preview is provided",
  "policyDecisions": ["Applicable decisions"],
  "checks": ["consumer-ci"]
}
```

`"consumer-ci"` runs the bundled `verify/ci.mjs --serve` without assuming a host spec.
To lint discovered host tests, replace it with an explicit check object using
`"name": "consumer-ci"` and `"argv": ["node", "<skill-dir>/verify/ci.mjs", "--serve", "--tests", "<existing-path>"]`
with real paths. Add required host commands as separate named checks; report missing
required inputs. Check `git status --short` before dispatch. Keep private scratch
outside the checkout or ignored, never hide render inputs.

Pass `--sha <full-sha> --serve --context <json-file>` plus `--ids <changed-ids>` or
`--all` (initial rank, all non-frozen slides). Keep context outside the worktree.
Mutable `--url` previews are blocked. Optional `--metaphors <file>`: validated pass for
approved still-band liveness exemptions. Use only reviewed external engine scripts,
never driver-supplied JavaScript.

Default private bundle (OS temp `cracktro-integrated/<full-sha>`): `manifest.json`,
`extract.json`, `reviewer-input.json` (Rank fingerprints and revision), final frames and logs.
Use fresh private capture directories per attempt. Nonzero exit blocks or fails verification.
Reject dirty or unrevisioned inputs (including ignored assets), changed or mismatched HEAD,
reduced motion, missing browser/checks, incomplete extracts, indeterminate frames or unreadable captures.

Extend passing bundles with `--extend --all --out <bundle-directory>` only with identical
revision, layout, context, metaphor pass, preview/render settings, browser build, verifier-source
fingerprint and checks. Reuse only digest-verified extracts and captures; replace bundle only
on success. Liveness stays `incomplete` until full non-frozen coverage. Verification neither
scores nor replaces independent review.

### One invocation per revision

Run from the consumer root (a lone `.` is optional; never combine it with `--root`).
Omit `--out` for the private default, or set `BUNDLE` to a fresh directory **outside the worktree**
(even ignored directories inside it are rejected). Run once per integrated revision:

```bash
node "$SKILL_DIR/verify/integrated.mjs" --sha "$SHA" --ids "$CHANGED" --serve \
  --context "$CONTEXT" --receipts "$RECEIPTS" --mosaic --summary --out "$BUNDLE"
```

- `--receipts <dir>` requires a current `card/finish.mjs --receipt` file per `--ids` slide
  (`--receipt-ids` with `--all`). Missing, failed or stale receipts fail before checks or capture.
  Keep one receipt directory per run: a passing `finish.mjs` rerun replaces that slide's stale receipt.
- `--mosaic` writes `impacted.png` from this run's final frames, omitting built-in Bibliography
  and Ontology tiles; reference-only changes skip it. Verification still covers those slides.
- Full non-frozen coverage also writes `liveness.json` (`rank.mjs liveness --revision` shape).
- Dispatch one `artifacts.reviewBands` entry per band: send its `path` to that band's
  reviewers, not the combined `reviewer-input.json`. Each packet includes the SHA, audience,
  policy decisions and ordered records with capture paths. `band: null` groups unassigned slides.
- For repeatable choices, check a second option at its original screen coordinates after
  the first selection settles. Report a missed click even if the verdict and Rank are correct.
- `records.json` holds the same records as `rank.mjs signals --fresh`; pass it as `--records`
  to `rank.mjs` and `rig/packets.mjs review` instead of rerunning `signals` or `liveness`.
  Failed checks name their `log` (CI includes smoke and overflow); read it before rerunning a check.
- `--summary` prints `status`, `changedIds`, per-check results, artifact paths, `failures`,
  `deliveryReady: false` and `nextAction`: `needs-review` → `independent-review`,
  `failed` → `targeted-repair`, `blocked` → `resolve-blocker`. `needs-review` is never approval.
  The full manifest stays in the bundle.
