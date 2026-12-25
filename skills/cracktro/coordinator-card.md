---
keywords: coordinator card, delegation, Rig, verification, playtest, handoff
---

# Coordinator: text only

1. [Install Rig; bootstrap](setup-install.md#rig-for-child-sessions).
   Keep `RIG_WORK` through final handoff.
   `workspaces.md`, layout, audience (`setup.md`), visibility,
   `content-rules.md`, pin, base, Git identity.
   Paper: `paper/SKILL.md`; refresh: `update.md` §§1–8 in order; migrations in children.
   New: [creative direction](creative-direction.md): research → nonblocking interview →
   arc → storyboard review → check nine layout fields + pin → production.
   Non-paper: scan → three independent [pitches](story-pitches.md) → Story architect → slide briefs.
   `default-deck.md`, `addons.md`. [Journal](story-rank-procedure.md#generation-report): kickoff `discovery`; milestone `summary`.
2. [Pre-dispatch: `draft.ts`, `design.ts`](child-sessions-coordinate.md#rig-production-handoff).
   Delegate reads. `child-sessions-handoff.md`, `child-sessions-roles.md`,
   [models](child-sessions-coordinate.md#model-and-reasoning).
   `scaffold.mjs --minimal`: audio unchanged. Share only [integrated preview](setup-discover.md#dedicated-user-preview).
   One producer per slide, up to four in parallel: `rank.mjs locate`, `--port 0` each.
   `card/handoff.mjs plan` first. Preserve frozen/structural slides.
3. Visual batches: read-only `cracktro-review`.
4. Verify SHA, ownership, checks, artifacts. Serial merges; sync reorders
   (`scaffold.mjs --sync-scripts`), commit captions, archive. Refresh ranges/neighbours.
   Merge records once. `story-rank-remake.md` §Near misses.
   Theme: `branding.ts` favicon + share copy, even without thumbnails (`setup-layout.md`).
   Check `bibliography.mjs check`, `verify/social-card.mjs`.
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md`): full SHA, changed IDs, host checks, `--summary`.
   Resume ≥2 independent reviewers per band for each SHA (`reviewBands`).
   `rank --report` via [`refinement.mjs plan --scores`](story-rank-procedure.md#bounded-refinement);
   `--previous` on reruns; resumed producers only.
   `review.ts` + decisions → flagged copy: `repair.ts`.
   Verified → `playtest/SKILL.md` → `optimize/SKILL.md`.
5. **Before final export or handoff:** current-SHA ranks for all non-frozen IDs.
   Verifier: `verify/ci.mjs --serve` (+`--tests <path>` only for existing host tests).
   Report liveness, [mosaic scope](setup-verify.md#required-impacted-slide-mosaic).
   Require `--require-ranks` and 85+ share; empty `below`, `boringnessFailures`, `missing`.
   Run [finale gate](story-rank-procedure.md#finale-gate).
   Check any explicitly requested minimum against the ranked rows. Only you store ranks.
   Missing extract or independent review: report blocked.
   Never invent scores. `score --store`, `--no-rank` never count. Report skips.

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE" --require-ranks
```
