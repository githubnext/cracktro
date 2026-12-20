# Deck coordinator: text only

Keep decisions, IDs, summaries and paths only. Read only the relevant gate, not child guides.

For [papers](paper/SKILL.md): discovery and arc selection, not inventory/clustering.
After verification, dispatch [blind visits](playtest/SKILL.md), then [bounded variants](optimize/SKILL.md).

1. **Scope.** Confirm layout, audience, visibility, host policies, release, base and Git identity.
   Missing layout/audience: `setup.md`. Apply `content-rules.md`, and construction gates in `SKILL.md`.
   New deck: `default-deck.md`; hold phase 4. Refresh: `update.md` §§1–8 in order; migrations in children.
   Rank through `story-rank-procedure.md`; delegate browser work.
2. **Dispatch.** Use `child-sessions-coordinate.md` §Coordinator rules, `child-sessions-handoff.md`
   and only the assigned role and brief in `child-sessions-roles.md`.
   Run up to four independent producers in parallel. Give each `rank.mjs locate` ranges, host
   rules and a distinct preview port (`--port 0`). Preserve frozen and structural slides. No inline edits.
3. **Review.** Follow `child-sessions-review.md` §Visual handoff. Batch readable captures for the
   existing read-only reviewer (`cracktro-review`); transfer across worktrees first. Keep text-only
   feedback and editorial review separate.
4. **Integrate.** Confirm SHA, ownership, checks and artifacts. Merge serially, sync reordered scripts
   (`scaffold.mjs --sync-scripts`), commit regenerated captions and archive. Refresh ranges and
   neighbours per batch; conflicts: `story-rank-remake.md`. Merge shared records once; require
   `bibliography.mjs check` from the verifier.
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md` §Integrated revision verification) with full SHA, changed slide IDs and
   required host checks. The verifier extracts, captures and runs checks; use fresh evidence and a
   fresh independent reviewer for that SHA. Only the coordinator decides gates and stores ranks.
5. **Report.** Gate non-frozen slides, title and headers on the verifier's current-SHA results.
   Require `verify/ci.mjs --serve --tests` from the verifier; run no checks in the coordinator.
   Require and report [deck liveness](story-rank.md#deck-liveness) from the full `rank --summary`.
   Missing, stale or sub-80 ranks fail; 75–79: `story-rank-remake.md` §Near misses. Keep story, evidence, voice, browser and host gates;
   report blocked checks, skips and zero evidence separately (`SKILL.md` §Tests and pull requests).

## Compact output

Keep full results in private scratch. Return status, counts, failing IDs, first actionable error
and log path. Preserve exit codes; inspect only failures. Use `signals --out`, `overflow.mjs --json`
and `diagnose.mjs ... scan <id> --errors`. Save score arrays; run from the host root with explicit
paths (omit `--scores` if all cached):

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE"
```

Read selected rows only; never paste the table or captures.
