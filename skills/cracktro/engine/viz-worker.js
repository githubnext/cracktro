// Only built-in files. Never turn a message field into a URL or executable code.
const scope = /** @type {typeof self & { importScripts(...files: string[]): void }} */ (self);
scope.importScripts("viz.js");
// Classic engine scripts register here, never on the presentation window.
/** @type {Partial<CracktroViz.Engines> & { contours?: typeof import("./viz-contours.js") }} */
const vizModules = {};
function load(engine) {
  switch (engine) {
    case "plot": scope.importScripts("viz-plot.js"); break;
    case "matrix": scope.importScripts("viz-matrix.js"); break;
    case "field": scope.importScripts("viz-contours.js", "viz-field.js"); break;
    case "dynamics":
      scope.importScripts("viz-plot.js", "viz-contours.js", "phase.js", "phase-models.js", "phase-analysis.js", "viz-dynamics.js");
      break;
    case "flow": scope.importScripts("viz-flow.js"); break;
    case "hierarchy": scope.importScripts("viz-hierarchy.js"); break;
    case "multivariate": scope.importScripts("viz-plot.js", "viz-multivariate.js"); break;
    case "sets": scope.importScripts("viz-sets.js"); break;
    case "math": scope.importScripts("viz-plot.js", "viz-contours.js", "viz-math.js"); break;
    case "decision": scope.importScripts("viz-plot.js", "viz-contours.js", "viz-decision.js"); break;
    default: throw new TypeError("Unknown visualization engine");
  }
  return vizModules[engine];
}

const transforms = {
  plot: ["domain", "scale", "coordinates", "bin", "group", "stack", "facet", "quantile", "ecdf", "kde",
    "dot", "line", "area", "rectangle", "interval", "placeLabels"],
  field: ["sample", "advect", "heightField", "fromPde1d", "fromPhysics2d"],
  hierarchy: ["partition"], multivariate: ["project", "invert"], sets: ["intersection", "intersections"],
};

function compute({ engine, states, config, method, args }) {
  const api = load(engine);
  if (method !== undefined) {
    if (!transforms[engine]?.includes(method) || !Array.isArray(args))
      throw new TypeError(`Unknown visualization transform ${method}`);
    return api[method](...args);
  }
  const layout = input => self.CracktroViz.validate(api.layout(input));
  if (!states) return layout(config);
  let budget = 50000;
  return states.map(input => {
    const { width, height, summary, marks } = layout(input);
    if ((budget -= marks.length) < 0) throw new RangeError("CracktroViz: reduce SVG states to 50,000 marks in total");
    return { width, height, summary, marks };
  });
}

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ result: compute(data) });
  } catch (error) {
    self.postMessage({ error: `${data.engine}: ${error.message}` });
  }
};
