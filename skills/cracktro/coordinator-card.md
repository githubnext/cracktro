# Deck coordinator: text only

Keep decisions, IDs, summaries, paths. Skip child guides.

[Papers](paper/SKILL.md): select arcs instead of clustering.
Verified: [blind visits](playtest/SKILL.md), then [bounded variants](optimize/SKILL.md).

1. **Scope.** Confirm layout, audience, visibility, host policies, release, base and Git identity.
   Missing layout/audience: `setup.md`. Apply `content-rules.md` and `SKILL.md`.
   New deck: `default-deck.md`; refresh: `update.md` §§1–8 in order; migrations in children.
   Sniff [addons](addons.md),
   rank via `story-rank-procedure.md`, and delegate browser work.
2. **Dispatch.** Use `child-sessions-coordinate.md` §Coordinator rules, `child-sessions-handoff.md`
   and the role/brief in `child-sessions-roles.md`. Resolve model/effort before dispatch.
   Run up to four producers in parallel;
   give each `rank.mjs locate` ranges, host rules and a unique preview port (`--port 0`).
   Preserve frozen and structural slides; migrations stay in children; no inline edits.
3. **Review.** `child-sessions-review.md` §Visual handoff. Transfer captures across worktrees;
   batch readable captures for read-only `cracktro-review`. Separate text-only and editorial feedback.
4. **Integrate.** Confirm SHA, ownership, checks and artifacts. Merge serially, sync reordered scripts
   (`scaffold.mjs --sync-scripts`), commit regenerated captions and archive. Refresh ranges and
   neighbours per batch; conflicts: `story-rank-remake.md`. Merge shared records once.
   Theme author prepares the [favicon and social card](setup-layout.md#favicon-and-social-card) before
   integration; respect `thumbnailGeneration`. Verifier runs `bibliography.mjs check` and
   `verify/social-card.mjs` (read-only).
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md` §Integrated revision verification) with full SHA, changed slide IDs and
   host checks. Verifier extracts, captures and checks; use fresh evidence and a
   fresh independent reviewer for that SHA. Only the coordinator decides gates and stores ranks.
5. **Report.** Gate non-frozen slides, title and headers on current-SHA verifier results.
   Verifier runs `verify/ci.mjs --serve --tests`; do not run checks yourself.
   Report [deck liveness](story-rank.md#deck-liveness) from `rank --summary` and
   the [impacted-slide mosaic scope](setup-verify.md#required-impacted-slide-mosaic).
   Do not mark complete while `--require-ranks` fails or `below`/`missing` is nonempty.
   Revise and independently re-rank; 75–79: `story-rank-remake.md` §Near misses.
   Report blocked checks, skips and zero evidence separately.

## Compact output

Return status, counts, failing IDs, the first actionable error and private log path.
Preserve exit codes; inspect failures only. Save score arrays. At host root:

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE" --require-ranks
```

Never paste tables or captures.
