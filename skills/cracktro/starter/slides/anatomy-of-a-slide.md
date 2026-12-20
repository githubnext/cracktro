### Every slide is two halves, changed together {#anatomy-of-a-slide}

#### Summary

Every slide is one deck/<id>.js file that draws it and one slides/<id>.md file that search, captions and voice read; reword both in one commit and keep the id so links still land.

#### Keywords

slide object, slide file, stable id, share link, rename, heading, group, notes, keywords, captions, slide list

#### Captions

- So when the agent edits a slide, what does it actually touch?
- Two halves: code that draws what you see, and words that search, captions and the voice read back.
- And when the title changes?
- Both halves move in one commit and the id stays put, so old links still land. That's how this slide lost its old name.

#### Reading

[
  {"type": "text", "text": "Every slide has two halves that share one id. The deck/anatomy-of-a-slide.js file draws it: its build returns the slide object, where group picks its band, el renders the stage, notes feed the speaker notes (N) and onNext walks its steps. The slides/anatomy-of-a-slide.md file describes it: its Heading matches the rendered heading, Summary and Keywords feed search (/), and Captions feed closed captions (C) and the voice (V). This slide was renamed from \"Anatomy of a slide\": both halves changed in one commit and the id stayed, so #anatomy-of-a-slide still opens it."},
  {"type": "code", "text": "return {\n  id: \"anatomy-of-a-slide\",\n  group: \"build\",\n  notes: \"What: … Why: … When: …\",\n  el: h(\"section\", …, h(\"h2\", {},\n    \"Every slide is two halves, changed together\")),\n  onNext() {…}, onPrev() {…},\n};"},
  {"type": "code", "text": "### Every slide is two halves, changed together {#anatomy-of-a-slide}\n\n#### Summary\n\nOne sentence: the takeaway.\n\n#### Keywords\n\nslide object, stable id, rename\n\n#### Captions\n\n- What does it touch?"}
]

#### Visualization

slide-type: diagram
narrative-pattern: transformation
techniques: code-listing, illustration
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: highlight, annotation

#### Rank

total: 87.7
scores: thesis 3, arc 3, focus 2, encoding 2, evidence -, voice 3, memorability 3
fingerprint: 4c5f65ac458f
rubric: 1
ranked: 2026-12-08
fix: slide-patterns.md before/after archetype with visual-language.md linking lines: trim both code panes to the lines that change and draw one connector per pair; title "Rename a slide in one commit and its links still land"
