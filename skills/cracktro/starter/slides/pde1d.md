### How does a pulse spread? {#pde1d}

#### Notes

illustrative

#### Summary

Two one-dimensional field simulations start from the same pulse. One only diffuses; the other also advects to the right. Compare the peak, integral and location of the highest cell as the field evolves.

#### Keywords

simulation, PDE, partial differential equation, diffusion, advection, field, conservation, fixed-step

#### Captions

- These two lines start with the same pulse. What should diffusion do?
- It lowers the peak and spreads the area across neighbouring cells.
- And when advection joins it?
- The whole profile shifts toward the right while diffusion still smooths the peak.

#### Reading

[{"type":"text","text":"The PDE model evolves a field along one-dimensional cells. The diffusion-only example has closed boundaries and a diffusion coefficient of 0.02. The paired example adds rightward advection at 0.35. Both preserve the illustrative field integral; the slide compares peak height and peak location rather than claiming a real physical material."}]

#### Visualization

slide-type: data
analytical-intent: comparison, temporal
narrative-pattern: transformation
techniques: line-chart, big-number, custom:live-simulation
composition: juxtaposed
animation: custom:manual-advance
devices: direct-labels
continuity: move from discrete populations and sampled trials to a continuous field on one line; the spatial preview sketches the initial pulse spreading and moving right
