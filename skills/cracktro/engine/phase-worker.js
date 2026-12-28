// Batch work has no wall clock, WatchState queue or model-file input.
"use strict";
import "./sim.js";
import "./phase.js";
import "./phase-models.js";
import "./phase-analysis.js";
import "./phase-observations.js";
{
  const D = globalThis.CracktroDynamics;
  const report = (progress, preview) => postMessage({ progress, preview });
  self.onmessage = ({ data: { op, model, options = {}, args } }) => {
    try {
      let result;
      if (op === "observations") {
        if (!Object.hasOwn(D.observations, model) || !Array.isArray(args)) throw new Error("Unknown analysis");
        result = D.observations[model](...args);
      } else {
        if (!["run", "branch", "portrait", "basins", "ensemble", "sweep", "separatrix"].includes(op) ||
            typeof model !== "string" || !Object.hasOwn(D.models, model)) throw new Error("Unknown dynamics operation or model");
        if (op === "branch") result = D.branch(model, options.trace, options.step, options.changes);
        else if (op === "separatrix") result = D.separatrix(model, options.point, options);
        else if ((op === "portrait" || op === "basins") && options.size > 12) {
          const preview = D[op](model, { ...options, size: 8, streamlines: [] });
          report(.05, preview);
          result = D[op](model, options, p => report(.05 + .95 * p));
        } else result = D[op](model, options, report);
      }
      postMessage({ result });
    } catch (error) {
      postMessage({ error: error.message });
    }
  };
}
