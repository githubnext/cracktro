---
keywords: coordinator card, text only, delegation, verification, playtest, final handoff
---

# Deck coordinator: text only

Follow `child-sessions-coordinate.md` for model/effort selection and role dispatch.

After verification: `playtest/SKILL.md`, then `optimize/SKILL.md`.

1. **Scope.** Confirm layout, audience, visibility, policy, release, base, Git identity.
   Check `cracktro.workspace.json` first. For [workspaces](workspaces.md), brief
   one member with its shared resource IDs, workspace pin and local edit boundary.
   Missing layout/audience → `setup.md`. Apply `content-rules.md` and `SKILL.md`.
   Paper: `paper/SKILL.md`; refresh: `update.md` §§1–8 in order; migrations in children.
   New non-paper: scan → three independent [whole-deck pitches](story-pitches.md)
   → Story architect → slide briefs. Workflows: `default-deck.md`.
   Start and share the [generation journal](story-rank-procedure.md#generation-report).
   Sniff [addons](addons.md). Delegate browser work and Rank.
2. **Dispatch.** `child-sessions-coordinate.md`, `child-sessions-handoff.md`,
   `child-sessions-roles.md`. Scaffold → share only integrated
   [user preview](setup-discover.md#dedicated-user-preview).
   Up to four producers in parallel: `rank.mjs locate` ranges, host rules, separate
   `--port 0` previews (`workspace.mjs preview <member>` for workspace talks).
   Preserve frozen and structural slides. No inline slide edits.
3. **Review.** Batch captures for read-only `cracktro-review` (`child-sessions-review.md` §Visual handoff).
   Separate text-only and editorial feedback.
4. **Integrate.** Check SHA, ownership, checks and artifacts. Merge serially; sync reordered scripts
   (`scaffold.mjs --sync-scripts`), commit captions, archive. Refresh ranges and neighbours each batch.
   Merge shared records once. See `story-rank-remake.md` §Near misses.
   Theme author: [favicon and card](setup-layout.md#favicon-and-social-card) per `thumbnailGeneration`.
   Verifier: `bibliography.mjs check` and `verify/social-card.mjs` (read-only).
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md` §Integrated revision verification): full SHA, changed IDs, host
   checks. Require verifier evidence and fresh independent reviewer for that SHA.
   You alone gate and store ranks.
5. **Before final export or handoff:** match current-SHA ranks to all non-frozen IDs.
   Verifier runs `verify/ci.mjs --serve --tests`.
   Report [deck liveness](story-rank.md#deck-liveness) and
   [impacted-slide mosaic scope](setup-verify.md#required-impacted-slide-mosaic).
   Require `--require-ranks` and 85+ share; empty `below`, `boringnessFailures`, `missing`.
   Run [finale gate](story-rank-procedure.md#finale-gate).
   [Fix failing slides, re-extract and re-rank](story-rank-procedure.md#bounded-refinement).
   Check any explicitly requested minimum against the ranked rows.
   Missing extract or independent review: report blocked, never invent scores or treat
   `score --store` or `--no-rank` as a rank pass. Report skips separately.

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE" --require-ranks
```

Return status, counts, failing IDs, first error, exit codes and log path. No captures.
