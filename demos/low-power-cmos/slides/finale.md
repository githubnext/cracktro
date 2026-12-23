### Keep the beat. Spend less per result. {#finale}

#### Summary

Give each lane more time without changing the rate of results. Use that time to lower the voltage and spend less energy switching.

#### Keywords

throughput, supply voltage, interleaving, pipelining, energy per result

#### Captions

- The lanes take turns, but the output never misses a beat. The extra time lets the gates run at a lower voltage while still meeting timing.
- If area is tight, try pipelining balanced stages that can work independently. Check latency and feedback before picking a voltage for this design.

#### Reading

[{"type":"text","text":"Lane A handles the first and third results; lane B handles the second and fourth. Each lane has more time to finish its work, but once results start arriving, the combined stream maintains the same rate. That extra time makes slower switching at lower voltage possible. Check net energy per result: extra circuits and their switching activity can eat into the savings. The drawing is a schematic, not a measured waveform."},{"type":"text","text":"If duplicating a lane strains the area budget, try dividing the work into balanced pipeline stages that can operate independently on successive inputs. Count the added registers, check end-to-end latency, and look for feedback dependencies that may prevent overlap. Select voltage using the design’s timing and noise margins, not a universal voltage target."}]

#### Visualization

slide-type: diagram
techniques: custom:interleaved-pcb-timing
composition: single
animation: progressive-reveal

#### Bibliography

- ref: chandrakasan-1992
  role: supporting
  claim: The paper’s architecture comparisons trade time per lane for lower supply voltage while preserving the output rate.
  locator: pages 481–483
  note: Tables II–III and conclusion.
  display: footer

#### Evidence

docs: refresh/chandrakasan-paper.md
