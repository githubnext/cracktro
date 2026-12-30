// Only built-in files. Never turn a message field into a URL or executable code.
import Viz from "./viz.js";

async function load(engine) {
  switch (engine) {
    case "plot": return (await import("./viz-plot.js")).default;
    case "matrix": return (await import("./viz-matrix.js")).default;
    case "field": return (await import("./viz-field.js")).default;
    case "dynamics": return (await import("./viz-dynamics.js")).default;
    case "flow": return (await import("./viz-flow.js")).default;
    case "hierarchy": return (await import("./viz-hierarchy.js")).default;
    case "multivariate": return (await import("./viz-multivariate.js")).default;
    case "sets": return (await import("./viz-sets.js")).default;
    case "math": return (await import("./viz-math.js")).default;
    case "decision": return (await import("./viz-decision.js")).default;
    default: throw new TypeError("Unknown visualization engine");
  }
}

const transforms = {
  plot: ["domain", "scale", "coordinates", "bin", "group", "stack", "facet", "quantile", "ecdf", "kde",
    "zscore", "crossCorrelation", "alignSeries", "shapeCentroid", "kShape",
    "dot", "line", "area", "rectangle", "interval", "placeLabels"],
  field: ["sample", "advect", "heightField", "fromPde1d", "fromPhysics2d"],
  hierarchy: ["partition"],
  multivariate: ["project", "invert", "marginal", "conditional", "scoreParents", "factorize",
    "perturbMarginals", "sampleNetwork", "variationDistance", "compareStages"],
  sets: ["intersection", "intersections", "query", "aggregate"],
  decision: ["spatialSearch", "simplexProject", "simplexInvert", "beliefUpdate", "beliefBounds", "beliefSearch"],
};

async function compute({ engine, states, config, method, args }) {
  const api = await load(engine);
  if (method !== undefined) {
    if (!transforms[engine]?.includes(method) || !Array.isArray(args))
      throw new TypeError(`Unknown visualization transform ${method}`);
    return api[method](...args);
  }
  const layout = input => Viz.validate(api.layout(input));
  if (!states) return layout(config);
  let budget = 50000;
  return states.map(input => {
    const { width, height, summary, marks } = layout(input);
    if ((budget -= marks.length) < 0) throw new RangeError("CracktroViz: reduce SVG states to 50,000 marks in total");
    return { width, height, summary, marks };
  });
}

self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ result: await compute(data) });
  } catch (error) {
    self.postMessage({ error: `${data.engine}: ${error.message}` });
  }
};
