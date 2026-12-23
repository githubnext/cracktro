# Deck coordinator: text only

After verification: `playtest/SKILL.md`, then `optimize/SKILL.md`.

1. **Scope.** Confirm layout, audience, visibility, policy, release, base and Git identity.
   Layout/audience missing: `setup.md`. Apply `content-rules.md` and `SKILL.md`.
   New: `default-deck.md`; paper: `paper/SKILL.md`; refresh: `update.md` §§1–8.
   Start and share the [generation journal](story-rank-procedure.md#generation-report).
   Sniff [addons](addons.md). Delegate browser work and Rank.
2. **Dispatch.** Use `child-sessions-coordinate.md` §Coordinator rules, `child-sessions-handoff.md`
   and `child-sessions-roles.md` for briefs and model/effort.
   After scaffolding in the integrated checkout, share its
   [user preview](setup-discover.md#dedicated-user-preview), never a child's.
   Run up to four producers in parallel: `rank.mjs locate` ranges, host rules, separate `--port 0` previews.
   Preserve frozen and structural slides. No inline slide edits.
3. **Review.** Batch captures for read-only `cracktro-review` (`child-sessions-review.md` §Visual handoff).
   Separate text-only and editorial feedback.
4. **Integrate.** Check SHA, ownership, checks and artifacts. Merge serially; sync reordered scripts
   (`scaffold.mjs --sync-scripts`), commit captions, archive. Refresh ranges and neighbours each batch.
   Merge shared records once. Conflicts: `story-rank-remake.md`.
   Theme author prepares the [favicon and card](setup-layout.md#favicon-and-social-card);
   respect `thumbnailGeneration`. Verifier runs `bibliography.mjs check` and
   `verify/social-card.mjs` (read-only).
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md` §Integrated revision verification) with full SHA, changed IDs and host
   checks. Use its extracts, captures and checks and a fresh independent reviewer for that SHA.
   Only the coordinator decides gates and stores ranks.
5. **Gate and report.** Require current-SHA results for all non-frozen slides.
   Verifier runs `verify/ci.mjs --serve --tests`.
   Report [deck liveness](story-rank.md#deck-liveness) and the
   [impacted-slide mosaic scope](setup-verify.md#required-impacted-slide-mosaic).
   Require `--require-ranks` and 85+ share; empty `below`, `boringnessFailures`, `missing`.
   Run the [finale gate](story-rank-procedure.md#finale-gate).
   Apply [bounded refinement](story-rank-procedure.md#bounded-refinement).
   Check any explicitly requested minimum against the ranked rows.
   Missing extract or independent review: report blocked, never invent scores or treat
   `score --store` or `--no-rank` as a rank pass. Report skips separately.

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE" --require-ranks
```

Return status, counts, failing IDs, first error, exit codes and log path. Save scores; no captures.
