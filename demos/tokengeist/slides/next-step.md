### The trace finds the receipt that refutes it {#next-step}

#### Notes

illustrative

#### Summary

In an original synthetic scene, a held-fixed pointer leads from a drifted 21-minute claim through T5 to T3's tool record of 12 minutes; reading that record, not the path, refutes the claim.

#### Keywords

hallucination, audit, provenance, verification, causal limitation

#### Captions

- Suppose a trace takes us to a tool result, but the result disagrees with the answer.
- That's useful. A lead that exposes a mistake has done its job; the pointer was never a certificate of truth.

#### Steps

- A trace thread runs from the 21-minute claim through T5; the lens lands on T3's receipt row reading 12 minutes.
- The claim's 21 is struck and a REFUTED stamp reads record 12 ≠ claim 21.

#### Reading

[
  {"type":"text","text":"Original synthetic example: the answer drifts to 21 minutes while its provenance path is assumed to stay T6 → T5 → T3. Following it opens T3's tool record, which says 12 minutes and refutes the claim. No attribution model was run; the scene does not predict how a scorer would behave on the revised text."},
  {"type":"text","text":"The paper’s results are from text-only English agentic traces. Gold graphs are an annotation standard, not direct access to the generator’s causal process. Results may change with the scorer, input distribution, or depth and compute budget."}
]

#### Visualization

slide-type: diagram
techniques: illustration, flow-diagram, custom:inspection-spotlight
composition: sequential
animation: staged-transition

#### Bibliography

- ref: tokengeist-v2
  role: counterpoint
  claim: Attribution can help localize where an error entered but does not verify the truth or safety of the output.
  locator: appendix F
  note: Figure 16 and the Impact Statement on PDF page 10 bound the interpretation.
  display: footer

#### Evidence

docs: references/tokengeist-v2.json

#### Rank

total: 100
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 3
fingerprint: 65dcf346717a
rubric: 3
ranked: 2026-12-21
why: The assumed trace points to the tool receipt; the held magnifier and refutation stamp show that reading the record, not tracing alone, refutes the synthetic claim.
