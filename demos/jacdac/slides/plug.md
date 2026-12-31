### The air warms. The last reading stays frozen. {#plug}

#### Notes

illustrative

#### Summary

The host keeps its last temperature sample while the simulated air changes. A read asks the bound thermometer for a fresh report. Switching the lamp takes a separate brightness write.

#### Keywords

jacdac-ts simulator, JDOM, hot plug, thermometer, held sample, stale reading, temperature report, lamp brightness, register write

#### Captions

- My app says twenty degrees. If I warm the thermometer in my hand, which number changes first?
- The air around the sensor warms first. Plug in A, read once, then move the slider. Your app, the host, still shows the old report.
- How do I thaw that number? Will the lamp come on too?
- Press Read temperature. The reply replaces the old sample. To light the lamp, plug it in and switch it on. That sends a separate brightness write.

#### Steps

- Reveal the fresh reply in the example and distinguish it from the lamp command.

#### Reading

[
  {"type":"text","text":"Illustrative example: the air warms to 38 °C but the host holds 20 °C until a new reply reports 38 °C. On the live JDOM bench, plug in A, read once, move the slider and read again. Simulated reports can vary slightly. The lamp requires a separate brightness write."}
]

#### Visualization

slide-type: diagram
techniques: illustration, big-number, custom:live-simulation
composition: juxtaposed
animation: progressive-reveal
devices: predict-reveal, direct-labels

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: ec01779184c0
rubric: 3
ranked: 2026-12-31
why: The prediction resolves in a reply: the icebound sample between warm readings makes staleness visible. The lamp adds a second task and the captions repeat some instructions.
fix: Predict-reveal: The host keeps its last reading until a reply arrives. Defer lamp controls until the read lands.
