### Keep one result per beat {#routes}

#### Summary

Parallel lanes give each copy more time; a pipeline divides the work between beats. Both preserve the rate of completed results, not necessarily the time each sample spends in the circuit.

#### Keywords

throughput, latency, adder, comparator, parallelism, pipelining, critical path, latch

#### Captions

- Start with one path: add A and B, then compare the sum with C. Both operations have to fit in one beat.
- Send odd and even samples to different lanes. Each lane runs at half speed, but they take turns finishing, so the outputs keep coming at the original rate.
- Or put a latch between add and compare. Delay C by the same beat. The first result takes two beats; after that, additions and comparisons overlap and one result arrives every beat.

#### Reading

[{"type":"text","text":"Each numbered sample is an independent set of inputs A, B and C. The baseline uses one adder and one comparator in sequence. Its clock period must cover the longest sequence that has to finish before the next clock edge, called the critical path. In the parallel version, identical lanes alternate samples. Each lane has two beats per sample, runs at half the original rate, and the outputs are put back in order."},{"type":"text","text":"A latch holds the sum at the stage boundary. Delay C at the same boundary so the comparator sees the sum and C from the same sample. Each stage has its own beat, so the slower stage rather than the sum of both stage delays sets the pace, with some additional latch timing. The timing strip shows a pipeline already full and lanes already staggered; it compares throughput, not latency from a sample's arrival to its output."}]

#### Visualization

slide-type: diagram
analytical-intent: flow, temporal, comparison
narrative-pattern: transformation
techniques: flow-diagram, timeline
composition: juxtaposed
animation: staged-transition

#### Bibliography

- ref: chandrakasan-1992
  role: methodology
  claim: The baseline adder–comparator path is reorganized as alternating parallel lanes or as two pipeline stages to preserve throughput.
  locator: pp. 480–481
  note: Figs. 7–9. The timing schedule is an original schematic, not a figure reproduction.
  display: footer

#### Evidence

docs: refresh/chandrakasan-paper.md
