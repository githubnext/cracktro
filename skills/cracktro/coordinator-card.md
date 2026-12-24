---
keywords: coordinator card, text only, delegation, Rig, verification, playtest, final handoff
---

# Deck coordinator: text only

1. [Install Rig first; probe inference](setup-install.md#rig-for-child-sessions).
   `workspaces.md`, layout, audience (`setup.md`), visibility,
   `content-rules.md`, pin, base, Git identity.
   Paper: `paper/SKILL.md`; refresh: `update.md` §§1–8 in order; migrations in children.
   New: [creative direction](creative-direction.md): research → nonblocking interview →
   arc → storyboard review → check nine layout fields + pin → production.
   Non-paper: scan → three independent [pitches](story-pitches.md) → Story architect → slide briefs.
   `default-deck.md`, `addons.md`. Share [journal](story-rank-procedure.md#generation-report).
2. [Dispatch before detail](child-sessions-coordinate.md#rig-batch-planning).
   Delegate sequential, read-only, browser and Rank tasks. Summaries and paths only.
   `child-sessions-handoff.md`, `child-sessions-roles.md`,
   [models](child-sessions-coordinate.md#model-and-reasoning).
   Scaffold → share only [integrated preview](setup-discover.md#dedicated-user-preview).
   Up to four producers in parallel: `rank.mjs locate`, host rules, `--port 0` each.
   Preserve frozen/structural slides. No inline edits.
3. **Review.** Batch captures for read-only `cracktro-review`. Separate visual and editorial notes.
4. **Integrate.** Verify SHA, ownership, checks, artifacts. Serial merges; sync reorders
   (`scaffold.mjs --sync-scripts`), commit captions, archive. Refresh ranges and neighbours per batch.
   Merge shared records once. `story-rank-remake.md` §Near misses.
   Theme: favicon and card per `thumbnailGeneration` (`setup-layout.md`).
   Verifier: `bibliography.mjs check` and `verify/social-card.mjs` (read-only).
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md`): full SHA, changed IDs, host checks.
   Require evidence and fresh independent reviewer for that SHA. Only you store ranks.
   Verified → `playtest/SKILL.md` → `optimize/SKILL.md`.
5. **Before final export or handoff:** match current-SHA ranks to all non-frozen IDs.
   Verifier runs `verify/ci.mjs --serve --tests`.
   Report [liveness](story-rank.md#deck-liveness) and [mosaic scope](setup-verify.md#required-impacted-slide-mosaic).
   Require `--require-ranks` and 85+ share; empty `below`, `boringnessFailures`, `missing`.
   Run [finale gate](story-rank-procedure.md#finale-gate).
   [Fix, re-extract, re-rank](story-rank-procedure.md#bounded-refinement).
   Check any explicitly requested minimum against the ranked rows.
   Missing extract or independent review: report blocked.
   No invented scores. `score --store` and `--no-rank` never count. Report skips.

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE" --require-ranks
```

Return status, counts, failing IDs, first error, exit codes, log path.
