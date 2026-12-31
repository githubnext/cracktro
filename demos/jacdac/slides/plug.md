### Plug in. Then ask. {#plug}

#### Summary

Build a virtual circuit with two service providers and send a read and a write.

#### Keywords

simulator, hot plug, thermometer, lamp

#### Captions

- The thermometer can already exist on the bench before the app knows what to call it.
- Put your finger on a real thermometer and it gets warmer. On the bench, the slider is your finger; the register read is the question.

#### Reading

[
  {"type":"text","text":"jacdac-ts provides the thermometer, lamp and button simulators. Adjusting the ambient value changes the virtual environment before the client requests a register report."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation
composition: panels
animation: outcome-loop

#### Rank

total: 66.7
scores: thesis 2, arc 2, focus 1, encoding 2, evidence 3, voice 3, memorability 1
fingerprint: 6eec4cc9fe2a
review: efedfd57-ccb7-45f1-9b3c-efd016a18f19
rubric: 3
ranked: 2026-12-31
why: The two imperatives specify actions but not the distinction; the cited simulator and finger analogy are clear. An empty control panel dominates.
fix: Outcome loop: Warming is not reading. Connect a thermometer and a lamp to a visible read path.
