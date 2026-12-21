# Deck coordinator: text only

Keep only decisions, IDs, summaries and paths. Read the gate, not child guides.

[Papers](paper/SKILL.md): discover and select arcs; don't inventory/cluster.
Once verified, dispatch [blind visits](playtest/SKILL.md), then [bounded variants](optimize/SKILL.md).

1. **Scope.** Confirm layout, audience, visibility, host policies, release, base and Git identity.
   Missing layout/audience: `setup.md`. Apply `content-rules.md` and `SKILL.md` construction gates.
   New deck: `default-deck.md`; hold phase 4. Refresh: `update.md` §§1–8 in order; migrations in children.
   Rank through `story-rank-procedure.md`; delegate browser work.
2. **Dispatch.** Use `child-sessions-coordinate.md` §Coordinator rules, `child-sessions-handoff.md`
   and only the assigned role and brief in `child-sessions-roles.md`.
   Run up to four independent producers in parallel. Give each `rank.mjs locate` ranges, host
   rules and a distinct preview port (`--port 0`). Preserve frozen and structural slides. No inline edits.
3. **Review.** See `child-sessions-review.md` §Visual handoff. Transfer captures across worktrees,
   then batch readable captures for the existing read-only `cracktro-review`. Separate text-only
   feedback from editorial review.
4. **Integrate.** Confirm SHA, ownership, checks and artifacts. Merge serially, sync reordered scripts
   (`scaffold.mjs --sync-scripts`), commit regenerated captions and archive. Refresh ranges and
   neighbours per batch; conflicts: `story-rank-remake.md`. Merge shared records once.
   Verifier must run `bibliography.mjs check`.
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md` §Integrated revision verification) with full SHA, changed slide IDs and
   required host checks. The verifier extracts, captures and checks; use fresh evidence and a
   fresh independent reviewer for that SHA. Only the coordinator decides gates and stores ranks.
5. **Report.** Gate non-frozen slides, title and headers on the verifier's current-SHA results.
   Require the verifier's `verify/ci.mjs --serve --tests`; run no checks yourself.
   Require and report [deck liveness](story-rank.md#deck-liveness) from the full `rank --summary`.
   Require the verifier's current-revision full-deck mosaic (`verify/shoot.mjs <deck-url> --mosaic
   screenshots/deck-mosaic.png`, no slide ids), image inspection and local artifact path
   ([creation mosaic](setup-verify.md#required-creation-mosaic)); text-only coordinator rules do not
   waive this visual gate.
   Missing, stale or sub-80 ranks fail; 75–79: `story-rank-remake.md` §Near misses. Keep story, evidence, voice, browser and host gates;
   report blocked checks, skips and zero evidence separately (`SKILL.md` §Tests and pull requests).

## Compact output

Store results privately. Return status, counts, failing IDs, first actionable error
and log path. Preserve exit codes; inspect only failures. Use `signals --out`, `overflow.mjs --json`
and `diagnose.mjs ... scan <id> --errors`. Save score arrays. At host root, use explicit paths
(omit `--scores` if all cached):

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE"
```

Read only needed rows. Never paste tables or captures.
