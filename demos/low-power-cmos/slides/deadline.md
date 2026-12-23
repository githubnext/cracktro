### Will lower voltage meet the deadline? {#deadline}

#### Summary

Lower voltage saves switching energy but can make an unchanged circuit too slow to deliver results on time.

#### Keywords

critical path, propagation delay, latency, throughput, adder, clock period

#### Captions

- A lower voltage makes switching cheaper. But what happens if the same hardware still owes us an answer every 25 nanoseconds?
- The low-voltage trace is still flat at the deadline. The answer arrives around 50 nanoseconds, nearly twice the original wait.
- With no overlap, that extra wait also halves the number of results each second. But the wait for one result and the rate of completed results aren't the same thing.

#### Steps

- The 2.9-volt ready trace crosses the 25-nanosecond deadline before it rises at about 50 nanoseconds. The unchanged path misses the deadline.
- Latency is the wait for one result: 25 versus about 50 nanoseconds. At one result at a time, throughput falls from 40 to about 20 million results per second.

#### Reading

[
  {"type":"text","text":"The two timing traces share a launch at zero and a deadline 25 ns later. When a trace rises, the output is ready. The paper's historical 2 µm example assumes a worst-case delay of about 25 ns for an 8-bit adder, comparator, and latch at 5 V. Applying the roughly twofold delay at 2.9 V from Fig. 3 puts the same path's ready edge at about 50 ns. It misses the original deadline by about 25 ns. These are illustrative estimates, not modern design rules."},
  {"type":"text","text":"Latency is elapsed time for one result. Throughput is completed results per second. Without overlapping work, 25 ns per result allows up to 40 million results/s; near 50 ns, that falls to about 20 million results/s. An architecture that overlaps work can change throughput without shortening the time each individual result takes."},
  {"type":"text","text":"Fig. 3 and Table I cover circuits from 56 to 44,802 transistors. Fig. 4 combines experimental and SPICE simulation results: lower supply slowed the circuits and reduced their power–delay product in that comparison. That product is not a guarantee of application throughput."}
]

#### Visualization

slide-type: diagram
analytical-intent: temporal, comparison
narrative-pattern: reveal
techniques: custom:ready-edge-timing, timeline
composition: single
animation: progressive-reveal
devices: reference-line, predict-reveal, direct-labels

#### Bibliography

- ref: chandrakasan-1992
  role: supporting
  claim: The historical 8-bit example assumes a 25 ns worst-case delay at 5 V and uses the roughly doubled delay at 2.9 V.
  locator: page 480
  note: The 2.9 V point is from Fig. 3.
  display: footer
- ref: chandrakasan-1992
  role: further-reading
  claim: The delay comparison spans a range of chip sizes, and the reported power–delay comparison mixes measurements and simulation.
  locator: figures 3–4
  note: Circuit sizes are listed in Table I.

#### Evidence

docs: refresh/chandrakasan-paper.md
