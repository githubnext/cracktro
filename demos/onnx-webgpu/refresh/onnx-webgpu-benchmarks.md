---
name: cracktro-refresh-onnx-webgpu-benchmarks
description: Recheck the six measured comparisons in Inside the token factory.
---

# ONNX Runtime WebGPU benchmark snapshot

## 1. Slides

The `metric`, `context`, `benchmark` and evidence row in each matching
`deck/<id>.js` describe the before/after comparison. `slides.md` explains
the benchmark scope in its notes and captions.

## 2. Window & snapshot

PRs merged December 16–20, 2026; source descriptions retrieved
December 21, 2026. **Data delivery: snapshot.** This is a record of what
each PR reported, not a series whose baseline should move with `main`.

## 3. Sources

| Slide | Upstream PR | Comparison on Apple M5 Max |
|---|---|---|
| `prefill-precision` | [#34489](https://github.com/microsoft/onnxruntime/pull/34489) | 3.7% → 0.02% relative RMS error, 32,256 past tokens, 64 new tokens, head size 256 |
| `decode-attention` | [#34501](https://github.com/microsoft/onnxruntime/pull/34501) | 13.5 → 22.4 tok/s decode, 32,768 prompt tokens |
| `chunked-default` | [#34613](https://github.com/microsoft/onnxruntime/pull/34613) | 199.0 → 187.8 s time to first token, 32,768 prompt tokens |
| `chunk-scan` | [#34687](https://github.com/microsoft/onnxruntime/pull/34687) | 2.47 → 0.67 ms ChunkScan and 2.82 → 1.01 ms whole op, 512 tokens per call |
| `draft-topk` | [#34589](https://github.com/microsoft/onnxruntime/pull/34589) | 173 → 2 dispatches; 5,194 → 79 μs for the FP32 TopK node; 13.49 → 13.65 tok/s decode at 32,768 prompt tokens |
| `int4-verification` | [#34719](https://github.com/microsoft/onnxruntime/pull/34719) | 20.6 → 41.1 tok/s decode at 32,768 prompt tokens; 159.6 → 53.9 ms for the eight-row matmuls without `lm_head` |

## 4. Queries

Follow the links above or run:

```sh
repo=microsoft/onnxruntime
for pr in 34489 34501 34613 34687 34589 34719; do
  gh pr view "$pr" --repo "$repo" --json number,mergedAt,body
done
```

## 5. Update steps

Match the shape, baseline, unit and workload before replacing a value. Record
the revised snapshot date and update the slide's evidence row and context
together. If the evidence changes the takeaway, revise its notes and captions.
Values are transcribed, not derived or independently rebenchmarked.

## 6. Validation

Preview the deck, advance each measured slide twice, and compare the displayed
value and evidence panel to the matching source row. From this demo directory,
run `node ../../skills/cracktro/refresh/evidence.mjs check` to check the six
bundled excerpts against the PR descriptions.

## 7. Pitfalls

These are different baselines, not a cumulative experiment. Don't combine the
speedups or infer overall performance from the operation-level results. The
diagrams explain the mechanism qualitatively and do not claim to model GPU time.
