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
animation: staged-transition

#### Rank

total: 89.5
scores: thesis 2, arc 3, focus 3, encoding 3, evidence -, voice 3, memorability 2
fingerprint: b2ce661b615e
rubric: 3
ranked: 2026-12-21
why: The chip cutaway shows the prefill-to-decode handoff and repeated loop. The byline credits the PR author without competing with that focal image.
fix: Animate one token through the loop with the title Read the prompt once, then loop to generate.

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
animation: staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 81.8
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 2, voice 3, memorability 2
fingerprint: f8f81df68a10
rubric: 3
ranked: 2026-12-21
why: The labeled endpoints show the size of the error reduction; the accumulator chips introduce a second visual focus.
fix: Integrate the split-row drawing into the before-and-after proof as a direct annotation.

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
animation: staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 3, memorability 2
fingerprint: b7a98185a186
rubric: 3
ranked: 2026-12-21
why: Repeated page reads collapse into one tile before the 32K throughput reveal; the PR does not state the 32K run count.
fix: Attach the cache strip to the throughput bars in 'One shared cache read lifts 32K decode to 22.4 tok/s.'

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
animation: staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 90.9
scores: thesis 3, arc 2, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 067912e47cb5
rubric: 3
ranked: 2026-12-21
why: The gate depicts the condition change accurately; the first-token result is a separate text reveal.
fix: Compare first-token waits with a visual reveal that keeps the routing gate in view.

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
animation: staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: 7b0e72a882c5
rubric: 3
ranked: 2026-12-21
why: The vector bank carries into two zero-origin timing comparisons; bar baselines are described by a shared legend.
fix: Label the before and after bars directly in 'Fixed vectors cut scan time more than first-token wait.'

### TopK does far less work; decode barely moves {#draft-topk}

#### Summary

Chunk-local TopK avoids the full global sort, reducing dispatches for a representative drafter vocabulary workload while only modestly improving end-to-end throughput.

#### Keywords

speculative decoding, DFlash2, TopK, workgroup memory, dispatches, show evidence

#### Captions

- A small draft model can suggest several possible next tokens. Its scoring step only needs a short list to hand back.
- This is a useful reality check: eliminating most launches in one operator barely moves generation speed when that operator isn't the main cost.

#### Steps

- Let each workgroup nominate its own winners, then compare only those nominees.
- Compare the isolated node and full decode side by side. They move by very different amounts.

#### Reading

deck

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: unit-chart, tree-diagram
composition: juxtaposed
animation: staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 81.8
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 2, voice 3, memorability 2
fingerprint: d9c679311180
rubric: 3
ranked: 2026-12-21
why: The dispatch tile wall makes the operator win concrete; the end-to-end contrast appears in text.
fix: Keep the exact dispatch comparison and move the microbenchmark setup into the evidence panel for a cleaner hierarchy.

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
animation: staged-transition
devices: direct-labels, evidence-drill

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 586e46211a88
rubric: 3
ranked: 2026-12-21
why: One load fanning out to eight rows shows the optimization without conflating kernel and model speeds.
fix: Give the measured decode result a visual rate cue so the audience can compare it against the TopK result.

### Fix the cost the user actually waits on {#finale}

#### Summary

Choose precision for the numerical failure, choose the kernel for the actual shape, and distinguish faster kernel work from faster answers.

#### Keywords

wrap-up, benchmarks, pull requests, baselines, next steps

#### Captions

- If you take one technique away, work backwards from the user-visible wait. Ask whether the limiting factor is numerical error, wasted motion, or the wrong kernel for the shape.
- Open the source of the change you would try first. Don't add the benchmark gains together: every comparison has its own starting point.

#### Reading

deck

#### Visualization

slide-type: guide
techniques: custom:source-field-notes
composition: single
animation: staged-transition

#### Rank

total: 84.2
scores: thesis 3, arc 3, focus 2, encoding 2, evidence -, voice 3, memorability 2
fingerprint: 7ed46cec9fd3
rubric: 3
ranked: 2026-12-21
why: The chip returns and groups the source links by phase, though the groups remain visually separate from the diagram.
fix: Draw leaders to the chip in 'Fix the stage the user actually waits on.'
