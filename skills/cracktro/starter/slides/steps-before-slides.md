### → asks the slide first; ⌘/Alt never asks {#steps-before-slides}

#### Summary

Every → asks the slide first: it keeps the press while it has a step to show (onNext returns true) and lets the page turn only when it answers false, while Command or Alt with an arrow never asks, so the steps left are skipped.

#### Keywords

in-slide steps, reveal, build, step pips, onNext, onPrev, return true, return false, right arrow, space, enter, backspace, left arrow, command arrow, alt arrow, skip steps

#### Captions

- When I press the right arrow, how does the deck know whether to build the next piece or turn the page?
- It asks the slide first. True means a step just ran and the press is spent; only false lets the page turn.
- And the pips at the bottom?
- They count this slide's own steps the same way, so each press lands one idea.
- What if a demo hangs halfway through a build?
- Hold Command or Alt and the deck never asks. You're on the next slide, and the step you skipped simply never runs.

#### Reading

[
  {"type":"text","text":"The stage films a slide with two steps, press by press, beside the onNext() handler that answers each press: true, true, then false, and only the third press turns the page. Then Command or Alt with the right arrow jumps from step 1 straight to the next slide, and step 2 never runs. This slide has four steps of its own, counted by the pips at the bottom of the screen."},
  {"type":"table","caption":"What each press does","columns":["Keys","What happens"],"rows":[["→, Space or Enter","Runs the slide's next step (onNext returns true); with none left, turns to the next slide (onNext returns false)"],["← or Backspace","Steps back (onPrev); at the first step, turns to the previous slide"],["⌘+→ or ⌘+← (macOS), Alt+→ or Alt+← (Windows, Linux)","Changes slide at once, skipping any remaining steps"]]},
  {"type":"text","text":"Use steps for reveals and demos, one new idea per press; the skip keys mean a presenter is never stuck inside one."}
]

#### Visualization

slide-type: diagram
narrative-pattern: journey, contrast
techniques: custom:press-filmstrip, code-listing
composition: juxtaposed, superposed
animation: progressive-reveal
devices: highlight, direct-labels, annotation

#### Rank

total: 91.2
scores: thesis 3, arc 3, focus 2, encoding 3, evidence -, voice 3, memorability 2
fingerprint: 587ff346de41
rubric: 1
ranked: 2026-12-08
why: Focus: the heading carries two claims and the onNext() panel duplicates the filmstrip's true/false labels, so at the last step the room reads both; memorability: the skip arc is clear but expected, with no surprise beyond the 'never called' stamp.
fix: slide-patterns.md Side-by-side race / strike-out: at the Peak, set the three-press → route against the one-press ⌘/Alt jump with the skipped step struck out, and dim the code to one highlighted line per press; "Three presses by the slide's rules, one press around them"
