# Inside the token factory

### Inside the token factory {#title}

#### Summary

Follow a token through ONNX Runtime's WebGPU execution path and see where to spend precision, reuse memory, and specialize for the shape of the work.

#### Keywords

ONNX Runtime, WebGPU, inference, prompt, token, overview

#### Captions

- When you hit Send, the GPU has to read the prompt before it can generate the first token. Then it repeats the decoding step until the answer is done.
- Six changes went after different costs inside that journey. The diagrams are schematic; the numbers come from the individual pull requests.

#### Reading

deck

#### Visualization

slide-type: title
techniques: illustration
composition: single
animation: progressive-reveal

#### Rank

total: 72.7
scores: thesis 2, arc 3, focus 2, encoding 2, evidence 2, voice 3, memorability 1
fingerprint: 1e2dc2b10424
rubric: 3
ranked: 2026-12-23
why: Boringness 2: the 'token factory' is a generic chip outline with two boxes and a loop arrow, the heading is a label, and the chip border runs through the PROMPT and TOKENS labels.
fix: Visual-language concrete metaphor: a factory floor on the die with prompt tokens passing once through a wide PREFILL press and a DECODE stamp ejecting one token per round; title 'Read the prompt once, then stamp tokens in rounds.'

### Long prompts need wider sums {#prefill-precision}

#### Summary

In the shared-memory paged prefill path, FP32 accumulation protects accuracy on long contexts. Sharing a row across threads makes space for wider values on Apple GPUs.

#### Keywords

paged attention, prefill, KV cache, FP16, FP32, RMS, show evidence

#### Captions

- Prefill sets up the context the model will use for each later word. Small rounding errors there have many chances to add up.
- The reference uses double precision. The aim here is to keep the cheaper GPU computation close to that answer even on a long prompt.

#### Steps

- Spot the register tradeoff: instead of fitting a full wide row in one thread, divide it between neighbors.
- Look for the qualifier in the source: the new accumulation is more accurate in the reported cases, but one RTX 5080 shape takes longer.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: bar-chart, custom:split-accumulator
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 038f0e58457f
rubric: 3
ranked: 2026-12-21
why: The accumulator trace divides the row between peers before the error comparison; the proof uses a separate focus.
fix: Integrate the measuring-tray split as a direct annotation on the error bars in 'Long prompts need wider sums.'

### Read the KV cache once for the group {#decode-attention}

#### Summary

An eligible Apple decode kernel reuses keys and values across query heads and new tokens, instead of loading the same cached data for each query.

#### Keywords

paged decode, grouped query attention, keys and values, subgroup matrices, show evidence

#### Captions

- Once the prompt has been read, the long context is still there every time you need another token.
- A long prompt has more cached data to revisit. At four thousand prompt tokens, the faster attention call did not always translate into faster generation.

#### Steps

- Instead of separate trips back to the cache, hand each related query the same tile.
- This is a whole-model decode result, not the speedup of an individual attention call.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: bar-chart, custom:cache-read-fanout
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 11e5eee0fc40
rubric: 3
ranked: 2026-12-21
why: One route reaches the shared tile before it fans out to three queries; the reported 32K row does not state the run count.
fix: Hold the shared tile close to the throughput comparison as a direct annotation in 'Read the KV cache once for the group.'

### The exported default now opens the chunking gate {#chunked-default}

#### Summary

The exported GatedDeltaNet default now takes the chunked Apple route when the call is eligible; an explicit opt-out and workspace guard preserve fallback paths.

#### Keywords

GatedDeltaNet, routing, prefill, chunking, first token, show evidence

#### Captions

- A fast kernel does not help if the exported model never reaches it. Here the mismatch was in the route choice, not the weights.
- Notice which stopwatch changes: waiting for the first token gets shorter. Once decoding starts, this change does not make it faster.

#### Steps

- The default now allows chunking on eligible calls, while the implementation still checks whether the work fits.
- Compare time to first token within this PR only. Later kernel work starts from a different baseline.

#### Reading

deck

#### Visualization

slide-type: diagram
techniques: custom:token-belt
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: aa1c38a2f174
rubric: 3
ranked: 2026-12-21
why: Work reaches the gate before the chunked route lights, and the fallback remains visible while the measured result appears separately.
fix: Add a predict-reveal showing the workspace exception under 'Open the batch lane without closing the fallback.'

### Fixed vectors cut the time spent scanning {#chunk-scan}

#### Summary

Fixed-size vector state and a shared row layout cut time inside the Apple chunk scan without changing its reported CPU-reference error.

#### Keywords

GatedDeltaNet, ChunkScan, vector registers, vec4, show evidence

#### Captions

- The route is open now. Next look inside the most expensive stage, where the shader carries state from one chunk to the next.
- A big gain inside the scan makes a smaller dent in the full model. Both are useful numbers, but they answer different questions.

#### Steps

- Fixed loop bounds let the shader address the vector pieces directly instead of looking them up through an index.
- The PR measures the scan and the containing operation separately, then reports first-token latency with both builds already using the new route.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contextualization
techniques: bar-chart, custom:register-bank
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 09b66c548f73
rubric: 3
ranked: 2026-12-21
why: The indexed row and the fixed racks read clearly; the two separate timing scales still require attention.
fix: Stage the two timings as small multiples with one takeaway each in 'Fixed vectors cut the time spent scanning.'

### TopK dispatches fell. Decode barely moved. {#draft-topk}

#### Summary

Workgroups shortlist candidates locally and merge them instead of sorting the full vocabulary. On Apple M5 Max, the PR reports 173 → 2 dispatches and 5,194 → 79 μs for FP32 TopK on 7 × 248,320 logits (K = 16), but decode throughput only rose from 13.49 to 13.65 tok/s at 32,768 prompt tokens (five runs, unchanged draft acceptance). These are separate measurements, not user latency.

#### Keywords

speculative decoding, DFlash2, TopK, workgroup memory, dispatches, decode throughput, show evidence

#### Captions

- We just looked at time spent inside a scan. If the draft model only needs its best candidates, why sort the whole vocabulary?
- It doesn't have to. Workgroups pick local winners and merge only those shortlists. In this benchmark, TopK went from 173 GPU dispatches to two.
- Is the output any faster after cutting that many dispatches?
- Only slightly in this run: decode went from 13.49 to 13.65 tokens per second on M5 Max at a 32K prompt, with the same draft acceptance.

#### Steps

- The full sort's 173 dispatch marks collapse in place to two while four example workgroups send their shortlists to one merge.
- A separate zero-based decode panel appears below the two remaining marks: 13.49 and 13.65 tokens per second end almost together. Its scale and run are separate from the dispatch count and the node time.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: unit-chart, bar-chart, tree-diagram
composition: custom:collapse-then-separate-baseline
animation: staged-transition, progressive-reveal
devices: direct-labels, evidence-drill

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: dc17b679d93c
rubric: 3
ranked: 2026-12-23
why: The wall of 173 marks collapses to two, then zero-based decode bars expose a modest change and the slide separates the benchmarks. The held frame retains ghost marks under ‘one mark = one GPU dispatch’, and the kernel-time number competes with the decode result.
fix: Use a contrast reveal under ‘TopK fell from 173 dispatches to two, but decode barely sped up’: label the ghosts ‘before’ and give the decode bars priority at the last click.

### Eight rows can share one weight read {#int4-verification}

#### Summary

The target model verifies several positions per round. A small-row INT4 kernel shares each weight block across the batch and nearly doubles the reported decode throughput at 32K.

#### Keywords

speculative decoding, verification, MatMulNBits, INT4, DFlash2, show evidence

#### Captions

- The draft was only a proposal. The bigger target model still has to verify several positions, creating a shape between one row and a large batch.
- This time the gain survives outside the kernel. A shorter trip through verification shows up in the rate the answer appears.

#### Steps

- Fit the tile to the tiny batch and share its weights, rather than doing the equivalent of buying each row its own copy.
- The before and after numbers are paired inside this PR, not with the decode numbers from the earlier attention change.

#### Reading

deck

#### Visualization

slide-type: diagram
techniques: custom:weight-broadcast
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 80.3
scores: thesis 3, arc 2, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 43458fd82eb0
rubric: 3
ranked: 2026-12-23
why: Eight dashed reads versus one solid fan-out makes reuse concrete, with workload and run counts present. Both routes are already present at step zero; the kernel reveal moves the emphasis outline more than it changes the routing story.
fix: Use object constancy under ‘One INT4 weight read feeds eight verification rows’: keep the eight endpoints fixed while separate reads consolidate into one shared feed, then reveal throughput.

### Time the prompt and the stream as two different waits {#finale}

#### Summary

The prompt crosses prefill once to the first token; decode repeats for every later token. Time each wait separately, diagnose accuracy and kernel work at their own stations, then remeasure the chosen wait on the same workload.

#### Keywords

prefill, first token, decode cadence, throughput, diagnosis, baselines

#### Captions

- Where would you start if an answer takes too long to appear?
- Split it into two waits. The prompt passes the prefill stations once; wider sums there fix accuracy, not necessarily latency, while chunking and fixed vectors change how the prompt runs.
- And if the first token arrives, but the rest trickle out?
- That's the loop: every later token passes the decode stations again. TopK showed a faster kernel can leave tokens per second nearly unchanged, so remeasure the stream itself.
- Pick the wait you want to fix and run the same workload again. Each PR has its own baseline; their gains don't add up.

#### Steps

- The prompt rides once through the prefill stations to the first token. The accuracy station fixes error, not necessarily latency.
- Later tokens roll through the decode stations on the repeating loop. Each pull request has its own baseline.
- The same prompt runs the line again: pick one wait and remeasure it on the same workload.

#### Reading

deck

#### Visualization

slide-type: diagram
techniques: custom:token-conveyor
composition: single
animation: custom:workpiece-travel
devices: direct-labels
continuity: Echoes the title's prefill-then-repeat factory; each pull request is a station on the belt segment it changes.

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: 37064da300e0
rubric: 3
ranked: 2026-12-23
why: The first-token gate divides one bracketed prefill pass from a returning decode belt; three moving steps layer metrics and same-workload advice. Token labels are not measurements, but the frame makes factual PR-to-station mappings: IDs identify the changes, and only the narration explains why their baselines and gains cannot be combined. Six placards compete with the final advice.
fix: Use progressive disclosure under ‘Measure first-token delay and decode throughput on the same workload’: fade PR placards after the recap and keep the baseline caveat with the two metrics.
