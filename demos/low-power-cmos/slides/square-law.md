### What if we halve the voltage? {#square-law}

#### Summary

At fixed capacitance, halving the supply voltage cuts modeled switching energy to one quarter.

#### Keywords

CMOS, dynamic energy, voltage scaling, quadratic model, normalized energy, slider

#### Captions

- Start at the slider floor. If a node holds the same amount of charge per volt but the supply is cut in half, what fraction of the switching energy is left?
- Square the voltage ratio. At half voltage, you get a quarter of the switching energy. Try another voltage and watch where it lands on the curve.

#### Steps

- The square-law curve appears. At the 2.5-volt floor, switching energy is 25 percent of the 5-volt reference; the slider moves the model point.

#### Reading

[
  {"type":"text","text":"Capacitance is how much charge a node takes per volt. Holding it fixed, the switching term in Eq. 2 gives energy proportional to voltage squared. Relative to 5 V, the model is (V ÷ 5 V)²: at 2.5 V it gives 25%, at 4.0 V it gives 64%, and at 5.0 V it gives 100%. This is energy per switching event, not total chip power; event rate and leakage are left out."},
  {"type":"text","text":"Use Left or Right with Supply voltage focused to change it in 0.1 V increments between 2.5 and 5 V. Reset voltage returns to 2.5 V. Predict the result before advancing. After the reveal, the selected voltage sets the point on the fixed-capacitance curve and the percentage readout. The slider floor is a teaching choice, not a minimum working supply for every circuit."},
  {"type":"text","text":"Fig. 2 shows that the normalized power–delay product of two measured circuits, an oscillator and a ripple-carry adder, follows a roughly quadratic voltage trend. That's not a direct measure of energy per transition. The curve shown here is calculated from Eq. 2, not traced or digitized from Fig. 2."}
]

#### Visualization

slide-type: data
analytical-intent: correlation
narrative-pattern: reveal
techniques: line-chart, big-number
composition: panels
animation: progressive-reveal
devices: predict-reveal, reference-line, direct-labels

#### Bibliography

- ref: chandrakasan-1992
  role: methodology
  claim: The fixed-capacitance curve normalizes the switching term to 5 V; it is not measured data.
  locator: page 474
  note: Eq. 2.
  display: footer
- ref: chandrakasan-1992
  role: supporting
  claim: The normalized power–delay product of two measured circuits shows a roughly quadratic voltage trend.
  locator: page 477
  note: Fig. 2.
  display: footer

#### Evidence

docs: refresh/chandrakasan-paper.md
