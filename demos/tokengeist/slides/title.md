### A close match can hide the source {#title}

#### Notes

illustrative

#### Summary

An agent's answer can sit far from the earlier turns that supplied its facts, so attribution must trace back past later restatements.

#### Keywords

Tokengeist, MTCA, agentic conversation, provenance, provenance collapse, source tracing

#### Captions

- Picture one agent answer after a long run of tool calls. If you had to audit it, which earlier turn would you open first?
- Probably the closest match. But later turns can absorb earlier facts, so the direct signal to the real source can fade. We'll trace past those echoes.

#### Reading

[
  {"type":"text","text":"Local interpretation of Tokengeist by Jessica Tang, Shraddha Barke and Sharad Agarwal, arXiv:2607.22610v2. Synthetic transcript, not model output."},
  {"type":"text","text":"Still image, read right to left: the T6 agent answer, \"Build 42 is within budget.\", is drawn as an isolated ghost labelled sources unknown. A wavy signal runs backward from it through five earlier turns, T5 assistant, T4 user, T3 tool, T2 assistant and T1 user. Each earlier turn is fainter than the one after it, and the signal weakens as it goes. Caption: the direct signal can fade behind later turns; which earlier turns supplied the facts? The fading is an illustration, not a measured attribution score."}
]

#### Visualization

slide-type: title
techniques: illustration
composition: single
animation: progressive-reveal

#### Bibliography

- ref: tokengeist-v2
  role: supporting
  locator: section 3.2
  claim: Multi-turn attribution asks which earlier turns a target span in an agentic conversation depends on.
  display: footer
- ref: tokengeist-v2
  role: supporting
  locator: section 4.1
  claim: In provenance collapse, the true exogenous source can receive low attribution because an intermediate turn already incorporated its content.
  note: PDF page 4. The fading signal is an illustration of this failure mode, not a measurement.

#### Evidence

docs: references/tokengeist-v2.json

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 9e3f8af2278a
rubric: 3
ranked: 2026-12-23
why: The synthetic transcript label and paper citation establish the opening illustration’s status. The ghost and fading trail are recognizable, but repeated questions compete and the blank cards do not distinguish echo from source.
fix: Use direct annotation under ‘Trace past the echo to find the source’: mark the latest restatement and carry a matching phrase back to the turn that supplied it.
