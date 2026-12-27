### Same map. More relief. {#relief}

#### Notes

illustrative

#### Summary

Cracktro3D draws the contour map as a mesh. A native vertex shader stretches the vertical axis while a fragment shader keeps the contour interval fixed. The animation graph controls the camera and vertical scale. The spatial spread previews the two peaks and their saddle as a static oblique illustration before entering the scene.

#### Keywords

shader, Cracktro3D, WebGL2, GLSL, vertex displacement, fragment shader, relief, camera, vertical exaggeration

#### Captions

- That slope looks much steeper now. Did the terrain change?
- Look at where the contour lines cross the grid. They still mark the same places.
- Then why do the peaks look taller?
- We stretched only the vertical axis. The view exaggerates the slope, but the heights we used to draw the lines haven't changed.

#### Reading

[{"type":"text","text":"The map tilts, then the vertical scale rises from zero to 1.00×. The fragment shader draws contours every 0.1 units of the original height. The peaks look steeper without moving on the map."}]

#### Visualization

slide-type: diagram
analytical-intent: spatial, comparison
narrative-pattern: transformation
techniques: 3d:planar-spatial-morph
composition: single
animation: staged-transition
devices: direct-labels
continuity: #field showed this same analytic surface from above; the oblique view separates height from vertical scale
