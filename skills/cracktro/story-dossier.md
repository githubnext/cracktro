# Story dossier: storage and checks

Where dossiers live, how `story/check.mjs` finds and validates them, and what the inventory checks enforce. Field table: [storytelling.md](storytelling.md#dossier-one-per-workflow-slide).

## Validate

```bash
node <skill-dir>/story/check.mjs [--deck <deck>] <dir-or-file>…   # validate dossiers
node <skill-dir>/story/check.mjs --print-schema                    # allowed values + one filled example
```

- `--print-schema` needs no layout, validates nothing and prints `{dossier, visualization, customKeys, example}`. Use it instead of reading validator source or mining example files. The example is synthetic, not evidence.
- Producers use `remake-card.md` and their assigned dossier first.
- Record the [spatial check](cracktro3d-storytelling.md#record-the-decision) even for
  a flat slide. Only a selected 3D scene needs the camera sheet, HTML equivalent and
  deterministic endpoint. The full checker compares the selected recipe to `Visualization`
  (including any [hybrid transition](cracktro3d-recipes.md#hybrid-transitions))
  and scans `deck/<id>.js` for `scene3D` calls or experience properties without executing
  the slide. For shared helpers declare the technique on each calling slide. Inspect
  the actual captures: fields alone cannot prove a description or hold is accurate.
- Without explicit paths, the checker tries layout `stories`, `<deck>/stories`, then `<root>/.cracktro-work/stories`, skipping empty directories, and prints the absolute sources it loads. A configured missing path fails rather than checking a different deck.
- `--deck <directory>` selects a standalone deck without a layout; its canonical slides default to `<deck>/slides.md`. `--slides` overrides that. `--json` sends source diagnostics to stderr.

## Store

- Default deck: scratch `.cracktro-work/stories/<slide-id>.json`, plus `.cracktro-work/stories/deck.json` (deck thesis, motifs, bands with arcs and ordered slide ids).
- Persisted (slide ships with measured data): copy the dossier into its `refresh/<slug>.md` as a `## Story` section holding one fenced block with info string `json story`, after the refresh procedure (`data-refresh.md`).
- Delete the scratch copy after promotion. If both copies remain, the refresh-plan Story block takes precedence; the checker warns that the scratch dossier is stale and ignores it.
- Persist the deck-wide metadata as `deck.json` in the same `refresh/` folder (`data-refresh.md` Location). Maintain its thesis, motif exemptions, band arcs and ordered slide ids whenever stories or deck order change.
- Set the layout's `stories` to that refresh directory so normal checks load both the dossiers and `deck.json`.

## Inventory checks

With a [bibliography](bibliography.md), `evidence: ev-mechanism` on a citation
joins it to the ledger entry whose `source` locates the pinned excerpt.
`measurement: ev-outcome` joins to a measured entry with a value, snapshot,
window and source (the measurement file or refresh command). The checker resolves
these ids when the matching dossier is available. Optionally declare
`"references": ["alce"]` on a ledger entry to require a corresponding citation
on that slide. Only the public ids travel with the slide, not the ledger.

`--inventory` prints the story inventory (slide, band, patterns, structure, metaphor world, layout, interaction). Read it before stage 6 and at review.

| Fails | Warns |
|---|---|
| A reused metaphor world | A structure + layout pair repeated more than twice |
| A missing band in `refresh/deck.json` | Adjacent slides in a band sharing a primary pattern |
| Two slides in a planned band sharing a layout archetype or `custom: <name>`, unless the band's `layoutRepeats` maps it to a reason | A non-`solo: true` band with fewer than 3 or more than 7 slides |
| Bands named `title` or `finale` without exactly one slide and `solo: true` (even dossier-only) | Stale slide ids in `bands[].slides` (with canonical slides) |

- Repetition is allowed only as a deliberate motif, callback or justified layout repeat named in `refresh/deck.json`.
- With canonical slides, the first (title) and last (finale) slides, plus any `finale`/`finale-*` slide, must each be the sole member of its own `solo: true` band, even when that band was omitted from `deck.json`.
- Explicit dossier-only paths stay independent of host band membership; add `--deck` or `--slides` to check them against canonical slides.

## Visualization inventory

The same command appends the visualization inventory from the layout's `slides` file (`visual-language.md` §8).

- `--visuals` prints it alone; also `--tours FILE`, `--mode`, `--json` (stdout is only the JSON; the rest goes to stderr).
- Reports technique, narrative, composition and animation frequencies, consecutive repeats, per-tour diversity, example slides per technique and metadata coverage.
- Slides without a `#### Visualization` field are unclassified: counts are lower bounds, and a technique with no example is unknown, never unused.
- Visual repetition only warns (soft penalty); a deliberate repeat records `continuity:` in the later slide's Visualization field.
- Authority: `slides.md` Visualization describes the implemented slide; the dossier's `visualization` and `concepts[].visual` record the alternatives and why one won. Never copy one into the other; the checker warns when the selected concept and the slide disagree.
