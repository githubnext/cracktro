# Child sessions: visual review and integrated verification

## Visual handoff

Check opt-in citation markers at each relevant step. For a separate research
review, use the [claim and source rubric](bibliography.md#optional-citation-review);
never infer support from screenshots or count citations as evidence.

- Keep screenshots out of coordinator and producer context. The capturing role writes them to private
  scratch grouped by revision, slide id, step and theme; reuse captures only for the same revision and
  rendering settings.
- For a token-efficient overview, use `verify/shoot.mjs --image-width 640` with or without
  `--mosaic <file> --mosaic-width 960`. These options downsample after the normal render; give the
  reviewer one whole-deck or per-band overview first, then recapture flagged slides at full resolution
  for detailed judgments. Reduced screenshots do not replace full-motion or Rank evidence.
- Give the **existing** reviewer exact readable paths, never a directory to explore, inline images or base64.
  Prefer a same-worktree `task` reviewer; isolated sessions use the
  [verified transfer](child-sessions-handoff.md#isolated-child-handoff), never another worktree's path.
- Brief the reviewer with `story-rank.md` §Rubric and §Flags (inline or exact ranges), audience, anchors and
  compact judging records. No transcript, methods, source or prior author reasoning.
- Batch final themes and flagged steps together for producer review; one reviewer per band for ranking,
  never per image. Keep the returned agent id per band until confirmation finishes and send follow-up
  paths to that id, not its display name. If the host cannot resume reviewers, give only the outstanding
  cases to a replacement.
- Include full-motion evidence; reduced-motion PNGs alone cannot establish animation quality. Keep the
  Editor's all-step review separate.
- Report inspected ids, steps and themes with `clean`, `{slide,step,theme,defect,suggestedFix}` entries or
  `blocked` with reasons. For ranking return a separate JSON array of `{id,scores,why,fix}` as text. The
  caller checks coverage, saves the array and sends only relevant defects to the producer, who may inspect
  one targeted crop only for an ambiguous finding.
- **Reuse reviewers for rechecks.** "Fresh" means independent of the producer, not new per recheck. Send a
  recheck of the same slide (changed frames, or the new SHA's paths after a fix) to the reviewer id that
  found the defect; a new reviewer reloads the whole rubric. Start a new one only for a band's first
  integrated scoring (it must not be the producer's reviewer) or when the host cannot resume reviewers.
- A fresh reviewer per band independently scores the merged slides; those scores are the Rank scores for
  that SHA, so never grade the same slides again in a separate pass. No image-capable reviewer
  or missing required evidence: report blocked, never guess, skip review or silently pass it.
- Profile trials: compare the same slide, revision and model; check actual `toolTokenCount` (not tool count),
  peak context, compactions, total input including reviewers, and missed defects. Hosts may ignore filters.
  Report unavailable metrics rather than claiming savings.

## Integrated revision verification

After the initial ranking revision, every producer merge and every later fix that changes the integrated
deck, dispatch a fresh, read-only Integrated verifier child before judging or storing scores for that
revision. It may combine the Rank runner's browser work with the applicable Verifier checks.

- **Coordinator supplies**: full commit SHA, changed slide IDs, layout and host preview instructions,
  audience, required host checks and relevant policy decisions. It neither repeats this work nor assumes
  checks from another revision still apply.
- **Child**: confirms `HEAD` matches the SHA before and after; extracts with full motion; captures the
  changed slides (all rank candidates on the initial pass); runs every supplied applicable deterministic
  check; prepares compact inputs for a fresh independent reviewer. Outputs stay in private scratch grouped
  by full SHA, slide ID, step and theme. No source or Rank changes, commits, merges or gate decisions.
- SHA changes mid-run, or required browser, check or artifact access is missing: return `blocked`; never
  present partial or stale evidence as a pass.

| Pass | Revision and scope | Required work |
|---|---|---|
| Initial rank | `<sha-1>`; all non-frozen rank candidates | Full-motion extract and captures; run the supplied host checks; prepare reviewer inputs for that revision. |
| Integrated remake | `<sha-2>` after the serial producer merge; changed slide IDs | Repeat extraction, captures and applicable checks on `<sha-2>`; prepare a fresh independent review. |
| Fix | `<sha-3>` after a fix changes the revision; affected slide IDs | Repeat on `<sha-3>`. Do not reuse `<sha-2>` captures, check results or reviewer scores; send the new paths to the `<sha-2>` band reviewer id for rescoring. |

**Return** only: full SHA; slide IDs covered; each required check's `passed`, `failed` or `blocked` status and
exit code; the first actionable failure (with its log path); exact artifact paths verified readable by the
assigned reviewer. A blocker names the missing prerequisite or inaccessible artifact. Raw logs, images and
full extraction records stay on disk. The coordinator keeps merge and gate decisions and alone stores ranks.
If an isolated child cannot reach the exact revision or reviewer artifacts, prefer a same-worktree read-only
subagent; otherwise report the access blocker rather than forwarding unusable paths. Reviewer access and
coverage follow [Visual handoff](#visual-handoff).

Use `verify/integrated.mjs` to produce the revision-bound evidence bundle. Its
context JSON contains the audience, host preview instructions, policy decisions,
and required deterministic checks as argument arrays; checks run from the
repository root without a shell:

```json
{
  "audience": "The intended audience",
  "previewInstructions": "How the host preview is provided",
  "policyDecisions": ["Applicable decisions"],
  "checks": [
    { "name": "consumer-ci", "argv": ["node", "checks/ci.mjs"] }
  ]
}
```

Run it with `--sha <full-sha>`, either `--ids <changed-ids>` or `--all`,
`--serve`, and `--context <json-file>`. Existing `--url` previews are blocked:
the runner cannot prove that a mutable URL serves the requested revision, so
use `--serve` to bind browser evidence to this checkout. Optionally pass
`--metaphors <file>` with a validated metaphor pass to apply approved still-band
exemptions to liveness. `--all` selects every non-frozen slide for the initial
rank pass. The default private bundle is under the OS temporary directory at
`cracktro-integrated/<full-sha>`; keep the context JSON outside the worktree so
the clean-input guard can pass.
The verifier loads the reviewed extractor and runner as external engine-owned
scripts; it does not execute JavaScript supplied through the browser driver.
It contains `manifest.json`, `extract.json`, `reviewer-input.json`, final-frame
captures and check/run logs. Each reviewer-input record carries its current Rank
fingerprint and the audited revision so independent scores can retain their
evidence binding. A nonzero exit means blocked or failed evidence.
Dirty inputs, a mismatched or changed HEAD, reduced motion, missing browser or
checks, incomplete extracts, indeterminate frames, and inaccessible captures
never pass.
Every discovered render input must also exist in the requested Git revision;
ignored or otherwise unrevisioned deck assets block verification. Extension
reuse requires the installed verifier-source fingerprint to match, and each
capture attempt writes to a fresh private directory so stale poller output
cannot satisfy a later attempt.

To extend a passing bundle for the all-deck review, rerun with the same
revision, layout, context, preview mode and rendering settings, add
`--extend --all --out <bundle-directory>`, and provide the same context and
metaphor-pass inputs. Already-covered slides are reused only after their extract
and captures pass content-digest checks; settings, browser-build,
installed verifier-source or check changes reject extension. New extension
output is staged and only replaces the existing bundle on success. The manifest
marks partial liveness as `incomplete`
and gates its pass/fail result on full non-frozen slide coverage. The tool does
not render scores, perform independent review, change source or make gate
decisions.
