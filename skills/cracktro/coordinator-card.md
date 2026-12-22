# Deck coordinator: text only

Keep decisions, IDs, summaries, paths. Skip child guides.

[Papers](paper/SKILL.md): select arcs instead of clustering.
Verified: [blind visits](playtest/SKILL.md), then [bounded variants](optimize/SKILL.md).

1. **Scope.** Confirm layout, audience, visibility, host policies, release, base and Git identity.
   Missing layout/audience: `setup.md`. Apply `content-rules.md` and `SKILL.md`.
   New deck: `default-deck.md`; refresh: `update.md` §§1–8 in order; migrations in children.
   Sniff [addons](addons.md); delegate browser work and rank via `story-rank-procedure.md`.
2. **Dispatch.** Use `child-sessions-coordinate.md` §Coordinator rules, `child-sessions-handoff.md`
   and `child-sessions-roles.md` for briefs and model/effort.
   For a new deck, start and share the [dedicated user preview](setup-discover.md#dedicated-user-preview)
   as soon as the integrated checkout has a scaffolded deck. Child previews are not user previews.
   Run up to four producers in parallel with `rank.mjs locate` ranges, host rules and
   unique preview ports (`--port 0`). Preserve frozen and structural slides; no inline edits.
3. **Review.** `child-sessions-review.md` §Visual handoff. Transfer and batch captures for read-only
   `cracktro-review`. Separate text-only and editorial feedback.
4. **Integrate.** Confirm SHA, ownership, checks and artifacts. Merge serially, sync reordered scripts
   (`scaffold.mjs --sync-scripts`), commit captions and archive. Refresh ranges and neighbours
   per batch; conflicts: `story-rank-remake.md`. Merge shared records once.
   Theme author prepares the [favicon and social card](setup-layout.md#favicon-and-social-card);
   respect `thumbnailGeneration`. Verifier runs `bibliography.mjs check` and
   `verify/social-card.mjs` (read-only).
   After every merge or revision-changing fix, dispatch a read-only Integrated verifier
   (`child-sessions-review.md` §Integrated revision verification) with full SHA, changed IDs and host
   checks. Use its extracts, captures and checks and a fresh independent reviewer for that SHA.
   Only the coordinator decides gates and stores ranks.
5. **Report.** Gate non-frozen slides, title and headers on current-SHA verifier results.
   Verifier runs `verify/ci.mjs --serve --tests`; do not run checks yourself.
   Report [deck liveness](story-rank.md#deck-liveness) and the
   [impacted-slide mosaic scope](setup-verify.md#required-impacted-slide-mosaic).
   Do not mark complete while `--require-ranks` fails or `below`/`missing` is nonempty.
   Report `belowTarget` (under 85). Re-rank failures independently (`story-rank-remake.md` §Near misses).
   Check any explicitly requested minimum against the ranked rows.
   Missing extract or independent review: report blocked, never invent scores or treat
   `score --store` or `--no-rank` as a rank pass. Report skips separately.

## Compact output

Return status, counts, failing IDs, first actionable error and private log path.
Preserve exit codes; inspect failures only. Save scores. At host root:

```bash
node "$SKILL_DIR/story/rank.mjs" rank --records "$RECORDS" --scores "$SCORES_FILE" \
  --slides "$SLIDES_FILE" --summary --json "$RANKED_FILE" --require-ranks
```

Never paste tables or captures.
