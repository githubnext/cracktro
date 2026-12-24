---
keywords: default deck, phase 6, slide generation, data table, flow slides, team history
---

# Default deck phase 6: generate slides

[Draft before dispatch](child-sessions-coordinate.md#rig-production-handoff), one
producer per slide. Apply [phase 6](default-deck.md) §Rules and §Execution contract,
[storytelling stages 6–7](storytelling.md#stages).

## Concept

- Explore ≥3 concepts (`story-delight.md`); reuse [Rig design candidates](rig/README.md#challenge-the-concept-before-dispatch)
  rather than starting over. Implement one metaphor through mechanics.
  Honor approved simulator beats. Reuse worlds only for planned motifs; check before selection:
  `node <skill-dir>/story/check.mjs --inventory ".cracktro-work/stories"`.
- Measured → score three distinct visualizations against inventory and layout `visualization`
  (`story-delight.md` "Data slides: visualization concepts"). Shipped encoding →
  `#### Visualization` (`visual-language.md`).
- Before selection record [delivery](data-refresh.md#choose-snapshot-or-live-at-design-time)
  in refresh plan. Live → update supplemental region only; preserve snapshot.
  Hand off authenticated query registration.
- Before coding assign distinct `slide-patterns.md` archetypes per band; vary step engines.
  Mechanism stories require a flow, not a box diagram.

## Data table

- One `AW` row per slide: id, cluster, thesis, trigger, engine, safe outputs, `MEAS` numbers,
  window, snapshot, sample, evidence config. Refresh rows only, never layout.
- Name each row's builder (own layout, steps, motion). Share only small helpers (kicker,
  measured strip, evidence config), never a layout.

## Every AW slide carries

1. Kicker (searchable workflow name, trigger chip, engine) and thesis headline
   (`data-stories.md` "Kicker names the feature").
2. Selected body: dossier `layout`, cluster accent.
3. `MEASURED · <WINDOW> · snapshot <date>` plus 2–4 numbers; synthetic data → `SYNTHETIC`.
   Snapshot at window end →
   `MEASURED · <start> → <end> (snapshot)` on one line (`white-space: nowrap`).
4. Attach pinned `evidence:` configs to source nodes, never the deprecated slide field. Verify each
   opens its excerpt in preview. Optional `/agentic-workflows` prompt line.

## Flow slides

- `aw.lanes`: lane per job (activation, agent, detection, safe outputs) plus human gate.
- `aw.process`: boxes and edges. `aw.cues`: beat per Right/Space. Move token, light stage,
  caption what and why ("agent reads only; separate job writes with own token"). Static boxes fail.
- Show read-only/write-scoped boundary, threat detection and human approval.
- Icons, `h()`/`s()`, CSS variables, `aw.svg` sizing: [mechanics-diagrams.md](mechanics-diagrams.md).
  Unknown icons throw. Never invent Octicon names.

## History and team slides

Thesis support only; follow router history rule and `slide-patterns.md` "Stepped timeline and crew clusters".
Milestones → `aw.history` (optional daily `aw.activity` sync); grouped roles/engines → `aw.crew`.

## Per slide, in the same change

- `slides` section: Heading `{#id}`; Notes (`illustrative` only when notes disclose synthetic data-derived
  visuals, otherwise empty); Summary; Keywords (workflow id, trigger, safe outputs, cluster,
  `show evidence`); Captions.
- Speaker notes per `speaker-notes.md`; a "Measured:" sentence names the window.
- Per measured strip: `refresh/<slug>.md`, optional read-only helper, dossier under `## Story`
  (`review.stage: plan` until phase 7 Editor capture review). Update required host refresh index,
  policy or exception record.
- Evidence permalinks pinned with `refresh/evidence.mjs`; the test allowlist when tests exist.
- Voice clip when the layout marks voice available (`voice.md`).

## Deck-level (Shell builder)

- `TOURS`: `short` → title, product overview, one feature, context, inventory, inspiration,
  flow, one AW/band, finale. Content ids in `slides` only, never `bands` or header ids
  (`mechanics-ui.md` §Tours). `full` → explicitly include solo title and inspiration groups.
- Replace starter slides. Preserve `index.html` meta → layout `url`.
