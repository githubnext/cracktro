# Default deck phase 6: generate slides

Load as a Slide producer ([default-deck.md](default-deck.md) phase 6; its §Rules and §Execution contract
apply). Explore concepts and build one slide per producer ([storytelling stages 6–7](storytelling.md#stages)).

## Concept

- At least three concepts (`story-delight.md`), one selected, its metaphor expressed through slide
  mechanics. Honor the approved simulator beat in the brief. Before selecting, check the deck inventory
  so slides share a metaphor world only as a planned deck motif:
  `node <skill-dir>/story/check.mjs --inventory ".cracktro-work/stories"`.
- Measured slides also follow `story-delight.md` "Data slides: visualization concepts": three materially
  different visualizations scored under the layout's `visualization` preference against the visualization
  inventory; write the shipped encoding into the slide's `#### Visualization` field (`visual-language.md`).
- Before selecting, record the [data delivery choice](data-refresh.md#choose-snapshot-or-live-at-design-time)
  in the refresh plan. Live: design an updateable region for supplemental data, keep the claim-bearing
  snapshot intact, and include the authenticated query registration in the production handoff.
- Archetypes per band before code: a different `slide-patterns.md` archetype per slide (e.g. Code ↔
  consequence, then Measured chart, then Scenario console) and varied step engines (stepped beats, scrub,
  click-to-explore, race). When the AW's mechanism is the story, build a flow slide, not a box diagram.

## Data table

- One `AW` table, one row per slide: id, cluster, thesis, trigger, engine, safe outputs, `MEAS` numbers,
  window, snapshot, sample, evidence config. Refresh skills edit rows, never layout code.
- Each row names its selected concept's builder (own layout, steps, motion). Never render rows through one
  shared layout: two slides differing only in data are the anti-pattern. Share only small parts (kicker,
  measured strip, evidence config) through helpers.

## Every AW slide carries

1. Kicker (workflow name as users would search for it, trigger chip, engine) and the thesis headline
   (`data-stories.md` "Kicker names the feature").
2. The selected concept's body (archetype from the dossier `layout`) in the cluster accent.
3. Measured strip: `MEASURED · <WINDOW> · snapshot <date>` plus 2 to 4 numbers, or `SYNTHETIC` for a strip
   derived from synthetic data. When the snapshot is the window's end:
   `MEASURED · <start> → <end> (snapshot)`, kept on one line (`white-space: nowrap`); a date split across
   lines reads as two facts.
4. Pinned `evidence:` configs on the flow nodes that represent their sources (the agent, the safe output it
   writes); verify each node opens its excerpt in preview. Bundling an excerpt without passing it to a node
   is not enough; the slide-level `evidence` field is deprecated. Optional `/agentic-workflows` prompt line.

## Flow slides

Flow slides explain, never decorate; a one-line row of static boxes fails review.

- `aw.lanes`: one lane per job (activation, agent, detection, safe outputs) plus a human lane for the gate.
- `aw.process`: stage boxes and edges. `aw.cues`: one beat per Right/Space (a token travels the edge, the
  active stage lights up, a caption says what happens and why, e.g. "the agent can only read; the write
  happens in a separate job with its own token").
- Show the permission boundary between the read-only agent job and the write-scoped safe-output job, the
  threat-detection checkpoint and where a human approves.
- Icons, `h()`/`s()`, CSS variables and `aw.svg` sizing: [mechanics-diagrams.md](mechanics-diagrams.md) (SVG
  icons and workflow builders). Unknown icon names throw; never invent Octicon names from another library.

## History and team slides

`slide-patterns.md` "Stepped timeline and crew clusters": `aw.history` for dated milestones (optionally
synchronized with `aw.activity` daily counts), `aw.crew` for grouped roles and engines. Use them only when
they clarify the thesis; follow the router's history rule.

## Per slide, in the same change

- `slides` section: Heading `{#id}`; Notes (`illustrative` only when notes disclose synthetic data-derived
  visuals, otherwise empty); Summary; Keywords (workflow id, trigger, safe outputs, cluster,
  `show evidence`); Captions.
- Speaker notes per `speaker-notes.md`; a "Measured:" sentence names the window.
- `refresh/<slug>.md` (and optional read-only helper) per measured strip, with the dossier in its
  `## Story` block at `review.stage: plan` pending the phase 7 Editor's capture review, plus the host's
  refresh index and measured-data policy or exception record when required.
- Evidence permalinks pinned with `refresh/evidence.mjs`; the test allowlist when tests exist.
- Voice clip when the layout marks voice available (`voice.md`).

## Deck-level (Shell builder)

- `TOURS`: `short` (title, the product band's what-it-is slide and one feature, context, inventory,
  inspiration, flow explainer, one AW per band, finale) and `full`; include the solo title and inspiration
  groups explicitly in `full`. List `short` stops as content slide ids in `slides`, never `bands` or band
  header ids: a band in `bands` brings its header slide along (`mechanics-ui.md` §Tours).
- Replace the scaffold's starter slides; keep `index.html` meta pointing at the layout's `url`.
