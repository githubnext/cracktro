# Story rank: arc pass and remakes

Plan a band's arc, remake the selected slides in child sessions and integrate them. The shared rules in [story-rank.md](story-rank.md#shared-rules) apply.

## Band arc pass

When the request names a band (rank one band, make it coherent), judge the band as one story before any remake. The three-per-band cap does not apply; select within that band.

1. **Thesis:** the band header's Summary is the band's claim and dramatic question; every main-line slide must advance it.
2. **Roles:** use the [adventure review](adventure.md#review-the-route-not-a-highlight-reel) to distinguish a weak scene from a missing prerequisite, transition or payoff. Include optional dives. Preserve effective quiet scenes.
3. **Order and redundancy:** reorder so causes precede effects and each slide answers a question the previous one raised; merge or demote slides that repeat a neighbour's message.
   - Move whole slide blocks in `deck.js` (split deck: the `deck/<id>.js` `<script>` tags in `index.html`) and the matching `slides.md` sections. Main line and columns follow source order within a group; `under`/`key` set columns.
   - Update `mechanics-slides.md` when a documented column changes.
4. **Transitions:** carry forward a question, visual comparison or result, not "next up" filler. Close the band and make its link to the larger thesis clear.
5. **Kickoffs:** give every remake session the band thesis, the new order with each slide's role, and its incoming and outgoing transition questions.

Record the arc (thesis, roles, transitions) with the ranked table in the session's files folder.

## Remaking the selected slides

- Run up to four independent remakes in parallel (`create_session`, one slide each), each with its own preview port (`--port 0`), using only its own server's URL. Follow `child-sessions-coordinate.md` §Coordinator rules for batch boundaries, port isolation and serial integration.
- Use `child-sessions-handoff.md` §Small slide handoffs and the `child-sessions-roles.md` brief template. Give the child the same reviewed release and **only `remake-card.md` as skill preload**.
- Deliver its dossier, record, visual findings, audience and row (id, scores, why, fix, flags), plus just its own band in order, one line per neighbour (id, heading, Summary, Visualization). A parent-local path is not a handoff.
- Pin coordinates on the current base with `node <skill-dir>/story/rank.mjs locate <slide-id>`:
  - Read-only; returns `{slides, js}`, each with a working-directory-relative `file` and one-based inclusive `range`.
  - Uses the layout's slide list and `deck/<id>.js` if present, otherwise `deck.js`. Override with `--slides FILE --deck FILE` (the JS file, not a directory).
  - For helper-built slides pass `--extract FILE` from the same revision to disambiguate methods or kicker.
  - If unresolved, get verified anchors from the rank runner; never guess or forward the deck.
- The child keeps the id, updates the slide list and recorded voice together, and preserves the hero/title slide and every band-title slide. It keeps workflow stages 3–8, including the deck skin, three different concepts, classification and fresh editorial review.
- Read back only the short summary (changed id, Visualization, before and after notes, checks and outputs), not the transcript.
- Merge each branch in planned order, regenerate captions and commit them, then archive the child (`archive_session`). In the shared-checkout fallback, integrate and commit returned outputs instead of merging.
- Refresh each batch's band context from the merged slide fields so it sees updated neighbours.
- After the remakes land, rerun procedure steps 1–5 and 7 ([story-rank-procedure.md](story-rank-procedure.md#procedure)) on the merged deck. Fresh reviewers inspect the remade slides' final frames independently of producer review. Record before and after totals in the [generation report](story-rank-procedure.md#generation-report). This batch, including any targeted fixes, counts against the [shared refinement budget](story-rank-procedure.md#bounded-refinement).

### Near misses: targeted fix, not a remake

For a slide that needs refinement, try one targeted fix when the reviewer names at most two concrete criteria that can be corrected without changing the concept. Skip this path for a stalled slide:

- Send one child (the slide's producer if still open, otherwise a new one) a `Targeted fix` brief: the row's scores, `why`, `fix` and visual findings, plus the slide's ranges. It keeps the selected concept, Visualization and voice unless the fix requires changing them, skips concept exploration and reruns the card's checks.
- After merge, send the new SHA's captures to the band reviewer that scored it ([Visual handoff](child-sessions-review.md#visual-handoff)), not a new one.
- If the slide still needs work, apply the shared stopping rules. When it stalls, brief the next attempt as a concept reset, not another targeted fix.

### Parallel sessions

For isolated child branches. Shared-checkout subagents instead follow `child-sessions.md`'s disjoint outputs and serialized, pathspec-only commits; the coordinator integrates returned slide fields without a branch merge.

- The ranking session owns every `#### Rank` field and the tracked generated captions (`captions.js`, or `reading.js` in older decks).
- Remake children own their slides' code, canonical `slides.md` fields and voice clips. A child may regenerate captions locally to preview, but never stages or commits them, and never runs `store`.
- The coordinator merges each child branch, then regenerates captions once (`node <skill-dir>/scaffold.mjs --reading`, or the configured host build) and commits them with the merge.

For [split Markdown](slides.md#one-file-per-slide), merge independent files normally.
Use the procedure below on each conflicting `slides/<id>.md` with `--fragment`,
never on the index. This defers cross-slide Learning checks until `scaffold.mjs --reading`
validates the whole deck. Run it before committing.
Resolve index order against the deck and keep every intended link exactly once.

When `slides.md` diverged (a Rank-only `store` on the coordinator's branch, slide edits on the child's), merge it slide by slide during the conflicted or uncommitted `git merge <child>`:

```bash
f=<slides.md path>; b=$(git merge-base HEAD MERGE_HEAD)
git show "$b:$f" > "$TMPDIR/base.md"; git show "HEAD:$f" > "$TMPDIR/ours.md"; git show "MERGE_HEAD:$f" > "$TMPDIR/theirs.md"
node <skill-dir>/story/merge-slides.mjs --base "$TMPDIR/base.md" --ours "$TMPDIR/ours.md" --theirs "$TMPDIR/theirs.md" \
  [--changed <ids whose deck code the child changed>] --out "$f"
git checkout --theirs -- <captions.js path>   # either side: it is regenerated next
node <skill-dir>/scaffold.mjs --reading && git add "$f" <captions.js path>
```

- The tool keeps the coordinator's version and Rank of every slide the child left alone, takes the child's fields for each slide it changed and drops that slide's Rank (stale), then validates with the `slides.md` parser.
- It exits 1 without writing when both sides changed the same slide's fields, or both added, removed or reordered slides differently. Resolve those sections by hand from the two versions, never by picking a side wholesale.
- Never hand-edit the generated captions file. Re-extract and re-judge the changed slides before the next `store`.
