### The box connects the equipment {#shared-interface}

#### Summary

Compatible container interfaces connect lifting, stacking and securing across ship, crane, truck and train.

#### Keywords

container, standardization, interface, corner fittings, lifting, stacking, securing, intermodal, TEU

#### Captions

- What lets the same cargo unit move between different kinds of equipment?
- Compatible geometry at the container's corners connects lifting, stacking and securing; the model is illustrative, not a standards drawing.
- What does TEU mean when ports count containers?
- A twenty-foot equivalent unit is a capacity unit; a 40-foot container counts as two TEU, not as a measurement of this model.

#### Steps

- Separate the schematic upper and lower corner interfaces from the post.
- Move the selected operation's contact markers toward the interfaces.

#### Reading

[
  {"type":"text","text":"Normalized, non-scale schematic of a freight-container corner post with upper and lower corner interfaces: lifting engages the top corner opening from above, stacking aligns upper and lower corner faces between containers, and securing locks the lower corner interface to a ship deck, truck chassis or railcar."},
  {"type":"text","text":"Standards context: [ISO 668:2020](https://www.iso.org/obp/ui/en/#iso:std:iso:668:ed-7:v1:en) (Section 1, Scope) classifies Series 1 freight containers by external dimensions and ratings, while ISO 1496 governs internal geometry. Under [UNCTAD](https://unctadstat.unctad.org/datacentre/dataviewer/US.ContPortThroughput) throughput definitions, a twenty-foot equivalent unit (TEU) is a capacity unit in which one 40-foot container counts as two TEU."}
]

#### Visualization

slide-type: concept
techniques: 3d:exploded-assembly
composition: single
animation: staged-transition
devices: direct-labels
continuity: An isometric CracktroCAD model rendered by Cracktro3D separates the corner interfaces and moves schematic contact markers toward them. The fixed view is normalized and illustrative, not to scale.

#### Bibliography

- ref: iso-668-2020
  role: supporting
  claim: ISO 668 classifies series 1 freight containers by external dimensions and ratings and includes certain minimum internal and door-opening dimensions.
  locator: section 1
  note: Scope. ISO 1496 controls authoritative internal dimensions. The model is illustrative, not a standards drawing.
  display: footer

- ref: unctad-throughput
  role: supporting
  claim: A 40-foot container counts as two twenty-foot equivalent units.
  note: Locator: container port throughput metadata, TEU definition. Publisher page could not be independently accessed from this environment; the indexed metadata and viewer support this bounded definition.
  display: footer

#### Evidence

docs: demos/containerization/refresh/evidence.md
docs: demos/containerization/world/README.md
code: demos/containerization/world/port-world.js
docs: demos/containerization/references/iso-668-2020.json
docs: demos/containerization/references/unctad-throughput.json

#### Rank

total: 77.3
scores: thesis 3, arc 2, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: b671af0f5ebe
rubric: 3
ranked: 2026-12-30
why: Weakest on arc, focus, encoding, and voice: automated steps stop at contact markers without stepping across crane, ship, and inland operations, while an unrelated TEU definition dilutes focus.
fix: Add direct callouts on the exploded corner castings, step through crane twistlock, ship stacking-cone, and chassis contacts, and move the TEU note to a throughput slide.
