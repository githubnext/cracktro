### A restatement is not the source {#first-idea}

#### Notes

illustrative

#### Summary

A flat pass can find a useful restatement without recovering the earlier events that support it.

#### Keywords

provenance collapse, tool invocation, dependency graph

#### Captions

- If you can find an earlier answer that sounds the same, have you explained where the answer came from?
- Not yet. Ask where that earlier answer got its facts. The trail splits when those facts entered independently.

#### Steps

- Flat tracing stops at the assistant restatement.
- Recursive tracing reaches the tool result, budget cap, and user-supplied build ID.

#### Reading

[
  {"type":"text","text":"Synthetic transcript in chronological order: T1 User asks about build 42. T2 Assistant calls the build lookup. T3 Tool returns 12 minutes. T4 User says the cap is 15 minutes. T5 Assistant combines runtime and cap. T6 Assistant says the build is within budget."},
  {"type":"text","text":"The flat pass follows T6 → T5 and stops. Recursion also follows T5 → T4 (cap) and T5 → T3 → T2 → T1 (measurement, lookup, lookup argument). T3 → T2 is a recorded call/result association, not a model score."}
]

#### Visualization

slide-type: concept
analytical-intent: flow
narrative-pattern: contrast
techniques: network-graph
composition: sequential
animation: progressive-reveal

#### Bibliography

- ref: tokengeist-v2
  role: design-inspiration
  claim: The paper's airline example motivates the distinction between local relevance and the source path.
  locator: figure 1
  note: PDF p. 2; see also Appendix E and Figures 14–15. The build conversation and scores are original and synthetic.
  display: footer

#### Evidence

code: deck/deck/trace-model.js
docs: references/tokengeist-v2.json

#### Rank

total: 90.9
scores: thesis 3, arc 3, focus 3, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: a100f39dcba4
rubric: 3
ranked: 2026-12-21
why: The dashed literal restatement and staged backward trace make the distinction legible. The node-link graph is conventional, but the restatement is clearly differentiated.
