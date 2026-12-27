### What counts as support? {#citation-software}

#### Summary

The ALCE evaluator checks a sentence against the passages it cites. Cite the exact code beside that rule and reuse the paper in the footer for the benchmark's purpose.

#### Keywords

ALCE, implementation, software, evaluation, inline citation, compute_autoais, source code

#### Captions

- Does the evaluator just count references?
- No. It checks whether the cited passages support the sentence. The inline source takes you to that check in the code.

#### Reading

[
  {"type":"text","text":"ALCE scores citation quality separately from factual correctness. Its evaluator gives a sentence no credit for support if it lacks citations or cites a document outside the supplied set. Otherwise it checks the cited passages together against the sentence. The inline citation identifies the implementation; the footer reuses the paper."},
  {"type":"code","text":"- ref: alce-code\n  role: implementation\n  locator: lines 355–376\n  display: inline\n  element: alce-evaluator"}
]

#### Visualization

slide-type: code
techniques: code-listing
composition: juxtaposed
animation: none
devices: annotation
continuity: The spatial preview shows code inspecting a cited passage.

#### Bibliography

- ref: alce-code
  role: implementation
  note: Follow the branch for missing citations before the joint support check.
  locator: lines 355–376
  claim: The evaluator checks the cited passages together against the sentence.
  display: inline
  element: alce-evaluator
- ref: alce
  role: supporting
  note: The paper distinguishes the evaluation criteria that the code implements.
  locator: page 6465
  claim: ALCE scores citation quality separately from correctness.
  display: footer
