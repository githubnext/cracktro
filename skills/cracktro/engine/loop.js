import { createApplier } from "./applier.js";
import { trackPosition } from "./worker/tracks.js";

/** Explicit application uniforms; u_time remains narrative time. */
export function ambientUniforms(frame, id) {
  const p = frame.ambient?.[id];
  if (!p) throw new Error(`Unknown ambient target ${id}`);
  return { u_ambientTime: frame.ambientTime, u_strength: p.strength, u_seed: p.seed, u_phase: p.phase,
    u_variation: p.variation, u_intensity: p.intensity, u_offset: [p.x,p.y,p.z], u_rotation: [p.rx,p.ry,p.rz],
    u_scale: p.scale, u_opacity: p.opacity };
}

/** Save and restore around each call. Translation units are a fraction of size. */
export function applyAmbient2D(ctx, pose, size = 1, x = 0, y = 0) {
  ctx.translate(x + pose.x * size, y + pose.y * size);
  ctx.rotate(pose.rz);
  ctx.scale(pose.scale, pose.scale);
  ctx.translate(-x, -y);
  ctx.globalAlpha *= pose.opacity;
}

/** Translate existing delay/duration cues in milliseconds to normalized progress tracks. */
export function cueTracks(cues) {
  const tracks = Object.create(null), bindings = Object.create(null);
  let endMs = 0;
  for (const [name, cue] of Object.entries(cues)) {
    const { delay = 0, duration, bezier } = cue ?? {};
    if (!/^[\w-]+$/.test(name) || !Number.isFinite(delay) || delay < 0 ||
        !Number.isFinite(duration) || duration < 0 || !Number.isFinite(delay + duration))
      throw new Error(`Invalid loop cue "${name}": expected a name and nonnegative delay and duration`);
    const end = delay + duration;
    endMs = Math.max(endMs, end);
    bindings[`--${name}`] = `track:${name}`;
    if (bezier !== undefined) {
      if (!Array.isArray(bezier) || bezier.length !== 4 || !bezier.every(Number.isFinite) ||
          bezier[0] < 0 || bezier[0] > 1 || bezier[2] < 0 || bezier[2] > 1)
        throw new Error(`Invalid cubic bezier for ${name}`);
    }
    if (bezier && duration > 0) {
      // Sample both axes once: the curve's x coordinate is elapsed time, not its parameter.
      tracks[name] = Array.from({ length: 65 }, (_, i) => {
        const t = i / 64, u = 1 - t;
        const axis = (a, b) => 3 * u * t * (u * a + t * b) + t ** 3;
        return { row: delay + duration * axis(bezier[0], bezier[2]), value: axis(bezier[1], bezier[3]), interp: "linear" };
      });
    } else tracks[name] = duration > 0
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
export function slideLoopDocuments(spec, id = "loop", ambient = spec.ambient) {
  if (typeof spec === "number") spec = { cues: { progress: { duration: spec } } };
  if ("operators" in spec) spec = graphSpec(spec);
  const { cues, bindings = {}, cycleMs, tracks, context } = spec;
  if (spec.graph !== undefined && (cues !== undefined || spec.bindings !== undefined || context !== undefined))
    throw new Error("Choose a graph or loop shorthand, not both");
  if (cues && tracks) throw new Error("Choose cues or tracks, not both");
  const converted = cues && cueTracks(cues);
  for (const name of Object.keys(converted?.bindings ?? {}))
    if (Object.hasOwn(bindings, name)) throw new Error(`Duplicate cue binding ${name}`);
  const stillMs = spec.stillMs ?? spec.graph?.stillMs ?? converted?.endMs ?? 0;
  const stepMs = spec.graph?.stepMs;
  if (stepMs !== undefined && (!Number.isFinite(stepMs) || stepMs <= 0 || cycleMs !== undefined))
    throw new Error("Expected positive stepMs without cycleMs");
  if (!Number.isFinite(stillMs) || stillMs < 0 || (cycleMs !== undefined && (!Number.isFinite(cycleMs) || cycleMs < 1)))
    throw new Error("Expected nonnegative stillMs and positive cycleMs");
  if (cycleMs !== undefined && cues) throw new Error("Use cycleMs for continuous bindings, not finite cues");
  let graph = spec.graph === undefined ? loopGraph({ ...converted?.bindings, ...bindings }, { id, context }) : spec.graph;
  if (spec.graph === undefined) graph.operators[id].params.host = true;
  if (ambient) {
    // A sibling root keeps the original host, StepRise slots and local timelines intact.
    let name = "ambient";
    while (Object.hasOwn(graph.operators, name) || graph.slides.some(s => s.id === name)) name += "_";
    graph = { ...graph, operators: { ...graph.operators, [name]: { op: "Ambient", params: ambient } },
      slides: [...graph.slides, { id: name, root: name, start: 0, duration: Number.MAX_VALUE }] };
  }
  return {
    graph, tracks: converted?.tracks ?? tracks ?? { version: 1, bpm: 120, rowsPerBeat: 4, tracks: {} },
    stillMs, endMs: converted?.endMs,
  };
}

/** Give a single-root graph a local timeline without requiring a second slide list. */
function graphSpec({ root, operators, version = 1, slides, transitions, tracks, cycleMs, stillMs, stepMs, content, ambient, ...extra }) {
  if (Object.keys(extra).length) throw new Error(`Unknown slide graph field: ${Object.keys(extra)[0]}`);
  if (root !== undefined && slides !== undefined) throw new Error("Choose a root or a local slide list, not both");
  if (!slides && !root) {
    const ids = Object.keys(operators ?? {});
    if (ids.length !== 1) throw new Error("Specify the root of a multi-operator slide graph");
    root = ids[0];
  }
  const graph = { version, operators, transitions: transitions ?? [],
    slides: slides ?? [{ id: root, root, start: 0, duration: Number.MAX_VALUE }] };
  if (content !== undefined) graph.content = content;
  if (stepMs !== undefined) graph.stepMs = stepMs;
  if (stillMs !== undefined) graph.stillMs = stillMs;
  return { graph, tracks, cycleMs, stillMs };
}

/** Drive a paused graph from the slide clock; never start an independent playback clock. */
export function slideLoop(root, spec, { onError, reducedMotion, animationLoops, captureFrame = false, frameAnimations = false, steps,
  ambient = spec.ambient, ambientElements, ambientInputs, observations, starts = [] }) {
  const { graph, tracks, stillMs, endMs: cueEnd } = slideLoopDocuments(spec, "loop", ambient);
  const position = trackPosition(tracks);
  const continuous = !!ambient || Object.values(graph.operators).some(node => node.op === "Ambient");
  const flushOnTick = continuous || !!observations;
  let restoreSteps = starts.length > 0;
  const stepMs = graph.stepMs;
  if (stepMs && !steps) throw new Error("Step timing requires a slide steps() hook");
  let endMs = stepMs ? stillMs : cueEnd;
  const limit = spec.cycleMs === undefined ? Infinity : animationLoops() * spec.cycleMs - 1;
  let requested, requestedMotion, requestedInputs, applied, appliedMotion, pending, failure, frame;
  const matches = inputs => !observations || observations.channels.every(key => frame?.values[key] === inputs[key]);
  const player = createApplier(root, {
    ambientElements,
    // Apply CSS and deliver the matching renderer snapshot in one deck tick.
    // Export suspends deck ticks, so the applier drains its own still request.
    autoApply: flushOnTick ? () => !!pending : undefined,
    onApplied(t, values, slots) {
      applied = t;
      if (continuous) {
        const clock = slots.find(s => s.ambient === "");
        appliedMotion = clock ? values[clock.slot] : -1;
      }
      if (captureFrame || observations) {
        // The transport recycles its buffer immediately after this callback.
        const vars = Object.create(null);
        const nodes = Object.create(null);
        nodes[0] = vars;
        const motion = continuous && Object.create(null);
        for (const { slot, prop, id, ambient } of slots) {
          if (ambient === undefined) (nodes[id] ??= Object.create(null))[prop] = values[slot];
          else if (ambient) (motion[ambient] ??= Object.create(null))[prop.slice("--ambient-".length)] = values[slot];
        }
        for (const node of Object.values(nodes)) Object.freeze(node);
        if (motion) for (const pose of Object.values(motion)) Object.freeze(pose);
        frame = Object.freeze({ t, ...position(t), values: vars, nodes: Object.freeze(nodes),
          ...(motion && { ambientTime: Math.max(0, appliedMotion), ambient: Object.freeze(motion) }) });
      }
      if (pending && t === pending.t && (!continuous || appliedMotion === -1) && matches(requestedInputs)) {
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
    player.load(graph, tracks, observations?.channels);
  } catch (error) {
    player.destroy();
    throw error;
  }
  function readSteps() {
    const [done, total] = steps();
    if (!Number.isSafeInteger(total) || total < 0 || total > 4096 ||
        !Number.isSafeInteger(done) || done < 0 || done > total)
      throw new RangeError("Invalid slide step count");
    return { done, total };
  }
  function sample(ms, stepTimes, motion, inputs = observations?.read()) {
    if (observations && !inputs) return;
    const t = ms / 1000;
    if ((requested !== t || requestedMotion !== motion || requestedInputs !== inputs || stepTimes || pending) && !failure) {
      requested = t;
      requestedMotion = motion;
      requestedInputs = inputs;
      player.seek(t, stepTimes, motion, inputs ?? (motion == null ? undefined : ambientInputs?.()));
    }
  }
  return {
    get held() {
      return applied !== undefined && (stepMs ? applied === endMs / 1000 : applied === limit / 1000);
    },
    tick(elapsedMs) {
      if (!pending) {
        if (flushOnTick) player.flush();
        const reduced = reducedMotion();
        const ms = Math.max(0, elapsedMs);
        const motion = continuous ? reduced ? null : ms / 1000 : undefined;
        if (stepMs) {
          const { done } = readSteps();
          const changed = restoreSteps || starts.length !== done;
          if (done < starts.length) starts.length = done;
          while (starts.length < done) starts.push(ms / 1000);
          endMs = Math.max(stillMs, starts.length ? starts.at(-1) * 1000 + stepMs : 0);
          sample(reduced ? endMs : Math.min(endMs, ms), changed || (observations && requested === undefined) ? starts : undefined, motion);
          restoreSteps = false;
        } else sample(reduced ? stillMs : Math.min(frameAnimations ? limit : endMs ?? limit, ms), undefined, motion);
      }
      return failure ? undefined : frame;
    },
    remaining(elapsedMs) {
      if (failure) return 0;
      const reduced = reducedMotion();
      const left = reduced ? 0 : (endMs ?? 0) - elapsedMs;
      if (left > 0) return left;
      const finalMs = reduced && !stepMs ? stillMs : endMs;
      return applied === undefined || (finalMs !== undefined && (frameAnimations && !reduced ? applied < finalMs / 1000 : applied !== finalMs / 1000)) ||
        (continuous && reduced && appliedMotion !== -1) ? 1 : 0;
    },
    still() {
      if (failure) return Promise.reject(failure);
      if (pending) return pending.promise.then(() => frame);
      const inputs = observations?.read();
      if (observations && !inputs) return Promise.reject(new Error("No accepted simulation sample for still"));
      // Use a distinct final timestamp so an in-flight seek cannot acknowledge an export.
      const finalMs = stepMs ? endMs + stepMs : stillMs;
      if (!stepMs && requested === finalMs / 1000 && applied === requested && requestedInputs === inputs && matches(inputs) &&
          (!continuous || (requestedMotion === null && appliedMotion === -1))) return Promise.resolve(frame);
      const finalSteps = stepMs ? Array(readSteps().total).fill(0) : undefined;
      restoreSteps = !!finalSteps;
      const promise = new Promise((resolve, reject) => { pending = { resolve, reject, t: finalMs / 1000 }; });
      pending.promise = promise;
      sample(finalMs, finalSteps, continuous ? null : undefined, inputs);
      return pending.promise.then(() => frame);
    },
    destroy() {
      pending?.reject(new DOMException("Slide loop stopped", "AbortError"));
      player.destroy();
    },
  };
}

if (typeof window !== "undefined") Object.assign(window, { CracktroSlideLoop: slideLoop });
