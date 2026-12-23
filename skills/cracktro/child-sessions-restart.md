---
keywords: checkpoint, restart, resume, child sessions, recovery
---

# Child sessions: checkpoint and restart

## Checkpoint and restart

Checkpoint requested → portable handoff via authorized draft update or saveable output.
Never transcript, ignored `.cracktro-work/` files or branch name alone. No automatic push.

- Set `lastIntegratedRevision` only after integrating the completed ownership set;
  `lastPushedRevision` only after confirming that exact push. Exclude uncommitted work from both.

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

- `plannedSlides` ← explicit plan, not loaded slides.
- Parallel: `activeSlide` ← next integration ID; `unfinished` ← all in-flight IDs and work.
- Per-slide checks: exact SHA only. Incomplete checkpoint → `partialSave: true`, no verified slides.
- Never commit scratch or raw evidence.

Restart → save JSON locally, reconcile checkout first. Never trust draft branch or earlier checks alone:

```bash
node <skill-dir>/story/handoff.mjs --handoff <handoff.json>
```

Read-only: compare plan to `slides.md`, modules, `index.html` registrations and required Reading.
Check integrated SHA, push status and local edits. Single-file decks → inspect manually per slide.

| Status | Meaning | Action |
|---|---|---|
| `planned-only` | not in the canonical list, no slide-module artifacts | do not call it recovered |
| `partially-integrated` | some section, code, registration or Reading exists; report lists missing pieces | send only the missing pieces to its one producer |
| `integrated-but-unverified` | section, implementation, registration and Reading present; no current pass | re-run the owed checks |
| `integrated-and-verified` | all present, handoff not partial, checkout clean at the integrated SHA, captions current, pass recorded for that SHA | proceed |

After integration rerun reconciliation and checks before new work. Report stale drafts and missing work;
distinguish local-only changes from the last confirmed push. Never claim recovery of local edits.
