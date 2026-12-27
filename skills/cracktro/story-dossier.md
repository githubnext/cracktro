---
keywords: story dossier, create dossier, starter JSON, schema, validation, inventory, story/check.mjs, story/dossier.mjs
---

# Story dossier: storage and checks

`story/check.mjs` fields: [storytelling.md](storytelling.md#dossier-one-per-workflow-slide).

## Create

Start dossiers and slide-list sections from the validators' own vocabulary, not
hand-written generators or copied examples:

```bash
node <skill-dir>/story/dossier.mjs vocab                                 # every enum and the slides.md field order
node <skill-dir>/story/dossier.mjs init <slide-id> --status illustrative # schema-valid starter dossier JSON
node <skill-dir>/story/dossier.mjs slide-md <slide-id> --title "<Action title>" --steps 2
```

Fill the starter's fields, keeping scores and enums in the printed ranges, then validate.

## Validate

```bash
node <skill-dir>/story/check.mjs [--deck <deck>] <dir-or-file>…   # validate dossiers
node <skill-dir>/story/check.mjs --print-schema                    # allowed values + one filled example
```

- Use `--print-schema` instead of source or examples: `{dossier, visualization, customKeys, example}`. No layout or validation. Synthetic example, not evidence.
- Producers use `remake-card.md` and their assigned dossier first.
- For visualization explorations, record [engine fit](visualization-engines.md)
  as `visualization.engines: { considered: ["plot"], reason: "..." }`.
  Replace the planning placeholder before publication. Both JSON files and
  Markdown `json story` blocks require the decision. To check an older deck
  during migration, add `--legacy-stories <pre-upgrade-directory-or-file>`.
  A missing decision only warns if the same slide ID, `visualization` and
  `concepts` match that separate archive. New or revised explorations must
  record a decision; existing decisions are always validated.
- Always record the [spatial check](cracktro3d-storytelling.md#record-the-decision).
  Selected 3D: supply camera sheet, HTML equivalent and deterministic endpoint.
  Match `Visualization` to the recipe and [hybrid transition](cracktro3d-recipes.md#hybrid-transitions).
  The checker statically scans `deck/<id>.js` for `scene3D` calls or `graph.scene3D` declarations;
  declare shared techniques per caller. Verify descriptions and holds on captures.
- No paths → layout `stories` → `<deck>/stories` → `<root>/.cracktro-work/stories`.
  Skip empty directories. Missing configured path fails. Check printed absolute sources.
- Standalone → `--deck <directory>` uses `<deck>/slides.md`; override via `--slides`.
  `--json` → diagnostics on stderr.

## Store

- Default scratch: `.cracktro-work/stories/<slide-id>.json`, `.cracktro-work/stories/deck.json`
  (thesis, motifs, band arcs and ordered ids).
- Measured slides: append `## Story` with one `json story` fence after the `refresh/<slug>.md`
  procedure (`data-refresh.md`). Delete scratch copies; checker warns and ignores duplicates.
- Keep `refresh/deck.json` thesis, motif exemptions, band arcs and ordered slide ids current
  (`data-refresh.md` Location). Point layout `stories` at that directory.

## Inventory checks

Link [citations](bibliography.md) to dossier entries: `evidence: ev-mechanism` for a pinned
excerpt `source`; `measurement: ev-outcome` for value, snapshot, window and source (file or
refresh command). IDs resolve when dossiers exist. Optional ledger `"references": ["alce"]`
requires a matching slide citation. Ship only public ids, never the ledger.

Before stage 6 and at review read `--inventory`: slide, band, patterns, structure, world, layout, interaction.

| Fails | Warns |
|---|---|
| A reused metaphor world | A structure + layout pair repeated more than twice |
| A missing band in `refresh/deck.json` | Adjacent slides in a band sharing a primary pattern |
| Two slides in a planned band sharing a layout archetype or `custom: <name>`, unless the band's `layoutRepeats` maps it to a reason | A non-`solo: true` band with fewer than 3 or more than 7 slides |
| Bands named `title` or `finale` without exactly one slide and `solo: true` (even dossier-only) | Stale slide ids in `bands[].slides` (with canonical slides) |

- Repeats require explicit motif, callback or layout justification in `refresh/deck.json`.
- Canonical first, last and every `finale`/`finale-*` → separate one-slide `solo: true` bands,
  even when omitted from `deck.json`.
- Explicit dossier paths ignore host membership. Add `--deck` or `--slides` for canonical checks.

## Visualization inventory

`--inventory` appends layout `slides` visualization inventory (`visual-language.md` §8).

- Alone: `--visuals`. Options: `--tours FILE`, `--mode`, `--json` (JSON stdout, diagnostics stderr).
- Inspect technique/narrative/composition/animation frequencies, runs, tour diversity, examples and coverage.
- Missing `#### Visualization` → unclassified. Counts lower bounds; absent technique unknown, not unused.
- Visual repeats warn only. Deliberate → `continuity:` on later slide.
- `slides.md` Visualization = implementation; dossier `visualization` and `concepts[].visual`
  = options and rationale. Never copy between them; mismatch warns.
