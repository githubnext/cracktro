### Warming a sensor isn’t reading it. {#plug}

#### Notes

illustrative

#### Summary

Changing the simulated air temperature does not request a report. The host reads the bound thermometer and can separately write the lamp’s brightness.

#### Keywords

jacdac-ts simulator, JDOM, hot plug, thermometer, read request, lamp brightness, register write

#### Captions

- If I warm the thermometer with my hand, when does the app find out?
- The slider is your hand. Plug in Thermometer A and move it. That changes the sensor’s world, but the host hasn’t asked a question yet.
- And if I press Read temperature, will the lamp light up?
- The answer comes back in degrees Celsius. You’re the thermostat here: decide whether to switch the lamp, then send a separate brightness command.

#### Reading

[
  {"type":"text","text":"The shared JDOM bench uses jacdac-ts providers. The slider sets Thermometer A’s environment. Read temperature asks the currently bound thermometer for a fresh report; a separate write sets the bound lamp’s brightness."}
]

#### Visualization

slide-type: diagram
techniques: custom:live-simulation, flow-diagram
composition: single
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
