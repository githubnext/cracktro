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

total: 80.3
scores: thesis 2, arc 3, focus 3, encoding 2, evidence 2, voice 3, memorability 2
fingerprint: 5461f50d40f8
rubric: 3
ranked: 2026-12-23
why: The title names a topic; the subtitle carries the finding. The return arrow stops short of decode and draft/verify reads as universal. The accuracy and efficiency promise lacks visible scope or a baseline. The chip is recognizable, but its interior reads like a standard flowchart.
fix: Progressive path reveal: trace prefill once, visibly close the decode loop, and put draft/verify on an optional branch. Action title: “Read the prompt once, then generate tokens in rounds.”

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

### One INT4 weight read feeds eight verification rows {#int4-verification}

#### Summary

The target model verifies several positions per round. A small-row INT4 program reads each weight block once for all eight rows instead of once per row: the INT4 matmuls of one eight-row step fall from 159.6 to 53.9 ms, and end-to-end decode nearly doubles at 32K against this PR’s baseline.

#### Keywords

speculative decoding, verification, MatMulNBits, INT4, DFlash2, show evidence

#### Captions

- The draft was only a proposal. Why does the target model need another kernel just to check it?
- Because verification lands between one row and a big batch. The old path fetched the same block once for every candidate, and that cost shows up as kernel time.
- Watch the copies: the rows don't move, only the fetching does.
- Does a shorter kernel change the rate the answer appears?
- Here it does. Kernel time and decode rate are separate measurements from the same PR, so compare each with its own before.

#### Steps

- Eight copies of the same weight block slide together into one read that fans out to the same eight rows.
- The INT4 matmuls drop to 53.9 ms per step, and end-to-end decode rises from 20.6 to 41.1 tokens per second at 32K against this PR’s own baseline.

#### Reading

deck

#### Visualization

slide-type: diagram
techniques: custom:fixed-endpoint-fanout, bar-chart
composition: custom:workbench-and-kernel-bars
animation: custom:copies-collapse, custom:route-consolidation, progressive-reveal
devices: direct-labels, evidence-drill

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 6c218b30f47c
rubric: 3
ranked: 2026-12-23
why: The closing throughput callout competes with the workbench and kernel bars. Settled steps show the one-to-eight fan-out, but the held final omits connector paths, weakening the distinctive workbench image and obscuring the reuse mechanism.
fix: Progressive reveal: preserve the eight routes in the held frame and spotlight the benchmark bars and throughput in turn. Action title: “Read each INT4 block once to verify all eight rows.”

### Time the blank before token 1, then the gaps between tokens {#finale}

#### Summary

Read the user's screen to choose the metric: a blank reply points to time to first token; tokens that trickle in point to tokens per second. After changing a kernel, rerun the same prompt. Gains reported against separate PR baselines don’t add up.

#### Keywords

prefill, first token, decode cadence, throughput, diagnosis, baselines

#### Captions

- Someone says the answer feels slow. Before you open a profiler, look at what they're looking at.
- Still blank? Then the number to watch is time to first token; a profile tells you how much of it is the prompt pass. The wider sums change is a reminder that getting the right answer and getting it sooner are different goals.
- And if the first token shows up quickly but the rest dribble in?
- Then it's the spacing that hurts. A cheaper operation can vanish into the rest of decode, as draft TopK did in its own benchmark.
- Whichever gap you chose, change one thing and replay the exact prompt. These PRs are leads to investigate, not gains you can stack.

#### Steps

- If nothing has appeared, measure time to first token. Wider sums fix accuracy, not necessarily latency.
- If the answer has started but trickles out, measure tokens per second. Fewer TopK dispatches barely moved that metric.
- Rerun the same prompt and measure the wait you meant to fix. Each pull request uses its own baseline; do not add the gains.

#### Reading

deck

#### Visualization

slide-type: diagram
techniques: custom:annotated-reply-gauges
composition: single
animation: custom:caret-advance, custom:gauge-draw, progressive-reveal
devices: direct-labels
continuity: Changes perspective from the factory’s internals to the reply on the user's screen; the six PRs are leads for diagnosis, not comparable measurements.

#### Rank

total: 81.8
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 2, voice 3, memorability 2
fingerprint: e684e3dcf0a4
rubric: 3
ranked: 2026-12-23
why: Six PR links and two caveats compete with the timeline on step 02. The held and last settled frames show an unlabeled terminal tick styled like an arrival but aligned to the last token's trailing edge. The TopK claim names its PR but leaves benchmark magnitude and conditions off-slide. The chat ruler is recognizable but not a showstopper.
fix: Direct annotation: align arrival ticks to token onsets, visually distinguish the terminal marker, and move PR details with benchmark context into an evidence drill. Action title: “Measure the wait your user sees, then replay the same prompt.”
