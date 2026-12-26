---
keywords: coordinator card, text only, delegation, model routing, creative handoff, verification, playtest, final handoff
---

# Deck coordinator: text only

1. **Scope.** `workspaces.md` if applicable. Layout, audience (`setup.md`), visibility,
   `content-rules.md`, pin, base, Git identity.
   Paper: `paper/SKILL.md`; refresh: `update.md` §§1–8 in order; migrations in children.
   New: [creative direction](creative-direction.md): research → nonblocking interview →
   arc → storyboard review → check nine layout fields + pin → production.
   Non-paper: scan → three independent [pitches](story-pitches.md) → Story architect → slide briefs.
   Workflows: `default-deck.md`.
   Share [journal](story-rank-procedure.md#generation-report).
   [Addons](addons.md). Delegate browser work and Rank.
2. **Dispatch before detail.** [Send bounded tasks to children before opening their inputs](child-sessions-coordinate.md#dispatch-before-reading),
   including sequential and read-only work. Keep findings and artifact paths, not raw evidence.
   Follow `child-sessions-handoff.md`, `child-sessions-roles.md`, and
   [model and reasoning guidance](child-sessions-coordinate.md#model-and-reasoning).
   Scaffold → share only integrated
   [user preview](setup-discover.md#dedicated-user-preview).
   Up to four producers in parallel: `rank.mjs locate`, host rules, `--port 0` each.
   Preserve frozen/structural slides. No inline edits.
3. **Review.** Batch captures for read-only `cracktro-review` (`child-sessions-review.md`).
   Separate visual and editorial feedback.
4. **Integrate.** Check SHA, ownership, checks and artifacts. Merge serially; sync reordered scripts
   (`scaffold.mjs --sync-scripts`), commit captions, archive. Refresh ranges and neighbours each batch.
   Merge shared records once. `story-rank-remake.md` §Near misses.
   Theme: [favicon and logo sticker](default-deck-theme.md#logo-sticker);
   [social card](setup-layout.md#favicon-and-social-card) per `thumbnailGeneration`.
   Verifier: `bibliography.mjs check` and `verify/social-card.mjs` (read-only).
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md` §Integrated revision verification): full SHA, changed IDs, host
   checks. Require evidence and fresh independent reviewer for that SHA. Only you store ranks.
   Verified → `playtest/SKILL.md` → `optimize/SKILL.md`.
5. **Before final export or handoff:** match current-SHA ranks to all non-frozen IDs.
   Verifier runs `verify/ci.mjs --serve`. For host tests, append `--tests <path>` for lint
   and run the suite separately. Report missing required tests as blocked.
   Report [liveness](story-rank.md#deck-liveness) and [mosaic scope](setup-verify.md#required-impacted-slide-mosaic).
   Require `--require-ranks` and 85+ share; empty `below`, `boringnessFailures`, `missing`.
   Run [finale gate](story-rank-procedure.md#finale-gate).
   [Fix failing slides, re-extract and re-rank](story-rank-procedure.md#bounded-refinement).
   Check any explicitly requested minimum against the ranked rows.
   Missing extract or independent review: report blocked, never invent scores or treat
   `score --store` or `--no-rank` as a rank pass. Report skips.

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE" --require-ranks
```

Return status, counts, failing IDs, first error, exit codes, log path. No captures.
