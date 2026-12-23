### Switch fewer nodes, charge less {#logic-choice}

#### Summary

Logic can save dynamic energy by doing less unnecessary switching and by reducing the capacitance charged on each transition.

#### Keywords

full adder, pass-transistor logic, switching activity, gate sizing, parasitic capacitance, extracted-layout simulation

#### Captions

- You can build the same one-bit adder with different switches. A smaller device count gives us a reason to look closer, not a power reading.
- Watch the rising edge. A node going from zero to one needs charge; a node staying at zero doesn't. Avoid transitions that don't help compute the answer.
- Now follow a single edge past the driver. It has to charge the next gate and stray capacitance; making switches wider may help drive that load but also adds load of its own.

#### Steps

- The left trace contrasts a node charging from zero to one with a node holding zero. Unnecessary transitions cost energy even when the circuit's function is unchanged.
- A driver charges both the next gate and stray capacitance. Wider transistors can drive harder but add gate capacitance. The smallest tested width used the least energy in the paper's extracted-layout adder simulation.

#### Reading

[
  {"type":"text","text":"Fig. 1 shows two one-bit full adders: the conventional static CMOS version has 40 devices and the pass-transistor version has 28. The bars count devices, not watts or joules. How often nodes charge depends on the circuit and its inputs; the two traces illustrate a charging node and a holding node, not measurements of either adder."},
  {"type":"text","text":"The original load sketch shows one driver charging the input gate of the next stage and stray (parasitic) capacitance from devices and wiring. A wider device can supply more current but also puts a larger gate load on whatever drives it. A large stray load can make a wider device worthwhile; if gate capacitance dominates, the extra width can waste energy."},
  {"type":"text","text":"Figs. 5–6 explain the sizing tradeoff. In Fig. 6, simulations from the extracted layout of an eight-bit adder carry chain compared three relative device widths (1×, 2×, and 4×). The smallest tested width gave the lowest energy in that example, whose load was predominantly gate capacitance. This is a simulation result for that circuit, not a universal sizing rule."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow, comparison
narrative-pattern: overview-to-detail
techniques: flow-diagram, bar-chart
composition: panels
animation: progressive-reveal
devices: direct-labels, highlight

#### Bibliography

- ref: chandrakasan-1992
  role: supporting
  claim: The illustrated full-adder implementations use 40 and 28 devices, respectively; the counts are not power measurements.
  locator: Fig. 1
  display: footer
- ref: chandrakasan-1992
  role: supporting
  claim: The sizing tradeoff includes gate and parasitic capacitance; the extracted-layout adder simulation favored the smallest width tested.
  locator: figures 5–6
  display: footer

#### Evidence

docs: refresh/chandrakasan-paper.md
