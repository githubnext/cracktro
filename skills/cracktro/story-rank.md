# Story rank

Rank every slide by storytelling quality, then pick the N worst for a remake. The rubric distils `story-review.md`, the `data-stories.md` review checklist and `visual-language.md` into criteria judged from what the audience sees, without a story dossier. Ranking never replaces stage 7 review of a remade slide.

Read the layout's `audience` summary and Audience section and deliver them to reviewers and remake
producers. Judge clarity, significance, evidence explanation and complexity for those readers, not
the reviewer's expertise. If the audience changes, run `signals --fresh` and judge the non-frozen
slides again even when their stored content fingerprints still match; audience context is not
part of that cache key.

Tools in `story/`: `rank-extract.js` (page-side extractor and capturer, `window.CracktroRank`; tests in `rank-extract.test.mjs`), `receive.mjs` (loopback receiver saving what the page POSTs), `rank.mjs` (`signals`, `locate`, `total`, `rank` and `store` CLI; tests in `rank.test.mjs`) and `merge-slides.mjs` (slide-by-slide `slides.md` merge for child branches; see Parallel sessions). The extractor needs a runtime with `controller.capture()` and `controller.motionState()`; with an older runtime it stops and asks for an update (`update.md`). `build/rank.js` holds the rubric criteria and the `#### Rank` field parser.

**Child sessions (mandatory)**: the ranking session only ranks, plans the arc and coordinates. Every remake runs in its own child session (`create_session`, one slide per session; see Remaking the selected slides), even for one slide or in autopilot. Use `child-sessions.md`'s fallback when isolated sessions are unavailable or cannot obtain their inputs. A remake reads `deck.js` code, research docs, screenshots and voice-build logs; done inline, several remakes bloat the ranking session's context until it is compacted and loses its ranking state. Reviewers are fresh subagents for the same reason.

**Frozen slides**: a `slides.md` section with a `#### Frozen` field (its reason) is locked. Rank it for context if you like, but `rank.mjs` marks it `frozen` and `--worst` skips it; never select it for a remake, edit its code, Captions or voice, or move it in a band arc pass. Only an explicit request naming the slide unlocks it.

**Read-only total**: to print one slide's score without changing `slides.md`, pass its id and a score JSON file to `total`; the JSON is an array using the same `{ "id": "...", "scores": { ... } }` entries as the ranker's score file. The command validates the rubric values and prints only the weighted 0–100 total. Without `--scores`, it prints the total from that slide's stored Rank (or reports that no Rank exists).

```bash
node <skill-dir>/story/rank.mjs total <slide-id> --scores "$TMPDIR/slide-scores.json"
```

`slide-scores.json` is an array containing the slide's rubric entry. Use `--slides` when running in a
deck without a discoverable layout; it is only read when using a stored Rank.

**Stored ranks (mandatory)**: judged scores live in each slide's agent-only `#### Rank` field in `slides.md` (never published), so a slide is judged again only when it changed. Its `fingerprint` hashes what the judge relied on that is deterministic: the slide's `deck.js` block, or in a split deck its `deck/<id>.js` file's `CracktroDeck.slide({ … })` block (the outermost `{ … }` or bare `out.push({ … });` section, top-level or inside a slides builder, that declares its `id:` literal; otherwise found through its method source, or its kicker text for slides built by a runtime helper such as `aw.concept`) and its Heading, Notes, Summary, Captions and Visualization; never the rendered text, which differs between runs on animated slides. `signals` marks a record `cached` when its stored fingerprint still matches, its `rubric` equals `RUBRIC` in `build/rank.js` and its block resolved, and prints the ids left to judge; `rank` reuses the stored scores of cached slides that `scores.json` omits; `store` writes fresh scores back. Every remake changes its slide's code or fields, so its stored Rank goes stale by itself. Never edit a Rank field by hand: rerun `store`. After changing the rubric (criteria, weights or anchors), bump `RUBRIC` so every older Rank goes stale. Limits: a slide whose id literal, methods and kicker match no single block (`deck block not found` in the output) is never cached; shared top-level helpers outside slide blocks (`repoWidget`, `kpi`) are not hashed, so after editing one, judge the slides that call it again (fresh scores replace stored ones).

## Procedure

The Rank runner handles browser work and keeps full records and captures on disk. For the initial
rank and after every integrated merge or fix, dispatch the revision-bound, read-only handoff in
`child-sessions-review.md` §Integrated revision verification with the full SHA, changed slide IDs and
required host checks. Use §Visual handoff: reviewers inspect files, the coordinator gets text only.
The coordinator retains merge and gate decisions and is the only session that stores ranks.

**New slide gate**: Every new slide, including a title or band header, needs a
current total of at least **80/100**. Judge any new title or header explicitly
in step 3 (the `judge:` list omits them), and use `rank --all` in step 4.
Review the rendered slide, revise anything below 80, and re-extract and
re-rank after changes before storing the passing score. Missing or stale
scores do not pass. The worst-slide selection in step 6 is for remake passes,
not new slides.

1. **Extract** what each slide shows at its first step and at its final frame. From the repository root, start the deck server with the layout's serve root, then open the printed preview URL with `?motion=1` in a dedicated ranking tab (remove any `motion=` from the URL hash, which wins over the query):

   When a served deck URL is available and the host has an existing Playwright
   install and browser, the headless alternative extracts and writes the same
   signals in one command (no package is installed):

   ```bash
   node <skill-dir>/story/rank.mjs signals --url "$DECK_URL" --out "$TMPDIR/rank/records.json"
   ```

   This forces `?motion=1` and emulates `prefers-reduced-motion: no-preference`.
   The command cannot capture or judge slides; use the browser procedure below
   for final-frame screenshots and editorial scoring.

   ```bash
   node <skill-dir>/serve.mjs --port 0                                        # run async, attached
   node <skill-dir>/story/receive.mjs --dir "$TMPDIR/rank" --port <rx>          # run async, attached
   ```

   `<rx>` is a free local receiver port (default 4330). Only serve files safe to expose to local clients.

   **Full motion (mandatory)**: ranking judges what a full-motion audience sees. Slides that honour `reducedMotion()` collapse their steps and animation (a four-step build can show one static frame), which would score them as `static`. Before extracting, check `CracktroDeck.deck().motionState()`: `reduced` must be `false`. When `source` is `"deck"`, reload with `?motion=1`; when it is `"system"`, the OS or browser asks for reduced motion and `motion=1` cannot override it: turn the setting off for the ranking browser, or emulate `prefers-reduced-motion: no-preference` for that tab (CDP `Emulation.setEmulatedMedia`, or the browser's rendering emulation), never the viewer's own browser. Do not toggle the deck's animations (Q, `controller.motion`): that persists the viewer's preference. The extractor refuses reduced motion, records the motion state on every record and stops if it changes mid-run. `CracktroRank.start({ accessibility: true })` extracts the reduced variants for a separate accessibility check; `signals` rejects that extract, so it never feeds a rank.

   Load the installed `story/rank-extract.js` as a script file in the ranking tab (e.g.
   Playwright `page.addScriptTag({ path: extractorPath })`), never by evaluating fetched text.
   In the page (keep each call short; poll, never block):

   ```js
   CracktroDeck.deck().motionState(); // { reduced: false, ... } or fix it first
   CracktroRank.start();   // options: { settle, step, maxSteps, cap, only: [ids], accessibility }
   CracktroRank.state();   // poll until done (about 2 s per slide)
   fetch("http://127.0.0.1:<rx>/extract.json", { method: "POST", body: JSON.stringify(CracktroRank.result()) });
   ```

   A full deck is a few hundred KB: always POST it to the receiver (`$TMPDIR/rank/extract.json`), never route it through the agent's context.

   `text.first` is the slide entered forwards; `text.last`, `numbers` and `words.last` come from `controller.capture()`, the runtime's PDF final-frame path (every step taken, timed autoplay run out, a looping or clock-driven slide held at its `still()`), so they match what the audience ends on. Each record's `final` says how that frame is known: `still`, `steps`, or `indeterminate` (a `tick()` without `still()`, or steps that never run out); `signals` flags the last `unverified-final`.
2. **Signals**: `node <skill-dir>/story/rank.mjs signals --extract $TMPDIR/rank/extract.json --out $TMPDIR/rank/records.json [--fresh]`. It joins each slide with its `slides.md` Summary, Captions, Visualization and stored Rank, marks band headers and the title slide (`kind`), fingerprints each slide, sets `cached` where the stored Rank is current (never with `--fresh`, which ignores stored ranks), adds deterministic flags (below) and prints `judge: <ids>`, the slides to judge. Flags direct attention; they never score. It exits 1 on an extract without motion and final-frame state (taken by an older extractor or runtime) or one taken under reduced motion: re-extract as in step 1. Stored ranks judged before this check may come from reduced-motion or mid-animation text; run one `--fresh` pass (and `store`) to set a verified baseline.
3. **Judge** every `kind: "slide"` record the `judge:` line lists (all of them with `--fresh`, used when asked to rerank); skip cached ones and give their stored scores to the reviewer only as band context. Use the rubric. Bands are separate (`storytelling.md` "Deck inventory"): batch by band, one band (all its slides, in band order, with each slide's heading and Summary) per fresh reviewer subagent, splitting only bands above about 25 slides, never mixing bands. Give each reviewer only §Rubric and §Flags below, the audience, calibration anchors and compact judging inputs (no source, full guide or transcript). Each returns a JSON array of `{ id, scores, why, fix }`. One reviewer per batch, never one per criterion.
4. **Rank**: the caller saves just the returned arrays concatenated into `scores.json`. Run
   `rank.mjs rank --records records.json --scores scores.json --summary --json out.json`
   (omit `--scores` if all cached). This validates scores, merges current cached scores and saves
   all scored rows worst first, including title and headers. Only `{ranked,min,median,below,missing,path}`
   goes to stdout. Statistics exclude frozen slides; `below` lists sub-80 ids and `missing` lists
   unscored non-frozen slide-list ids, including missing extracts. Neither list is a passing gate
   unless empty. Unscored content records still fail validation. Omit `--summary` for a table;
   use `--worst N` separately for eligible remake candidates.
5. **Confirm** the bottom 1.5×N (and the anchors) with captures of their final frame. Use `CracktroRank.shoot([ids])` (poll `state()`), not canvas screenshots: it calls `controller.capture()`, which brings each slide to its final frame exactly as PDF export does and paints it with the slide's theme background, grid and red wash (`pdf.js`, lazy-loaded beside `runtime.js`), then POSTs a 1920×1080 JPEG to the receiver (`$TMPDIR/rank/<id>.jpg`, about 1 s per slide; no repaint waits, stale or mid-transition frames). `result()` is then `{ saved, indeterminate }`: a slide without a known final frame (a `tick()` without `still()`) gets no JPEG rather than a guessed one; the runner captures it once its build visibly ends, or asks its author for a `still()`.
   Return the paths to the same band reviewers in batches, not a new session per image. They
   inspect the actual frames and return corrected scores where rendering contradicts the text.
   Replace affected rows, never append duplicates, then rerun step 4.
6. **Select** the N worst `slide` rows. Take at most three from one band; when a band holds more, keep its three lowest, take the next slide from elsewhere and record the skipped ids.
7. **Store**: `rank.mjs store --records records.json --scores scores.json` writes a `#### Rank` field (last in the section) for every freshly scored slide and revalidates `slides.md`. Only the ranking (coordinating) session stores, and only from an extract of the merged deck: never store scores judged before a child's change to that slide landed. Commit it with the change that ranked or remade the slides; a Rank-only diff needs no voice rebuild (Captions are untouched).

Keep records, scores and the ranked table in the session's files folder, never in the repository; `slides.md` keeps only the Rank fields.

### `#### Rank` field

Written by `store`, one `key: value` line each, in this order:

```markdown
#### Rank

total: 71.2
scores: thesis 2, arc 2, focus 2, encoding 2, evidence 1, voice 2, memorability 2
fingerprint: 3f9c0a1b2d4e
rubric: 1
ranked: 2026-12-06
why: One-line reason for the weakest criterion.
fix: Recipe, archetype or technique to apply, plus a new action title.
```

`scores` lists every criterion (`evidence -` when null); `total` is informational (`rank` recomputes it); `rubric` is the rubric version the scores were judged under; `why` and `fix` are optional. `build/slides.js` rejects unknown keys or criteria, scores outside 0–3, a malformed fingerprint, rubric or date, and a Rank that is not the section's last field. The optional `#### Evidence` field (`staleness.md`) precedes Rank and is independent of it: staleness never changes ranks, and the Rank fingerprint ignores Evidence.

## Rubric (0–3 each)

| Key | Weight | 3 means | 0 means |
|---|---|---|---|
| `thesis` | 2 | The heading (or the step that lands the message) is an action title stating a finding or point of view, true at the step it appears | A topic label or no discernible message |
| `arc` | 2 | Steps build Establisher → build → one Peak → Release; each step adds one idea in a meaningful order | A static dump or a list whose order carries nothing |
| `focus` | 1.5 | One message, one accent hue, context muted, about four new things per step, narration not printed on the slide | Competing messages, wall of text or every element shouting |
| `encoding` | 2 | The visual carries the meaning: technique fits the analytical intent (position/length before area/angle/colour), animation has a role, the metaphor maps truthfully | Decoration, a misleading encoding or motion without meaning |
| `evidence` | 1.5 | Every data value says measured (n, period, source, Show evidence) or synthetic (`SYNTHETIC` visible label); conceptual numbers are not data and need no label; baseline or perspective given; limits stated. `null` when the slide makes no factual or numeric claim | Unlabelled or misleading numbers, causal claims without support |
| `voice` | 1 | Captions and Summary agree with the slide, name the Peak, and add perspective instead of reading the slide | Captions contradict, ignore or recite the slide |
| `memorability` | 1 | One unexpected moment of understanding; distinct from the other slides in its band | Interchangeable with its band neighbours |

Total = weighted sum ÷ weighted maximum × 100 (`null` leaves the denominator). Ties: lower `thesis + arc`, then more flags, then id. Scores of 0 or 1 need a one-line `why`; give every slide a one-line `fix` naming the `data-stories.md` §8 recipe, `slide-patterns.md` archetype or `visual-language.md` technique to apply, plus a new action title.

Judge from the record (`text.first`, `text.last`, `steps`, `marks`, `numbers`, `summary`, `captions`, `visualization`, `flags`, `final`) plus step 5 captures. Unknown is not zero: when the record cannot show a criterion (a canvas animation with no text), score from a capture rather than guessing low. Use the full range; a decent slide is mostly 2s.

**Calibration anchors**: score `#how-prs-land`, `#fuzzy-schedules` and `#week-of-daily-runs` (strong per `data-stories.md`) before each batch and expect totals ≥ 80; otherwise recalibrate. Starter deck: `#feature-data-story`, `#feature-visual-concepts` and `#feature-interaction`. Other decks: three slides the author names as exemplary. A deck's first build has none: score against the rubric alone and say so in the ranked table.

## Flags (`rank.mjs signals`)

| Flag | Meaning |
|---|---|
| `topic-title` | Heading is four words or fewer with no verb: likely a label, not a finding |
| `static` | No in-slide steps and no `tick`: nothing builds |
| `text-heavy` | More than 170 words visible at the last step |
| `bullet-list` | Six or more list items and little drawing |
| `unlabelled-numbers` | Three or more data values, no Show evidence and no visible `SYNTHETIC` label when values are generated |
| `illustrative-label-hidden` | Notes identify synthetic data but no `SYNTHETIC` label is visible on the data visualization |
| `captions-read-slide` | Over 60% of caption vocabulary is printed on the slide |
| `unclassified-visual` | Numbers or a canvas but no `#### Visualization` field |
| `unverified-final` | The runtime could not confirm the final frame (`final: "indeterminate"`): `text.last` may be mid-animation; judge from a canvas screenshot of the ended build |

## Band arc pass

When the request names a band (rank one band, make it coherent), also judge the band as one story before any remake. Step 6's three-per-band cap does not apply; select within that band.

1. **Thesis**: the band header's Summary is the band's claim and its dramatic question; every main-line slide must advance it.
2. **Roles**: give each main-line slide one role in order: Establisher (the stakes or problem), build (each adds one new idea), one Peak (the strongest proof or surprise), Release (what it means), following the shape for the band's size (`story-craft.md` §6). Examples under a column head elaborate their head and take no role of their own. A band needs 3 to 7 main-line slides: with fewer, merge it into a neighbour or grow it from evidence; with more, split it or move elaborations under a column head.
3. **Order and redundancy**: reorder the main line (and move examples between columns) so causes come before effects and each slide answers a question the previous one raised; merge or demote slides that repeat a neighbour's message (two overviews of the same layers, two lists of the same controls). Change order by moving whole slide blocks in `deck.js` (in a split deck, the `deck/<id>.js` `<script>` tags in `index.html`) (main line and columns follow source order within a group; `under`/`key` set columns) and the matching `slides.md` sections; update `mechanics-slides.md` when a documented column changes.
4. **Transitions**: write one transition question per main-line slide that its next neighbour answers, and open each slide's first caption turn from that question instead of "next up" or "continuing" filler. The first slide opens fresh after the header; the last closes the band and asks nothing of the next band.
5. **Kickoffs**: give every remake session the band thesis, the new order with each slide's role, and its incoming and outgoing transition questions.

Record the arc (thesis, roles, transitions) with the ranked table in the session's files folder.

## Remaking the selected slides

Run up to four independent remakes in parallel (`create_session`, one slide each). Give each
its own preview port (`--port 0`) and use only its own server's URL. Follow `child-sessions.md`
§Coordinator rules for batch boundaries, port isolation and serial integration.
Use `child-sessions-handoff.md` §Small slide handoffs and the `child-sessions-roles.md` brief template. Give the child the
same reviewed release and **only `remake-card.md` as skill preload**. Deliver its dossier, record,
visual findings, audience and row (id, scores, why, fix, flags). Include just its own band in order, one
line per neighbour (id, heading, Summary, Visualization). A parent-local path is not a handoff.

Pin coordinates on the current base with `node <skill-dir>/story/rank.mjs locate <slide-id>`.
This read-only command returns `{slides, js}`, each with a working-directory-relative `file`
and one-based inclusive `range`. It uses the layout's slide list and `deck/<id>.js` if present,
otherwise `deck.js`. Override with `--slides FILE --deck FILE` (the JS file, not directory).
For helper-built slides pass `--extract FILE` from the same revision to disambiguate methods or
kicker. If unresolved, get verified anchors from the rank runner; never guess or forward the deck.

Keep the id, update the slide list and recorded voice together, preserve the hero/title slide and
every band-title slide. Keep workflow stages 3–7 including three different concepts, classification
and fresh editorial review. Read back only the short summary (changed id, Visualization, before
and after notes, checks and outputs), not the transcript. Merge each branch in planned order,
regenerate captions and commit them, then archive the child (`archive_session`).
In the shared-checkout fallback, integrate and commit returned outputs instead of merging. Refresh
each batch's band context from the merged slide fields so it sees updated neighbours. After the remakes
land, rerun steps 1–5 and 7 on the merged deck. Have fresh reviewers inspect the remade slides'
final frames independently of producer review. Record before and after totals.

### Parallel sessions

These merge instructions apply to isolated child branches. For shared-checkout subagents, follow
`child-sessions.md`'s disjoint outputs and serialized, pathspec-only commits instead; the coordinator
integrates returned slide fields without a branch merge.

The ranking session owns every `#### Rank` field and the tracked generated captions (`captions.js`, or `reading.js` in older decks); remake children own their slides' code, canonical `slides.md` fields and voice clips. A child may regenerate captions locally to preview, but never stages or commits them, and never runs `store`. The coordinator merges each child branch, then regenerates captions once (`node <skill-dir>/scaffold.mjs --reading`, or the configured host build) and commits them with the merge.

When `slides.md` already diverged (a Rank-only `store` on the coordinator's branch, slide edits on the child's), merge it slide by slide instead of by hand. During the conflicted or uncommitted `git merge <child>`:

```bash
f=<slides.md path>; b=$(git merge-base HEAD MERGE_HEAD)
git show "$b:$f" > "$TMPDIR/base.md"; git show "HEAD:$f" > "$TMPDIR/ours.md"; git show "MERGE_HEAD:$f" > "$TMPDIR/theirs.md"
node <skill-dir>/story/merge-slides.mjs --base "$TMPDIR/base.md" --ours "$TMPDIR/ours.md" --theirs "$TMPDIR/theirs.md" \
  [--changed <ids whose deck code the child changed>] --out "$f"
git checkout --theirs -- <captions.js path>   # either side: it is regenerated next
node <skill-dir>/scaffold.mjs --reading && git add "$f" <captions.js path>
```

The tool keeps the coordinator's version and Rank of every slide the child left alone, takes the child's fields for each slide it changed and drops that slide's Rank (stale; the next rank pass judges it again), then validates the result with the `slides.md` parser. It exits 1 without writing when both sides changed the same slide's fields, or both added, removed or reordered slides differently: resolve those sections by hand from the two versions, never by picking a side wholesale. Never hand-edit the generated captions file. Re-extract and re-judge the changed slides before the next `store`.
