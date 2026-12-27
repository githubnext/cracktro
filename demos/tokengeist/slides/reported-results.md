### Roots recovered, links still missing {#reported-results}

#### Summary

In the paper's selected same-scorer comparison, recursive tracing recovers many more gold sources while recovering the full edge structure remains harder.

#### Keywords

MTCABench, TauBench, Edge F1, gold leaves, Qwen, average attention

#### Captions

- Does a better trace usually get every link in the chain right?
- Look at both scores. Reaching the original turns and connecting all intermediate turns correctly are different jobs.

#### Steps

- Extend each metric from its flat result to its recursive result on a shared scale.

#### Reading

[
  {"type":"text","text":"Reported results, not a demo measurement. Table 2, v2: Qwen2.5-7B-Instruct as the attribution model, average attention applied flat versus recursively, TauBench evaluation split (n = 3,099 target spans as listed), with a mismatched generator. Values are percentages, means of three runs."},
  {"type":"table","caption":"TauBench, Table 2: Qwen with average attention","columns":["Metric","Flat (%)","Recursive (%)","Change (percentage points)"],"rows":[["Source recall","16.0","88.5","+72.5"],["Edge F1","20.6","55.0","+34.4"]]},
  {"type":"text","text":"Source recall measures how often the trace reaches annotated original sources; Edge F1 balances precision and recall over directed edges. Table 1 describes the full MTCABench collection: 685 conversations or simulations and 3,970 annotated target spans from ConFETTI and TauBench, with maximum gold depth 17. Gold graphs are model-produced and human-checked, not a causal oracle. Figure 4 distinguishes direct, chained, multi-source and hallucination cases on both corpora. Its matched-generator ticks come from a smaller subset and are not an equivalent comparison."}
]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: dumbbell
composition: sequential
animation: progressive-reveal

#### Bibliography

- ref: tokengeist-v2
  role: data-source
  claim: The plotted percentages are the Qwen average-attention pair in TauBench, not the paper's pooled headline range.
  locator: page 7, Table 2
  chart: tokengeist-table-2
  note: Table and caption cropped from the CC BY 4.0 PDF. Metric definitions in section 6.2.
  display: footer
- ref: tokengeist-v2
  role: supporting
  claim: Counts and gold labeling refer to the full benchmark; matched-generator comparisons select a smaller set.
  locator: table 1
  note: PDF page 5; gold labeling in section 5.2 and replay subset in Figure 4 and section 6.5.

#### Evidence

docs: references/tokengeist-v2.json

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: bb0e2540bc1e
rubric: 3
ranked: 2026-12-21
why: The staged branching route and large gains are distinct; matched-scorer proof uses a shared scale and clearly identifies the conceptual and reported elements. The proof plots are small.
