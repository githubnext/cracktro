### Change the row, not the card {#data-driven-augmentation}

#### Notes

illustrative

#### Summary

Keep repeated content in a few checked rows and let one template draw every card: edit a row and only its card redraws; a measured figure is held until it carries a source, window, snapshot and refresh guide.

#### Keywords

data-driven, augmentation, rows, arrays, map, template, generated cards, check, measured figures, provenance, source, snapshot, refresh, illustrative

#### Captions

- Three cards, three keys. When the kiosk text changes, do you edit the card?
- No: fix its row and the card redraws; the other two never move.
- What if a measured number tries to slip in without a source?
- The check holds it back. Give it a source, a window, a snapshot and a refresh guide, and it draws like the rest.
- Does Cracktro use this trick itself?
- It does. Press G: its own key list is drawn from rows the same way.

#### Reading

[
  {"type": "text", "text": "Illustrative example. A rows array in deck.js holds three key rows: G, Slide map, find any slide; K, Kiosk; Ctrl+3, Break timer, count down a break. One line, rows.map(row => card(check(row))), draws a card for each row that passes the check. The Kiosk row's text changes from \"run a loop\" to \"auto-advance; Esc stops\": only card 2 redraws, cards 1 and 3 are untouched. A fourth row adds a measured figure, a median run of 5.5 minutes, with no source; the check holds it and card 4 stays empty, listing what it needs: source, window, snapshot and refresh guide. Once the row gains source gh run list, window 30 days, snapshot Dec 1 and refresh guide refresh/runs.md, card 4 draws with that provenance underneath. The keys are real; the measured row and its provenance are synthetic."},
  {"type": "code", "text": "const rows = [\n  { key: \"G\", title: \"Slide map\", does: \"find any slide\" },\n  { key: \"K\", title: \"Kiosk\", does: \"auto-advance; Esc stops\" },\n  { key: \"Ctrl+3\", title: \"Break timer\", does: \"count down a break\" },\n  { title: \"Median run\", value: \"5.5 min\", measured: true,\n    source: \"gh run list\", window: \"30 days\", snapshot: \"Dec 1\", refresh: \"refresh/runs.md\" },\n];\nrows.map(row => card(check(row)));"},
  {"type": "text", "text": "Once card 4 appears, predict: can a 10-minute run push the median past 7? Two illustrative runs take 4 and 7 minutes. The slider advances or rewinds the third run from 1 to 10 minutes in half-minute steps, starting at 5.5. The worker recomputes the middle of the three durations. At 10 the sorted times are 4, 7, 10, so row 4 and its card show 7 min. At 2 they show 4 min. The key cards and provenance stay the same."}
]

#### Visualization

slide-type: diagram
narrative-pattern: transformation, anomaly
techniques: code-listing, illustration, custom:live-simulation
composition: single
animation: progressive-reveal, staged-transition
devices: highlight, annotation

#### Rank

total: 80.3
scores: thesis 3, arc 2, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 79cab326e5cc
rubric: 1
ranked: 2026-12-08
fix: data-stories.md §8 anomaly recipe: make the held-back measured row the single Peak, with the row-edit beat as setup and the redraw dimmed; title "A number without a source never reaches the card"
