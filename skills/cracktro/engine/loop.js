import { createApplier } from "./applier.js";

/** Build a clock-driven layer without shipping callbacks or source text to the worker. */
export function loopGraph(bindings, { id = "loop", duration = Number.MAX_VALUE, context = {} } = {}) {
  const variables = { ...context };
  for (const [name, source] of Object.entries(bindings))
    variables[name] = /^(expr|track):/.test(source) ? source : `expr:${source}`;
  return {
    version: 1,
    operators: { [id]: { op: "Loop", params: { host: false }, context: variables } },
    slides: [{ id, root: id, start: 0, duration }],
    transitions: [],
  };
}

/** Bind a host's presentation clock to a graph. No host frame callback is required. */
export function createLoop(root, bindings, { tracks = { version: 1, bpm: 120, rowsPerBeat: 4, tracks: {} },
  id = "loop", duration = Number.MAX_VALUE, context = {}, ...options } = {}) {
  const graph = loopGraph(bindings, { id, duration, context });
  graph.operators[id].params.host = true;
  const player = createApplier(root, options);
  player.load(graph, tracks);
  return player;
}
