// Only built-in files. Never turn a message field into a URL or executable code.
const scope = /** @type {typeof self & { importScripts(...files: string[]): void }} */ (self);
scope.importScripts("viz.js");
function load(engine) {
  switch (engine) {
    case "plot": scope.importScripts("plot.js"); return self.CracktroPlot;
    case "matrix": scope.importScripts("viz-matrix.js"); return self.CracktroMatrix;
    case "field": scope.importScripts("viz-contours.js", "viz-field.js"); return self.CracktroField;
    case "dynamics":
      scope.importScripts("plot.js", "viz-contours.js", "sim.js", "phase.js", "phase-models.js", "phase-analysis.js", "viz-dynamics.js");
      return self.CracktroDynamicsLayout;
    case "flow": scope.importScripts("viz-flow.js"); return self.CracktroFlow;
    case "hierarchy": scope.importScripts("viz-hierarchy.js"); return self.CracktroHierarchy;
    case "multivariate": scope.importScripts("plot.js", "viz-multivariate.js"); return self.CracktroMultivariate;
    case "sets": scope.importScripts("viz-sets.js"); return self.CracktroSets;
    case "math": scope.importScripts("plot.js", "viz-contours.js", "viz-math.js"); return self.CracktroMath;
    case "decision": scope.importScripts("plot.js", "viz-contours.js", "viz-decision.js"); return self.CracktroDecision;
    default: throw new TypeError("Unknown visualization engine");
  }
}
self.onmessage = ({ data: { engine, states, geometryOnly } }) => {
  try {
    const api = load(engine);
    let budget = 50000;
    const scenes = states.map(config => {
      const result = self.CracktroViz.validate(api.layout(config));
      if (!geometryOnly) return result;
      const { width, height, summary, marks } = result;
      if ((budget -= marks.length) < 0) throw new RangeError("CracktroViz: reduce SVG states to 50,000 marks in total");
      return { width, height, summary, marks };
    });
    self.postMessage({ scenes });
  } catch (error) {
    self.postMessage({ error: `${engine}: ${error.message}` });
  }
};
