---
keywords: coordinator card, text only, delegation, model routing, creative handoff, live beats, verification, playtest, final handoff
---

# Deck coordinator: text only

1. **Scope.** `setup.md`: layout, audience, pin; `workspaces.md` if applicable.
   Visibility, `content-rules.md`, base, Git identity. Brief producers and verifiers
   on playback: GitHub Pages over HTTPS by default.
   Paper: `paper/SKILL.md`; `update.md` §§1–8 in order; migrations in children.
   New (`creative-direction.md`): research → nonblocking interview → arc →
   storyboard review → verify nine fields + pin → production.
   Non-paper: scan → three independent [pitches](story-pitches.md) → Story architect → slide briefs.
   Workflows: `default-deck.md`. Check `addons.md`. Share [journal](story-rank-procedure.md#generation-report).
2. **Dispatch before reading** even sequential/read-only work. Delegate browser work and Rank.
   `child-sessions-handoff.md`, `child-sessions-roles.md`, [models](child-sessions-coordinate.md#model-and-reasoning).
   Scaffold → share only [integrated preview](setup-discover.md#dedicated-user-preview).
   Up to four producers in parallel: `rank.mjs locate`, host rules, `--port 0` each.
   Before dispatch, assign the [live beats](story-rank.md#deck-liveness) by slide ID, including
   each substantive band's simulation or justified still. Give producers the input that changes and the
   observable result; carry those assignments into [verification](child-sessions-review.md#integrated-revision-verification).
   Preserve frozen/structural slides. Brief [engine-first](engine-first.md); minimize after first render
   and return `layoutReview` with their SHA. No inline edits.
3. **Review.** Batch captures for read-only `cracktro-review`. Separate visual/editorial feedback.
   Keep findings and paths only. `story-rank-remake.md` §Near misses.
4. **Integrate.** Verify SHA, ownership, checks, artifacts. Merge serially, shared records once.
   Reordered? `scaffold.mjs --sync-scripts`. Commit captions, archive; refresh ranges/neighbours per batch.
   Theme: favicon, logo sticker; social card per `thumbnailGeneration`.
   Verifier: `bibliography.mjs check`, `verify/social-card.mjs`.
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md`): full SHA, changed IDs, `requiredActivity`, host checks.
   Require evidence and fresh independent reviewer for that SHA. Only you store ranks.
   Attach each unchanged producer inventory by slide ID to the integrated score entry
   after review. Recheck changed layouts; [report runtime integration](story-rank-procedure.md#runtime-integration)
   and `story/engines.mjs`; return engine-free slides.
   Then `playtest/SKILL.md` → `optimize/SKILL.md`.
5. **Before final export or handoff:** match current-SHA ranks to all non-frozen IDs.
   Verifier: `verify/ci.mjs --serve` (`--tests <path>` lints; run host suite separately).
   Missing required tests: blocked. Report liveness, mosaic scope, skips.
   Require 85+ share, empty `below`, `boringnessFailures`, `missing`,
   [finale gate](story-rank-procedure.md#finale-gate). [Fix, re-extract, re-rank](story-rank-procedure.md#bounded-refinement).
   Check any explicitly requested minimum against the ranked rows.
   Missing extract or independent review: report blocked. Never invent scores;
   `score --store` and `--no-rank` aren't passes.
   Share verified live URL or HTTP preview with deployment status. Staging isn't live.

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE" --require-ranks
```

Return status, counts, failing IDs, first error, exit codes, log path. No captures.
