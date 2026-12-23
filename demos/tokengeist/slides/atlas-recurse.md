### One pass stops at T4. Recursion reaches T1. {#atlas-recurse}

#### Summary

The paper's worked refund example replayed as three scorer calls: each recursive query asks about the turn just selected, so its window shrinks from four earlier turns to three to one while the trace walks back to the user's request.

#### Keywords

recursion, attribution prefix, role dispatch, tool result, worked example

#### Captions

- Start at the answer. The scorer reads the four earlier turns and lands on T4, which only restates the refund.
- Now T4 asks the question, so the window shrinks to three turns. The tool result scores highest.
- A tool result needs no score; it points to the call that made it. From that call, only one turn is left to read.
- A user turn is where the fact entered, so the trace stops. One flat pass would have ended at T4.

#### Steps

- Depth 1: the window shrinks to T1 through T3 and the tool result T3 is selected.
- Structural hop from the tool result to its call T2, then depth 2 reads only T1.
- The trace stops at the user turn; the three windows remain as a staircase of four, three and one turns.

#### Reading

[
  {"type":"text","text":"Figure 14, p. 31: a refund conversation. T1 (user): Refund order #A-4421 to the original card. T2 (assistant): get_order(order_id=\"A-4421\"). T3 (tool result): order A-4421, total $129.50, card VISA-7788. T4 (assistant): I will refund $129.50 to the VISA card ending 7788. T5 (assistant, target): Done. Refunded $129.50 to VISA-7788 for order A-4421."},
  {"type":"table","caption":"Figure 14, p. 31: illustrative per-turn scores at each depth","columns":["Depth","Query turn","Turns scored","Scores","Selected parent"],"rows":[["0","T5","T1–T4","0.02, 0.03, 0.32, 0.71","T4"],["1","T4","T1–T3","0.03, 0.07, 0.83","T3 (tool result)"],["Structural hop","T3","none","1.0, recorded call","T2"],["2","T2","T1","0.69","T1 (exogenous; stop)"]]},
  {"type":"text","text":"The scores are the paper's worked illustration, not measured attention values. A single flat attribution corresponds to the depth-zero call alone, whose selected parent is T4."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow
narrative-pattern: journey
techniques: flow-diagram, bar-chart
composition: superposed
animation: staged-transition
devices: annotation, direct-labels

#### Bibliography

- ref: tokengeist-v2
  role: attribution
  claim: Figure 14 works through recursive backward attribution on a refund conversation with shrinking prefixes, a structural hop and per-turn scores.
  locator: figure 14
  note: PDF page 31. Turns and scores redrawn natively.
  display: footer

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 940bde3203ef
rubric: 3
ranked: 2026-12-21
why: Exact shrinking prefix windows frame the progressively earlier queries, and the final link connects them to the worked refund source. The original crops still need magnification for fine detail.
fix: Make the final five-node path the focal mark through direct annotation.
