---
keywords: paper trial, reader study, intervention, next operation, replay, ledger
---

# One intervention: can readers name the next operation?

This is a **one-slide diagnostic**, not a learning study or ten full talks.
The [corpus](corpus.md) separates live discovery from proposed explorations.
The worked slide tests the mechanism of Vaswani et al. v7 §3.2.1, not the
paper's training results. Audience: programmers familiar with vectors and
probability. Question: when the scores shrink, must the output shrink too?

## Evidence and dispatch

An independent assessment child received only the paper section and audience,
not the slide or arc. A separate discovery child traced the PDF to Tensor2Tensor.
A third child authored both controlled conditions in the same isolated file
scope. The coordinator sent four fresh browser children per condition, two
at a time. Shared-checkout fallback, general-purpose children, inherited
model/settings, no cross-condition session reuse. No author graded their own
slide. The coordinator administered the same withheld questions after visits.
The wider research → synthesis → competing stories → serial merge ordering
is covered by [host-contract tests](coordinate.test.mjs), not claimed as a
live production run across the corpus.

| Slide | Claim and provenance | Check |
|---|---|---|
| `attention` | C1/E1: [reported equation](fixture/references/vaswani.json), [use, locator and Reading](fixture/slides.md). E2: [synthetic experiment](fixture/deck/attention.js), one query, two unmasked keys, dimension 16, scalar values 2 and 10. | Scores 6 and 2. B's weight is `1/(1+exp(4/divisor))`; output `2+8*weight`. Raw divisor 1 → 2.144; scaled divisor 4 → 4.152. Swapping values reverses the direction. |

## Trial ledger

Fixed task: before acting, decide whether the accessible button name alone
describes how to change the score scale. Then predict the effect and use a
scripted click to observe it. Fresh Chrome contexts, 1280×720, reduced motion,
rendered accessibility snapshots only. The brief named the replay file but
required a first-frame judgment before replay; file names and variant URL
weren't masked. No source or bank in tester briefs. One comparison, no
stochastic input. Keep the cue if more readers identify the operation,
the formula and keyboard path survive and posttest scores do not decrease.

| Condition | Name explains action | Assisted replay reaches 4.152 | Unaided comprehension | Prediction/reasoning | Novel transfer |
|---|---:|---:|---:|---:|---:|
| A: “Switch” | 0/4 | 4/4 | 12/12 | 12/12 | 12/12 |
| B: name divisor and reverse action; ask for prediction before revealing result | 4/4 | 4/4 | 12/12 | 12/12 | 12/12 |

All four baseline readers inferred the operation from context, not the
button. The novice and researcher relied on the heading to tell which mode
was active; the explorer couldn't tell what a second click would do. Retain
B for the cue, **not** as evidence of better comprehension. The practitioner
found reversal clear. The novice and explorer still hesitated over “logits”;
the researcher initially found the two raw columns redundant. The guided
prompt did not improve already perfect posttest scores. Prior model knowledge
is a plausible explanation; the slide does not teach gradients. No human
testing, delayed retention, causal effect, rank or full-deck certification.

**Rejected alternative (negative control):** simplify by dividing by key
dimension instead of its square root. The proposed calculation gives 5.503,
not 4.152. The browser regression compares it against the rendered reference
and rejects it before audience scoring. The optimizer tests separately inject
a coverage regression despite higher usability and retain the parent.

**Retired assessment** (do not reuse for blind evaluation): the formative
exercise used equal scores and values `[2,0]`, `[0,4]` (mean `[1,2]`).
After exploration each reader answered without browser or hints. One point
per criterion: describe dot products, division by √d followed by softmax,
weighted sum; for `[0,8]` and dimension 64 without scaling identify key two,
larger gap, near-saturation/small gradients; replace 50 with 70 in `[10,20,50]`
at weights `[.2,.3,.5]`, explain unchanged weights, old sum 33, new sum 43.

## Replay from repository root

Use the [optional browser installation](../perf.md). Serve only an isolated
checkout with no private artifacts. Use `start.json` instead of either
action file to inspect just the first frame.

```sh
node skills/cracktro/bibliography.mjs check --slides skills/cracktro/paper/fixture/slides.md
node --test skills/cracktro/paper/*.test.mjs skills/cracktro/paper/fixture/*.test.mjs skills/cracktro/story/experiment.test.mjs
python3 -m http.server 8765 --bind 127.0.0.1
```

In a second terminal:

```sh
cd skills/cracktro
url=http://127.0.0.1:8765/skills/cracktro/paper/fixture/
node verify/playtest.mjs "$url" paper/fixture/baseline.json
node verify/playtest.mjs "${url}?variant=guided" paper/fixture/guided.json
```

Replay checks the interaction, not the independent responses. To repeat
the audience trial use [fresh readers and a new bank](../playtest/SKILL.md).
