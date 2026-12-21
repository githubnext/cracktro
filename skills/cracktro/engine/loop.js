import { createApplier } from "./applier.js";

/** Translate existing delay/duration cues in milliseconds to normalized progress tracks. */
export function cueTracks(cues) {
  const tracks = Object.create(null), bindings = Object.create(null);
  let endMs = 0;
  for (const [name, cue] of Object.entries(cues)) {
    const { delay = 0, duration } = cue ?? {};
    if (!/^[\w-]+$/.test(name) || !Number.isFinite(delay) || delay < 0 ||
        !Number.isFinite(duration) || duration < 0 || !Number.isFinite(delay + duration))
      throw new Error(`Invalid loop cue "${name}": expected a name and nonnegative delay and duration`);
    const end = delay + duration;
    endMs = Math.max(endMs, end);
    bindings[`--${name}`] = `track:${name}`;
    tracks[name] = duration > 0
      ? [{ row: delay, value: 0, interp: "linear" }, { row: end, value: 1 }]
      : [...(delay > 0 ? [{ row: 0, value: 0, interp: "step" }] : []), { row: delay, value: 1 }];
  }
  return { bindings, tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks }, endMs };
}

/** Build a clock-driven layer without shipping callbacks or source text to the worker. */
export function loopGraph(bindings, { id = "loop", duration = Number.MAX_VALUE, context = {} } = {}) {
  const variables = { ...context };
  for (const [name, source] of Object.entries(bindings)) {
    if (typeof source !== "string") throw new TypeError(`Expected expression or track reference for ${name}`);
    variables[name] = /^(expr|track):/.test(source) ? source : `expr:${source}`;
  }
  return {
    version: 1,
    operators: { [id]: { op: "Loop", params: { host: false }, context: variables } },
    slides: [{ id, root: id, start: 0, duration }],
    transitions: [],
  };
}

/**
 * Bind a host's presentation clock to a graph. No host frame callback is required.
 * @param {HTMLElement} root
 * @param {Record<string,string>} bindings
 * @param {Parameters<typeof createApplier>[1] & {tracks?:import("./protocol.js").TrackDoc,
 * id?:string,duration?:number,context?:Record<string,string|number>}} [options]
 */
export function createLoop(root, bindings, { tracks: score, id, duration, context, ...options } = {}) {
  const { graph, tracks } = slideLoopDocuments({ bindings, tracks: score, context }, id);
  if (duration !== undefined) graph.slides[0].duration = duration;
  const player = createApplier(root, options);
  player.load(graph, tracks);
  return player;
}

/** Convert a slide's declarative timing to standalone graph and score documents. */
export function slideLoopDocuments(spec, id = "loop") {
  const { cues, bindings = {}, cycleMs, tracks, context } = spec;
  if (spec.graph !== undefined && (cues !== undefined || spec.bindings !== undefined || context !== undefined))
    throw new Error("Choose a graph or loop shorthand, not both");
  if (cues && tracks) throw new Error("Choose cues or tracks, not both");
  const converted = cues && cueTracks(cues);
  for (const name of Object.keys(converted?.bindings ?? {}))
    if (Object.hasOwn(bindings, name)) throw new Error(`Duplicate cue binding ${name}`);
  const stillMs = spec.stillMs ?? converted?.endMs ?? 0;
  if (!Number.isFinite(stillMs) || stillMs < 0 || (cycleMs !== undefined && (!Number.isFinite(cycleMs) || cycleMs < 1)))
    throw new Error("Expected nonnegative stillMs and positive cycleMs");
  if (cycleMs !== undefined && cues) throw new Error("Use cycleMs for continuous bindings, not finite cues");
  const graph = spec.graph === undefined ? loopGraph({ ...converted?.bindings, ...bindings }, { id, context }) : spec.graph;
  if (spec.graph === undefined) graph.operators[id].params.host = true;
  return {
    graph, tracks: converted?.tracks ?? tracks ?? { version: 1, bpm: 120, rowsPerBeat: 4, tracks: {} },
    stillMs, endMs: converted?.endMs,
  };
}

/** Drive a paused graph from the slide clock; never start an independent playback clock. */
export function slideLoop(root, spec, { onError, reducedMotion, animationLoops }) {
  const { graph, tracks, stillMs, endMs } = slideLoopDocuments(spec);
  const limit = spec.cycleMs === undefined ? (endMs ?? Infinity) : animationLoops() * spec.cycleMs - 1;
  let requested, applied, pending, failure;
  const player = createApplier(root, {
    onApplied(t) {
      applied = t;
      if (pending && t === stillMs / 1000) {
        pending.resolve();
        pending = undefined;
      }
    },
    onError(event) {
      const message = event && typeof event === "object" && "message" in event ? String(event.message) : "Slide worker failed";
      failure = new Error(message, { cause: event });
      pending?.reject(failure);
      pending = undefined;
      onError(failure);
    },
  });
  try {
    player.load(graph, tracks);
  } catch (error) {
    player.destroy();
    throw error;
  }
  function sample(ms) {
    const t = ms / 1000;
    if (requested !== t && !failure) {
      requested = t;
      player.seek(t);
    }
  }
  return {
    tick(elapsedMs) {
      if (!pending) sample(reducedMotion() ? stillMs : Math.min(limit, Math.max(0, elapsedMs)));
    },
    remaining(elapsedMs) {
      if (failure) return 0;
      const left = reducedMotion() ? 0 : (endMs ?? 0) - elapsedMs;
      if (left > 0) return left;
      const finalMs = reducedMotion() ? stillMs : endMs;
      return applied === undefined || (finalMs !== undefined && applied !== finalMs / 1000) ? 1 : 0;
    },
    still() {
      if (failure) return Promise.reject(failure);
      if (requested === stillMs / 1000 && applied === requested) return Promise.resolve();
      if (!pending) {
        const promise = new Promise((resolve, reject) => { pending = { resolve, reject }; });
        pending.promise = promise;
      }
      sample(stillMs);
      return pending.promise;
    },
    destroy() {
      pending?.reject(new DOMException("Slide loop stopped", "AbortError"));
      player.destroy();
    },
  };
}

if (typeof window !== "undefined") Object.assign(window, { CracktroSlideLoop: slideLoop });
