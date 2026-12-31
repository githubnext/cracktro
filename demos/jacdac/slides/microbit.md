### One Jacdac module, 64 bytes of RAM {#microbit}

#### Summary

The BBC micro:bit can host the application. Flip the historical Jacdac button to find U2, a PADAUK PMS150C that handled its end of the protocol with only 64 bytes of RAM.

#### Keywords

BBC micro:bit, Jacdac adapter, PADAUK PMS150C, 64 bytes of RAM, Jacdac DDK, button module

#### Captions

- Where’s the computer in a push button?
- Turn the board over. That little gold package has to notice your press and tell the host about it.
- Does the whole app have to fit in those eight rows?
- No. The micro:bit runs the app. The button only needs to handle its part of the conversation.

#### Steps

- Flip the button module and follow the highlighted chip to its 64-byte memory.

#### Reading

[
  {"type":"text","text":"The left board is an adapter for a BBC micro:bit, not the micro:bit itself. On the underside of Jacdac Button 10-1.4, U2 is a PMS150C. Each of the eight rows shows eight bytes of its RAM, not flash or host memory. The historical DDK models are shown at different scales and the chip is highlighted in gold."}
]

#### Visualization

slide-type: title
techniques: 3d:guided-spatial-tour, unit-chart
composition: juxtaposed
animation: staged-transition

#### Rank

total: 80.3
scores: thesis 2, arc 3, focus 2, encoding 2, evidence 3, voice 3, memorability 2
fingerprint: bf5a4b85eef5
rubric: 3
ranked: 2026-12-31
why: The flip locates a sourced, countable RAM budget, but the headline omits the job and neither board is visibly connected to the other.
fix: Guided spatial tour: This button reports presses with 64 bytes of RAM. Trace the connection before revealing U2.
