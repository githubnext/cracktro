/** Build a clock-driven layer without shipping callbacks or source text to the worker. */
export function loopGraph(bindings, { id = "loop", duration = Number.MAX_VALUE, context = {} } = {}) {
  const variables = { ...context };
  for (const [name, source] of Object.entries(bindings))
    variables[name] = /^(expr|track):/.test(source) ? source : `expr:${source}`;
  return {
    version: 1,
    operators: { [id]: { op: "Loop", context: variables } },
    slides: [{ id, root: id, start: 0, duration }],
    transitions: [],
  };
}
