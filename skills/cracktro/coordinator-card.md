---
keywords: coordinator card, text only, delegation, Rig, verification, playtest, final handoff
---

# Coordinator: text only

1. [Install Rig](setup-install.md#rig-for-child-sessions); `rig/setup.mjs --bootstrap --json` once.
   Keep `RIG_WORK` through final handoff.
   `workspaces.md`, layout, audience (`setup.md`), visibility,
   `content-rules.md`, pin, base, Git identity.
   Paper: `paper/SKILL.md`; refresh: `update.md` §§1–8 in order; migrations in children.
   New: [creative direction](creative-direction.md): research → nonblocking interview →
   arc → storyboard review → check nine layout fields + pin → production.
   Non-paper: scan → three independent [pitches](story-pitches.md) → Story architect → slide briefs.
   `default-deck.md`, `addons.md`. Share [journal](story-rank-procedure.md#generation-report);
   milestone messages: `generation-log.mjs summary`, sent in turns you already take.
2. [Pre-dispatch: `draft.ts`, `design.ts`](child-sessions-coordinate.md#rig-production-handoff).
   Delegate reads too. Summaries and paths only.
   `child-sessions-handoff.md`, `child-sessions-roles.md`,
   [models](child-sessions-coordinate.md#model-and-reasoning).
   Scaffold → share only [integrated preview](setup-discover.md#dedicated-user-preview).
   One producer per slide, up to four in parallel: `rank.mjs locate`, `--port 0` each.
   Preserve frozen/structural slides.
3. Visual batches: read-only `cracktro-review`.
4. Verify SHA, ownership, checks, artifacts. Serial merges; sync reorders
   (`scaffold.mjs --sync-scripts`), commit captions, archive. Refresh ranges and neighbours per batch.
   Merge records once. `story-rank-remake.md` §Near misses.
   Theme: `branding.ts` for favicon and share copy even if thumbnails off (`setup-layout.md`).
   Verify: `bibliography.mjs check`, `verify/social-card.mjs`.
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md`): full SHA, changed IDs, host checks. It runs
   [one invocation](child-sessions-review.md#one-invocation-per-revision) with
   `--receipts --mosaic --summary` and returns only that summary.
   Resume ≥2 independent reviewers per band for each SHA. Only you store ranks.
   `review.ts` + decisions → flagged copy: `repair.ts`.
   Verified → `playtest/SKILL.md` → `optimize/SKILL.md`.
5. **Before final export or handoff:** current-SHA ranks for all non-frozen IDs.
   Verifier: `verify/ci.mjs --serve`; append `--tests <path>` only for existing host tests.
   Report liveness and [mosaic scope](setup-verify.md#required-impacted-slide-mosaic).
   Require `--require-ranks` and 85+ share; empty `below`, `boringnessFailures`, `missing`.
   Run [finale gate](story-rank-procedure.md#finale-gate).
   [Refine](story-rank-procedure.md#bounded-refinement): mosaic only repair IDs;
   follow the `story/refinement.mjs plan` decision and journal events.
   Check any explicitly requested minimum against the ranked rows.
   Missing extract or independent review: report blocked.
   No invented scores. `score --store` and `--no-rank` never count. Report skips.

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE" --require-ranks
```

Return status, counts, failing IDs, first error, exit codes, log path.
