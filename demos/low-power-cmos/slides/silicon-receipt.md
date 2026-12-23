### What did lower voltage cost in area? {#silicon-receipt}

#### Summary

At equal throughput, pipelining uses much less area than parallel lanes for similar power at 2.9 V. Combining the two cuts calculated power to 0.20× at 2.0 V, but uses 3.7× the basic layout area.

#### Keywords

area–power tradeoff, fixed throughput, layout calculation, CMOS, parallelism, pipelining

#### Captions

- Keep the output rate fixed. The basic five-volt layout is our reference for both area and power. These are calculations from layouts, not chip measurements.
- Both alternatives run at 2.9 volts. Parallel lanes use 3.4 times the baseline area instead of 1.3, for only a small additional power saving.
- Combining the two tricks gets down to two volts and one fifth of the calculated power. The price is 3.7 times the basic chip area.

#### Reading

[{"type":"text","text":"Table II compares layouts for the adder–comparator example in a 2 µm process at the same throughput. Supply, area relative to basic, and power relative to basic are: basic 5 V / 1.0× / 1.00×; pipeline 2.9 V / 1.3× / 0.39×; parallel 2.9 V / 3.4× / 0.36×; combined parallel and pipeline 2.0 V / 3.7× / 0.20×. The values come from layout-based calculations, not measured chip power."},{"type":"text","text":"The two bars for each design use separate zero-based scales because space on silicon and electrical power are different quantities. Compare bars within their own columns. The two designs at 2.9 V show why voltage alone cannot tell you the area cost of keeping up."}]

#### Visualization

slide-type: data
analytical-intent: comparison
narrative-pattern: contrast
techniques: bar-chart
composition: juxtaposed
animation: progressive-reveal

#### Bibliography

- ref: chandrakasan-1992
  role: data-source
  claim: At fixed throughput, the combined layout runs at 2.0 V, with 3.7 times the area and 0.20 times the power of the basic layout.
  locator: p. 481
  note: Table II. Exact tabulated values; no chip power measurements.
  display: footer

#### Evidence

docs: refresh/chandrakasan-paper.md
