### Did the checked B disappear? {#cracktro3d}

#### Notes

illustrative

#### Summary

Cracktro3D shows a synthetic scene with two fixed cards, C and checked B. In the front view, C blocks B. Turning the camera reveals the same check on the same B. This illustrates visibility, not a D3 rendering feature or a result from the paper.

#### Keywords

Cracktro3D, occlusion, WebGL2, stable identity, camera angle, animation graph, StepRise

#### Captions

- From the front, all you can see is C. Did B leave the scene?
- Turn the camera. B is still behind C, with its check. Neither card moved.

#### Steps

- Turn the camera from the front to the side. C was in front. The check is still on B, and neither card moved.

#### Reading

[
  {"type":"text","text":"Picture two cards on one rail. C stands directly in front of checked B. From the front, C hides B completely. From the side, both cards are visible and the check is still on B. Seeing one card was not evidence that the other had been removed."},
  {"type":"text","text":"This is a Cracktro3D scene, not a D3 join. Both objects keep their IDs and positions. The check geometry is a child of B. A StepRise track in the animation graph changes only the orthographic camera position. Back restores the front view, while the still shows both cards."}
]

#### Visualization

slide-type: diagram
techniques: 3d:hidden-depth-reveal
composition: single
animation: staged-transition
devices: direct-labels
