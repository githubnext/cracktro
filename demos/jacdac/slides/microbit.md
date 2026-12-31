### One Jacdac module, 64 bytes of RAM {#microbit}

#### Summary

The BBC micro:bit can host the application. A separate PADAUK module ran its end of the Jacdac protocol with only 64 bytes of RAM.

#### Keywords

BBC micro:bit, Jacdac adapter, PADAUK endpoint, 64 bytes of RAM, shared cable

#### Captions

- Could you squeeze the entire app into those eight rows of memory?
- You don’t need to. The micro:bit runs the app. Those squares belong to a separate chip that had to listen, understand a request and answer.
- So what do the two chips share?
- A cable for data, power and ground. The connector saves you wiring each sensor pin by pin.

#### Steps

- Look down on the three conductors and follow the module chip to its 64-byte memory.

#### Reading

[
  {"type":"text","text":"A Jacdac adapter lets a BBC micro:bit communicate with modules over a shared data line. The 64-byte grid shows the RAM capacity of one historical PADAUK endpoint, not the host’s memory or the size of the firmware."}
]

#### Visualization

slide-type: title
techniques: 3d:guided-spatial-tour, unit-chart
composition: juxtaposed
animation: staged-transition

#### Rank

total: 60.6
scores: thesis 1, arc 2, focus 2, encoding 2, evidence 2, voice 2, memorability 2
fingerprint: 88ebb97e08ab
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: The memorable connector pair explains the wire, not the title's implied whole-system RAM budget.
fix: Semantic zoom: One endpoint fits in 64 bytes. Anchor the memory to the module.
