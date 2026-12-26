---
name: cracktro-refresh-token-mask
description: Recompute the measured data on the cracktro "Token mask" slides and update deck.js.
---

## Workflows mined

Workflow file | Repo | Role in the slide's flow | Signal mined
---|---|---|---
`demos/llguidance/replay.py` (not Actions) | `$REPO` | Probe the matcher | Enabled IDs, validation, acceptance
`docs/optimizations.md` (not Actions) | guidance-ai/llguidance | Check cost separately | Published MaskBench categories

## 1. Slide

Use `deck/<id>.js` (`.ll-` styles): `measured-replay`, `utf8-split`, `complement-probe`,
`same-lexer-different-mask`, `canonical-mask`, `maskbench`, `mask-tail`. Match `rows`,
`evidence.lines`, notes and the corresponding `deck.js` drawings to §4.

## 2. Window & snapshot

Data delivery: snapshot. The replay and published bins must stay fixed for comparisons.
Replay and source inspection: 2026-12-23. MaskBench run date unknown; label the source
snapshot, not a collection date. Refresh only on an explicit wheel, fixture or source change.

## 3. Sources

Read [replay.py](../replay.py) and the [pinned upstream tree](https://github.com/guidance-ai/llguidance/tree/59008fe59404acbe2f36a5bb95b491d0f623f31f).
`README.md:78–82` states the goal. `docs/optimizations.md:75–106` explains indexed
derivatives and speculative Earley rows. `parser/src/earley/regexvec.rs:407–445,1077`
checks containment in prefixes of an eligible residual and derives by byte.
`parser/src/tokenparser.rs:504–532` can return a singleton before trie traversal.
`docs/syntax.md:246–260` warns that negation can admit invalid UTF-8.

## 4. Queries

From the repository root in an isolated Python environment (tested on CPython 3.9.6):

```sh
python -m pip install 'llguidance==1.3.0'
python -B -c 'import importlib.metadata as m; assert __debug__ and m.version("llguidance") == "1.3.0"'
python -B demos/llguidance/replay.py
rev=59008fe59404acbe2f36a5bb95b491d0f623f31f
curl -fsSL "https://raw.githubusercontent.com/guidance-ai/llguidance/$rev/docs/optimizations.md" | sed -n '179,198p'
```

**SYNTHETIC inputs, observed outputs.** No model or network during replay. For both
`slices=[]` and `None`, read probes `3`, `,4`, `]`, `3,4]`, `,]`, `]0` in that order.
Check all 261 IDs against the independent list prefix regex, EOS separately.

Prefix | Six bits | Set bits | Accepting
---|---|---|---
`[12` | `111100` | 14 | no
`[12,` | `100100` | 11 | no
`[12]` | `000000` | 1 (EOS 260) | yes

- Add ID 261 `]]`. With `no_forcing`, depth 1/2/3/16 after `x` gives bit 0/1/1/1.
  At `[[x`, validation accepts 261 in both modes. Default fast-forward `[93,93]`
  gives mask `{93}`; disabling forcing gives `{93,261}`.
- `/[α-ω]/` starts with CE or CF; CE admits B1–BF and CF admits 80–89 (hex).
  Both settings match all IDs at every enumerated prefix. For 61/80/CE, raw
  complement gives `111`, intersecting with `/(?s:.*)/` gives `001`. Raw `61 80`
  can end; restricted CE cannot end until completed, e.g. CE B1.

**Published, not rerun.** Around two million masks, `docs/optimizations.md:179–198`:

Density / slicing | Masks % | Time % | Mean µs/mask
---|---:|---:|---:
0–2% off | 44.6 | 20.7 | 28
2–85% off | 1.1 | 11.0 | 576
85%+ off | 0.5 | 13.0 | 1577
85%+ applied | 53.8 | 55.0 | 61
Overall | 100 | 100 | 60

Here “off” means not applied, not necessarily disabled. Combine only the middle
two rows: approximately 1.6% of masks and 24.0% of mask time, using rounded shares.

## 5. Update steps

Update the snapshot label, source links, evidence, drawings (including `costBars`),
notes, captions, this baseline and the ledger together. Keep toy inputs labelled.
Recheck the host refresh index and content-rule exceptions if present.

## 6. Validation

Require all assertions and source rows to match. Run `node --check demos/llguidance/deck.js`
and `node skills/cracktro/story/check.mjs --no-rank --deck demos/llguidance demos/llguidance/refresh/token-mask.md`.
Capture each changed view in preview; verify prefix switches, bit order, EOS, and
count vs time labels against §4. Check the arithmetic below.

## 7. Pitfalls

The wheel is not a build of the pinned tree. Agreement on these fixtures neither
proves slice use nor covers every grammar. A failed slice certificate leaves tokens
to check. The README's under-50-µs summary is not the table's 60-µs mean. Different
bins are not paired trials: no speedup, latency percentile or model timing follows.

## Lean

Check `deck/mask-tail.js` combined row in tenths of a percentage point, not raw counts:

```sh
lean --stdin <<'LEAN'
-- intent: Add disjoint displayed mask shares. code: deck/mask-tail.js:16–28
theorem maskShare : (11 + 5 : Nat) = 16 := by decide
-- intent: Add the same groups' time shares. code: deck/mask-tail.js:16–28
theorem timeShare : (110 + 130 : Nat) = 240 := by decide
LEAN
```

## Story

```json story
{
  "id":"measured-replay","status":"measured","workflows":["token-mask"],
  "intent":{
    "source":"inferred","provenance":["Upstream README.md:78–82 and tokenparser.rs:504–532 (§3)","replay.py, ByteVocabulary"],
    "problem":"A token can cross lexemes or overshoot a valid ending. A first-byte test misses both cases.",
    "outcome":"Predict which complete IDs the sampler can choose at this prefix.",
    "mechanism":"Probe token bytes against indexed lexer residuals and Earley context, accounting for forced encodings.",
    "beneficiaries":"Regex and automata practitioners implementing constrained decoding.",
    "success":["Explain a rejected extension and a hidden valid encoding (implicit).","Separate mask frequency from time share (implicit)."],
    "questions":["Does the whole token leave a completion?","Can validation and sampling disagree?","Where does mask time go?"],"evolution":[]
  },
  "evidence":[
    {"id":"list","level":"mechanism","claim":"Both slice settings match the oracle for every ID.","value":"111100 / 100100 / 000000; totals 14 / 11 / 1","source":"§4 replay.py list loop","window":"1.3.0, three prefixes","snapshot":"2026-12-23","uncertainty":"Synthetic byte encoder."},
    {"id":"force","level":"mechanism","claim":"A validated double close is absent from the default mask.","value":"{93} vs {93,261}","source":"§4 replay.py NestedVocabulary","window":"1.3.0 at [[x","snapshot":"2026-12-23","uncertainty":"Encoder emits individual bytes."},
    {"id":"alphabet","level":"mechanism","claim":"Byte complement admits an invalid UTF-8 witness.","value":"111 vs 001","source":"§4 replay.py byte_mask","window":"1.3.0, probes 61/80/CE","snapshot":"2026-12-23","uncertainty":"Specific negated expression."},
    {"id":"cost","level":"context","claim":"Dense unsliced masks account for disproportionate mask time.","value":"0.5% of masks; 13.0% of time","source":"§4 docs/optimizations.md:189","window":"Published MaskBench sample, run date unknown","snapshot":"2026-12-23","uncertainty":"Rounded, unpaired categories."}
  ],
  "narrative":{"patterns":["discovery","trade-off"],"structure":"reversal","techniques":["juxtaposition","callback"],
    "thesis":"A viable byte continuation and an enabled sampling ID answer different questions.",
    "beats":[
      {"assertion":"The closing bracket survives; the same bracket followed by zero does not.","evidence":["list"],"visual":"Hold the prefix fixed and compare adjacent candidates."},
      {"assertion":"An empty projection can hide EOS.","evidence":["list"],"visual":"Reveal the full set at [12]."},
      {"assertion":"A valid token can lose its bit under forcing.","evidence":["force"],"visual":"Keep [[x fixed and switch encoding policy."},
      {"assertion":"A rare dense category occupies a visible share of compute time.","evidence":["cost"],"visual":"Align count and time shares."}],
    "limits":["Synthetic probes are not a benchmark.","Published categories do not isolate the effect of slicing."]},
  "spatial":{"candidate":false,"reason":"Keep ID positions aligned for exact bit comparison."},
  "visualization":{
    "takeaway":"At '[12]' the six probes are all zero, but ID 260 is enabled. Agreement between settings covers the whole mask, not just those probes.",
    "audience":"Regex and automata experts who know quotients but may not know how LLGuidance handles EOS and forced encodings.",
    "data":"Three synthetic list prefixes, two slice settings and 261 IDs per mask. Show enabled positions, counts, differences, six named probes and EOS separately.",
    "intent":["comparison"],"patterns":["contrast"],
    "engines":{"considered":["matrix","sets"],"reason":"Keep the full mask in token ID order. Aligned bit strips reveal the EOS position that overlap counts and reordered rows would hide."},
    "inventory":"First gallery build: all 40 slides classified. Of 39 content slides, 34 use transition diagrams, two use simulations and two use bars. Only measured-replay overlays masks."
  },
  "concepts":[
    {"stars":5,"name":"Probe strips","metaphor":"none","mechanics":"Align candidate columns; expose all IDs on selection.","selected":true,"rationale":"Unlike a path trace, this keeps every candidate and the omitted EOS inspectable.","scores":{"intent":3,"mapping":3,"evidence":3,"surprise":2,"comprehension":3,"originality":1,"feasibility":3},
      "visual":{"techniques":["custom:bit-mask-overlay"],"composition":"sequential","animation":"progressive-reveal","scores":{"perception":2,"accuracy":3,"memorability":3,"accessibility":2,"originality":3,"performance":3}}},
    {"stars":7,"name":"Branch trace","metaphor":"rail junction","mechanics":"Follow shared bytes until paths diverge.","scores":{"intent":2,"mapping":3,"evidence":2,"surprise":2,"comprehension":2,"originality":2,"feasibility":2},
      "visual":{"techniques":["custom:transition-diagram"],"composition":"single","animation":"staged-transition","scores":{"perception":3,"accuracy":2,"memorability":2,"accessibility":2,"originality":1,"performance":3}}},
    {"stars":9,"name":"Two admissions","metaphor":"passport control","mechanics":"Stamp validation and sampling separately.","scores":{"intent":2,"mapping":2,"evidence":2,"surprise":3,"comprehension":2,"originality":2,"feasibility":2},
      "visual":{"techniques":["custom:paired-stamps"],"composition":"juxtaposed","animation":"progressive-reveal","scores":{"perception":2,"accuracy":2,"memorability":3,"accessibility":2,"originality":2,"performance":2}}}
  ],
  "metaphor":{"world":"none"},"layout":"custom: prefix-indexed bit strips","interaction":"Select a prefix to inspect enabled IDs.","band":{"id":"measured","role":"Test the whole-token prediction before challenging it with forcing."},
  "review":{
    "stage":"slide","reviewer":"editor",
    "scores":{"intent":3,"mechanism":3,"grounding":2,"significance":3,"metaphor":2,"delight":3,"visual":2,"originality":2,"honesty":3,"coherence":3},
    "notes":"Reviewed ten light frames: 16, 17 (00–03), 19, 21, 23, 35 and 36. Labels read cleanly on the light skin; dark mode, motion timing and alternate control states were not captured here. Audience fit and silent read: the lone mark beside 000000 and the two 93s spanning the same bytes as 261 make the reversal visible without a click. Captions explain the malformed suffix for 61 and distinguish viability from acceptance. Simulation: slide 21 labels its model; the control code tests remaining closes without mutation and consumes two only on success. The fixed stacks compare depths one and two, not a live matcher trace. Data delivery: bundled snapshots. Reran replay.py on 1.3.0 and checked the pinned MaskBench table, not a new benchmark. The fixtures isolate boundary cases, not typical traffic. The Greek ranges are checked in §4 but lack their own ledger entry. No deck.json; judged coherence against band.role, from whole-token prediction to the forcing exception.",
    "tests":{
      "removal":"Pass without a metaphor: validate_tokens accepts 261 at '[[x' while the default next-ID set is {93}.",
      "substitution":"Keep the literal overlay. A branch trace explains ]0 but loses the full-mask comparison; paired stamps fit validation versus sampling, not the two slice settings.",
      "causality":"Pass. Equal masks do not establish slice use. The unpaired MaskBench categories show time share, not speedup or model latency.",
      "diversity":"The overlay breaks the run of transition diagrams. Keep the adjacent cost charts to follow the same two unsliced groups from frequency to time, but flag the missing continuity annotation and deck-wide diagram repetition.",
      "encoding":"ID position plus explicit totals and EOS resolve the tiny marks. Selection magnifies six probes, not every ID as the concept suggests. The four UTF-8 steps emphasize start, CE, CF and completed α on a fixed hex axis. MaskBench separates zero-based frequency and mean scales; no within-bin spread is published. The tail uses one zero-based percent scale, but 2–85% changes from orange to blue. Keep the density labels explicit."
    }
  },
  "reconsider":["The oracle and matcher diverge.","The encoder or forcing path changes.","The benchmark revises its categories or workload."]
}
```
