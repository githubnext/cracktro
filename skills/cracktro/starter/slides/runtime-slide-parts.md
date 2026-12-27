### Compare both states without hiding either one {#runtime-slide-parts}

#### Summary

CracktroDeck.compare keeps two labeled states visible, moves a clear focus treatment with each presenter step, and can leave trailing beats to the deck.

#### Keywords

compare, side by side, summary, focus, extra, onStep, stepper, accessible description, still frame

#### Captions

- What if the old and new states both matter?
- Keep both visible; move the focus, not the content.
- And the benchmark?
- Add a trailing beat; the deck decides what it reveals.

#### Reading

[
  {"type": "text", "text": "Both comparison sides stay visible as the focus advances. The side summaries describe each state, and an optional trailing beat can reveal deck-owned evidence without hiding either side."},
  {"type": "code", "text": "const comparison = CracktroDeck.compare(target, {\n  sides: [before, after],\n  extra: [\"Benchmark evidence\"],\n  onStep: showDeckOwnedBeat,\n});"}
]

#### Visualization

slide-type: diagram
narrative-pattern: contrast
techniques: code-listing, illustration
composition: juxtaposed
animation: none
devices: highlight, annotation
continuity: The spatial pane illustrates eight separate reads versus one shared read across the same eight rows.
