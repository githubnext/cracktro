# Child sessions: checkpoint and restart

## Checkpoint and restart

At a requested checkpoint, record a portable handoff in an authorized draft update or in user-visible
output the user can preserve, never only in the transcript, ignored `.cracktro-work/` files or the branch
name. Do not push automatically.

- Record `lastIntegratedRevision` only after the coordinator integrated the completed ownership set, and
  `lastPushedRevision` only after confirming that exact commit was pushed. Keep uncommitted work separate
  from both.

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

- `plannedSlides` comes from the explicit plan, not the slides currently loaded.
- Parallel work: `activeSlide` is the next ID to integrate; list every in-flight ID and its work in
  `unfinished`.
- Record per-slide checks with their exact commit SHA; a pass from another revision is not current.
- `partialSave` describes whether the checkpoint record itself is incomplete; an explicit partial save
  cannot claim any slide verified.
- Scratch and raw evidence stay out of Git.

On restart, reconcile the handoff against the checkout first; never infer recovery from the draft branch or an
earlier check. Save the JSON locally and run:

```bash
node <skill-dir>/story/handoff.mjs --handoff <handoff.json>
```

It is read-only and repeatable (never appends registrations or Reading sections). It compares planned IDs with
canonical `slides.md`, per-slide source files, `index.html` registrations and required Reading equivalents, and
reports whether the checkout matches the integrated revision, whether that revision is confirmed pushed, and
whether uncommitted changes are invisible to a fresh checkout. A single-file deck needs manual inspection for
per-slide status.

Route by status:

| Status | Meaning | Action |
|---|---|---|
| `planned-only` | not in the canonical list, no slide-module artifacts | do not call it recovered |
| `partially-integrated` | some section, code, registration or Reading exists; report lists missing pieces | send only the missing pieces to its one producer |
| `integrated-but-unverified` | section, implementation, registration and Reading present; no current pass | re-run the owed checks |
| `integrated-and-verified` | all present, handoff not partial, checkout clean at the integrated SHA, captions current, pass recorded for that SHA | proceed |

Example: A verified, B registered with code but missing Reading, C planned only → keep A, send B's Reading
work to one producer, integrate, re-run reconciliation and checks, then start C. If the draft is older than
the integrated revision, report the mismatch and missing work as-is; never claim local edits were recovered.
Always distinguish local-only changes from what the last confirmed pushed revision exposes.
