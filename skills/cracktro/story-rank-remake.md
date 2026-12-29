---
keywords: story rank remake, band arc, slide selection, revision, regeneration, targeted fix, slide improvements
---

# Story rank: arc pass and remakes

Apply [shared Rank rules](story-rank.md#shared-rules) throughout.

## Band arc pass

For a named band, judge its whole story first. Select only within that band, without the three-slide cap.

1. **Thesis:** every main-line slide advances header Summary claim and question.
2. **Roles:** [review](adventure.md#review-the-route-not-a-highlight-reel) scenes and optional dives.
   Distinguish weak scenes from missing prerequisites, transitions or payoff. Keep effective quiet scenes.
3. **Order:** causes before effects; answer preceding questions. Merge/demote redundant neighbours.
   - Move whole `deck.js` blocks (split: `deck/<id>.js` `<script>` tags in `index.html`) plus
     matching `slides.md` sections. Source order within group; `under`/`key` set columns.
   - Column change → update `mechanics-slides.md`.
4. **Transitions:** carry question, comparison or result. Close on wider thesis.
5. **Kickoffs:** supply thesis, revised order, roles, incoming/outgoing questions.

Save arc (thesis, roles, transitions) beside ranked table in session files.

## Remaking the selected slides

- Run up to four parallel `create_session` remakes, one slide and private preview URL (`--port 0`) each. Batch and integrate serially per `child-sessions-coordinate.md` §Coordinator rules.
- Follow `child-sessions-handoff.md` §Small slide handoffs and `child-sessions-roles.md` brief.
  Same reviewed release; **only `remake-card.md` as skill preload**.
- Deliver dossier, record, findings, audience, row (id, scores, why, fix, flags). Own band only;
  ordered neighbour lines (id, heading, Summary, Visualization). No parent paths.
- Pin coordinates on the current base with `node <skill-dir>/story/rank.mjs locate <slide-id>`:
  - Read-only; returns `{slides, js}`, each with a working-directory-relative `file` and one-based inclusive `range`.
  - Uses the layout's slide list and `deck/<id>.js` if present, otherwise `deck.js`. Override with `--slides FILE --deck FILE` (the JS file, not a directory).
  - For helper-built slides pass `--extract FILE` from the same revision to disambiguate methods or kicker.
  - If unresolved, get verified anchors from the rank runner; never guess or forward the deck.
- Keep id, hero, band titles. Update list and recorded voice together. Run stages 3–8:
  inherit skin, three distinct concepts, classification, fresh editorial review.
- Read summary only: id, Visualization, before/after notes, checks, outputs.
- Merge in planned order (shared checkout → integrate and commit outputs). Regenerate and commit
  captions, then `archive_session`. Refresh band context from merged fields each batch.
- Rerun [steps 1–5 and 7](story-rank-procedure.md#procedure) on the merged deck with fresh independent final-frame reviewers. [Report](story-rank-procedure.md#generation-report) before/after totals. Charge the batch including targeted fixes to the [shared budget](story-rank-procedure.md#bounded-refinement).

### Near misses: targeted fix, not a remake

For selected slides scoring **75 to below 80**, try one targeted fix only if the slide
has not stalled and the reviewer names at most two concrete criteria correctable without
a concept change. Below 75 or ineligible: use a full remake.

- Brief one child (reuse the producer if open): `Targeted fix`, scores, `why`, `fix`, visual findings and ranges. It keeps the selected concept, Visualization and voice unless required otherwise, skips concept exploration and reruns all card checks.
- Merge → new SHA captures to same [band reviewer](child-sessions-review.md#visual-handoff).
- Still below 80 after one targeted fix and selected for another round → full remake.
  Stall → concept reset next, never another targeted fix. Respect the shared stopping rules.
  The 85 target is not a hard gate for each slide; the deck must meet the 80% share,
  the finale must reach 90, and explicit higher minimums still apply.

### Parallel sessions

Isolated branches only. Shared checkout: use `child-sessions.md` disjoint outputs and serialized pathspec-only commits. Integrate returned fields without merging branches.

- Ranking session owns `#### Rank` and tracked captions (`captions.json`, legacy `captions.js`/`reading.js`).
- Children own assigned code, `slides.md` fields, voice clips. Preview regeneration only:
  never stage or commit captions, never `store`.
- Coordinator: per merge regenerate once (`node <skill-dir>/scaffold.mjs --reading` or host build);
  commit with merge.

For [split Markdown](slides.md#one-file-per-slide), merge independent files normally.
Apply `--fragment` below only to conflicting `slides/<id>.md`, never the index.
Order index links by deck, once each. Run `scaffold.mjs --reading` before committing
for deferred cross-slide Learning checks.

Diverged `slides.md` (Rank `store` vs slide edits) → during conflicted/uncommitted `git merge <child>`:

```bash
f=<slides.md path>; b=$(git merge-base HEAD MERGE_HEAD)
git show "$b:$f" > "$TMPDIR/base.md"; git show "HEAD:$f" > "$TMPDIR/ours.md"; git show "MERGE_HEAD:$f" > "$TMPDIR/theirs.md"
node <skill-dir>/story/merge-slides.mjs --base "$TMPDIR/base.md" --ours "$TMPDIR/ours.md" --theirs "$TMPDIR/theirs.md" \
  [--changed <ids whose deck code the child changed>] --out "$f"
git checkout --theirs -- <captions.json path>   # either side: it is regenerated next
node <skill-dir>/scaffold.mjs --reading && git add "$f" <captions.json path>
```

- Untouched → coordinator fields and Rank. Changed → child fields, drop stale Rank. Validate via `slides.md` parser.
- Same-slide edits or conflicting additions/removals/reorders → exit 1, no write.
  Resolve sections manually using both versions. Never pick sides wholesale or hand-edit captions.
- Re-extract and rejudge changes before `store`.
