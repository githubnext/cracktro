### Two peaks. One saddle. {#field}

#### Notes

illustrative

#### Summary

A declarative shader graph builds two hills from distances and draws contours at intervals of 0.1. Raising the highlighted level past the saddle splits a single outline into two loops.

The spatial preview uses a static illustrative contour map so both peaks and the split high contour are visible before the shader starts.

#### Keywords

shader graph, composition, distance, gradient, contours, isoline, height, saddle, analytic field

#### Captions

- Why does the line wrap around both hills at first?
- Imagine walking at one fixed height. Low down, you can walk around both peaks without climbing.
- What changes above the pass between them?
- Now the pass is below your feet. Each peak has its own trail, and you have to descend to get across.

#### Reading

[{"type":"text","text":"This is a mathematical surface, not survey data. Two equal peaks sit on either side of a lower saddle. A contour connects points at the same height. At the still frame's level of 0.88, there are two separate loops. Below the saddle, one loop surrounds both hills. The animation graph varies --level without changing the terrain."}]

#### Visualization

slide-type: diagram
analytical-intent: spatial
narrative-pattern: transformation
techniques: custom:contour-map
composition: single
animation: custom:shader-motion
devices: highlight, direct-labels
continuity: #flow used a preset; this example combines shader operations to draw a new field
