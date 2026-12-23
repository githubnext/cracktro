### Same map. More relief. {#relief}

#### Notes

illustrative

#### Summary

Cracktro3D draws the contour map as a mesh. A native vertex shader stretches the vertical axis while a fragment shader keeps the contour interval fixed. The animation graph controls the camera and vertical scale.

#### Keywords

shader, Cracktro3D, WebGL2, GLSL, vertex displacement, fragment shader, relief, camera, vertical exaggeration

#### Captions

- That slope looks much steeper now. Did the terrain change?
- Look at where the contour lines cross the grid. They still mark the same places.
- Then why do the peaks look taller?
- We stretched only the vertical axis. The view exaggerates the slope, but the heights we used to draw the lines haven't changed.

#### Reading

[{"type":"text","text":"The same two hills and saddle are now seen at an angle. The vertex shader multiplies height by --gain, about 1.21 in the still frame. The fragment shader draws contours every 0.1 units of the original height. The peaks look steeper without moving on the map."}]

#### Visualization

slide-type: diagram
analytical-intent: spatial, comparison
narrative-pattern: transformation
techniques: custom:relief-surface
composition: single
animation: custom:vertex-displacement
devices: direct-labels
continuity: #field showed this same analytic surface from above; the oblique view separates height from vertical scale
