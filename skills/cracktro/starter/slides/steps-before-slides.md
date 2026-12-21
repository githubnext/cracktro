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
  {"type":"text","text":"Which press turns the page from step 1? On stage, use the filmstrip buttons, not the arrow keys. Reset starts the miniature slide with neither step shown. Try → three times: onNext() returns true for step 1, true for step 2 and false on the third press, which turns the page."},
  {"type":"text","text":"Reset, try → once, then choose ⌘/Alt + →. The arc jumps from step 1 to the next page without calling onNext(). The dashed frame marks the skipped step. Try the shortcut before either step or after both and compare the skipped count. The trial stops at the next page. It never changes the real deck's four presentation steps or their pips."},
  {"type":"table","caption":"Deck keys outside the controls","columns":["Keys","What happens"],"rows":[["→, Space or Enter","Runs the slide's next step (onNext returns true); with none left, turns to the next slide (onNext returns false)"],["← or Backspace","Undoes a step (onPrev); with none left to undo, turns to the previous slide"],["⌘+→ or ⌘+← (macOS), Alt+→ or Alt+← (Windows, Linux)","Changes slide at once, skipping any remaining steps"]]},
  {"type":"text","text":"Use steps for reveals and demos, one new idea per press; the skip keys mean a presenter is never stuck inside one."}
]

#### Visualization

slide-type: diagram
narrative-pattern: journey, contrast
techniques: custom:press-filmstrip, code-listing, custom:live-simulation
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
