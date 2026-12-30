### Where can loose cargo get held up? {#before-the-box}

#### Summary

Trace one breakbulk shipment through repeated handling and predict where a delay might arise.

#### Keywords

breakbulk, cargo handling, sorting, handoff, shipment, delay prediction, port operations

#### Captions

- Loose cargo must be unloaded, sorted and handed onward before it can continue its journey.
- Predict a likely pinch point; the model can explain repeated handling, not measure a historical delay.

#### Steps

- Follow an illustrative crate from the ship to the sorting area.
- Follow it to the truck for inland handoff.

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
