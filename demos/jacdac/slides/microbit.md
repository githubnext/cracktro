### This button reports presses with 64 bytes of RAM {#microbit}

#### Summary

Follow a press from the button over the Jacdac cable to the adapter for the BBC micro:bit, which runs the app. Flip the historical button module to find U2, the PADAUK PMS150C that reports presses with 64 bytes of RAM.

#### Keywords

BBC micro:bit, Jacdac adapter, cable, press event, PADAUK PMS150C, 64 bytes of RAM, Jacdac DDK, button module

#### Captions

- When I press the button, how does my app find out?
- The button sends a press event along the cable to the adapter on the left. That’s where you plug in the micro:bit running your app.
- So what fits in just 64 bytes of RAM?
- Flip the button. The chip marked in gold detects presses and sends those events. Each square is a byte of its RAM, separate from the micro:bit’s memory.

#### Steps

- Flip the button module and follow the highlighted chip to its 64-byte memory.

#### Reading

[
  {"type":"text","text":"The schematic cable carries a press event from the button on the right to the BBC micro:bit adapter on the left. The micro:bit itself is not shown. Flip Jacdac Button 10-1.4 to see U2, a PMS150C, highlighted in gold. Each of the eight rows shows eight bytes of its RAM, not flash or host memory. The historical DDK models are shown at different scales."}
]

#### Visualization

slide-type: title
techniques: 3d:guided-spatial-tour, unit-chart
composition: juxtaposed
animation: staged-transition

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: 5b2e147ab1df
rubric: 3
ranked: 2026-12-31
why: The press arrow and flip connect the button's job to its highlighted chip and 64 countable bytes. The adapter still competes with the final reveal.
fix: Guided spatial tour: A chip with 64 bytes of RAM tells your app when you press the button. Dim the adapter as the grid unfolds.
