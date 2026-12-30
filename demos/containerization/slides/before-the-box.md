### Where can loose cargo get held up? {#before-the-box}

#### Summary

Trace one breakbulk shipment through repeated handling and predict where a delay might arise.

#### Keywords

breakbulk, cargo handling, sorting, handoff, shipment, delay prediction, port operations

#### Captions

- Loose cargo must be unloaded, sorted and handed onward before it can continue its journey.
- Predict a likely pinch point; the model can explain repeated handling, not measure a historical delay.

#### Steps

- Follow an illustrative crate from the ship to the warehouse sorting bays.
- Follow it from warehouse staging to the truck for inland handoff.
- Reveal why piece-by-piece transfer multiplies handling interfaces without claiming one measured bottleneck.

#### Reading

[
  {"type":"text","text":"Conceptual breakbulk port trace (SYNTHETIC, not historical port data): one loose-cargo crate moves across three separate handling interfaces—(1) ship hold to quay sling, (2) quay to warehouse sorting bays where crates, sacks and drums are restacked piece by piece, and (3) warehouse staging to an outbound flatbed truck."},
  {"type":"text","text":"Because loose packages vary in shape and rigging, every mode change requires individual unlashing, sorting and restowing. Any stage can delay a shipment depending on staffing, storage and inland vehicle availability; [Goldberg (1973)](https://ilo.primo.exlibrisgroup.com/discovery/fulldisplay?docid=cdi_proquest_miscellaneous_59676382&context=PC&vid=41ILO_INST:41ILO_V2&lang=en) provides qualitative labor-relations context only and supplies no measured delay."}
]

#### Visualization

slide-type: diagram
analytical-intent: flow, spatial
narrative-pattern: journey
techniques: 3d:spatial-process
composition: single
animation: staged-transition
devices: predict-reveal, direct-labels
continuity: A conceptual crate moves through the native CracktroVoxels port scene compiled into Cracktro3D; route labels and explanation stay in HTML. Prediction and reveal are separate controls.

#### Bibliography

- ref: goldberg-1973
  role: supporting
  claim: Goldberg's article concerns labor relations around containerization and handling innovation.
  locator: abstract
  note: The conceptual scene is not data from this article.
  display: footer

#### Evidence

docs: demos/containerization/refresh/evidence.md
docs: demos/containerization/world/README.md
code: demos/containerization/world/port-world.js
docs: demos/containerization/references/goldberg-1973.json

#### Rank

total: 65.2
scores: thesis 1, arc 2, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: d73b3df47219
rubric: 3
ranked: 2026-12-30
why: Weakest on thesis: the heading remains an open question while final step prose leads with disclaimers instead of landing the transfer-interface mechanism.
fix: Label ship-to-shed-to-truck transfer gates directly in the 3D voxel port, collapse repeated caveat prose into one note, and retitle to 'Piece-by-piece breakbulk handling multiplies every port transfer'.
