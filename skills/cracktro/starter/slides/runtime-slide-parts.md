### The markup names the step; the runtime lights it {#runtime-slide-parts}

#### Summary

The runtime draws a slide's heading, cards and key caps (head, card, keys), and reveal lights every element whose data-lit lists the current step, then calls onStep, so steps need no paint code.

#### Keywords

head, card, keys, kbd, data-lit, cr-reveal-lit, reveal, onStep, step counter, highlight, runtime parts

#### Captions

- How does a line know when to light up?
- It says so: data-lit lists its steps, and the part it builds lists the same ones.
- And the heading, the card, the keys?
- Runtime parts. Every deck gets them, and onStep has been counting the steps the whole time.

#### Reading

[
  {"type": "text", "text": "A code listing sits beside the preview it builds. head draws a kicker, title and lede; card draws a label, title and body; keys draws key caps. All three come from the runtime. Each code line and the preview part it builds share a data-lit list, so each step lights one line and its part together: step 1 the heading, step 2 the card, step 3 the keys. Step 4 lights reveal's onStep, which has updated the step counter on every step."},
  {"type": "code", "text": "part(\"1\", head(\"Kicker\", \"A title\", \"A lede\")),\npart(\"2\", card(\"Label\", \"A card\", body)),\npart(\"3\", keys(\"Shift\", \"→\")),\n// part(s, …) = a div with data-lit = s\nreveal(el, 4, {\n  onStep: s => (count.textContent = `step ${s} of 4`),\n});"}
]

#### Visualization

slide-type: diagram
narrative-pattern: transformation
techniques: code-listing, illustration
composition: juxtaposed
animation: progressive-reveal
devices: highlight, annotation
