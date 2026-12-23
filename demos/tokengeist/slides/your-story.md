### Cut weak branches. Stop at the hop limit. {#your-story}

#### Summary

Band header (story): With the scorer fixed, the depth limit and the relative cutoff decide which earlier turns a backward trace reaches.

#### Keywords

depth limit, relative cutoff, alpha, backward traversal, recursion, pruning

#### Captions

- If an earlier user message is missing from the trace, does that mean the scorer found nothing there?
- Not necessarily. The trace might have discarded the route to that message, or exhausted its hop budget before the scorer even had a chance to look.

#### Steps

- Keep branches at or above alpha times the local strongest score.
- At the hop limit the train stops; earlier turns are not visited.

#### Reading

[
  {"type":"text","text":"Rail-map analogy, read right to left; no measured values. The line starts at the claim, the target span. At the first assistant turn a switch splits the track. The strongest branch continues along the main line. A second branch is kept because its score is at least alpha times that turn's strongest, and it ends at a user turn, an origin where recursion stops. A third, weaker branch is pruned."},
  {"type":"text","text":"Rule 1, relative cutoff alpha: at each turn, keep a branch only if its score is at least alpha times that turn's strongest. Rule 2, depth limit d_max: after d_max hops back the trail ends, even if earlier turns remain; those turns are shown faded and not visited."}
]

#### Visualization

slide-type: header
techniques: flow-diagram, custom:rail-map
composition: single
animation: progressive-reveal

#### Bibliography

- ref: tokengeist-v2
  role: methodology
  claim: Recursion stops at an exogenous user or system turn or once the maximum depth d_max is reached.
  locator: section 4.1
  note: PDF page 4; exogenous roles are defined in section 3.
  element: cr-your-story-depth
  display: inline
- ref: tokengeist-v2
  role: methodology
  claim: Relative-threshold extraction keeps an edge only if its score is at least α times the node's strongest parent edge.
  locator: section 4.2
  note: PDF page 4, Equation 3. The rail map and train are an original analogy without scores.
  element: cr-your-story-cutoff
  display: inline

#### Evidence

docs: references/tokengeist-v2.json

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 7a4e92dab417
rubric: 3
ranked: 2026-12-23
why: Step 1 splits attention between branch endpoints and threshold labels; the stopped locomotive is distinctive but small relative to competing marks in the final frame.
fix: Progressive reveal: spotlight the pruned spur, then enlarge the locomotive and barrier for the payoff. Action title: “Cut weak routes before the hop limit stops the trace.”
