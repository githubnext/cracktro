// One graph observation per sample, including backward seeks and final export.
(() => {
  "use strict";
  const D = globalThis.CracktroDynamics;
  const { positive, count, check, reached } = D.numeric;
  const fraction = n => {
    check(Number.isFinite(n) && n >= 0 && n <= 1, "expected a fraction in [0,1]");
    return n;
  };
  function placement(element, event, bounds) {
    const { left, top, width, height } = element.getBoundingClientRect();
    const x = fraction((event.clientX - left) / width), y = fraction(1 - (event.clientY - top) / height);
    return [x, y].map((v, i) => globalThis.CracktroPlot.linear([0, 1], bounds[i]).position(v));
  }
  function playback(traces, { duration = 8000, render, controller = () => globalThis.CracktroDeck.deck() } = {}) {
    positive(duration, "duration");
    let selected = 0, history = 100001, camera = 0, field = 1, analysis = 1, revision = 0;
    let inspect;
    const schema = trace => JSON.stringify([trace.variables.map(v => [v.name, v.unit]),
      Object.keys(trace.samples[0].parameters ?? {}).sort()]);
    function replace(next) {
      count(next.length, 1024, "traces");
      const reference = next[0].samples;
      count(reference.length, 100001, "samples", 2);
      check(next.length * reference.length <= 1100000, "reduce playback size");
      for (const trace of next) {
        check(schema(trace) === schema(traces[0]) && trace.samples.length === reference.length &&
          trace.samples.every(({ t }, i) => Number.isFinite(t) && t === reference[i].t && (!i || reference[i - 1].t < t)),
        "align time samples, state variables and parameters before playback");
      }
      traces = next;
      selected = Math.min(selected, next.length - 1);
      if (!revision) analysis = 1;
      revision++;
    }
    if (typeof traces === "string") {
      // Declare graph inputs from model metadata before the first worker result.
      const model = D.numeric.model(traces);
      traces = [{ variables: model.variables, samples: [{ t: 0, x: model.initial, parameters: D.numeric.parameters(model) }] }];
      analysis = 0;
    } else replace(traces);
    function inputs({ t, capture, reduced } = { t: 0 }) {
      const progress = !capture && reduced && inspect !== undefined ? inspect : Math.min(1, t * 1000 / duration);
      const { variables, samples } = traces[selected], first = samples[0];
      const target = first.t + progress * (samples.at(-1).t - first.t);
      let i = 0, hi = samples.length;
      while (i + 1 < hi) {
        const mid = (i + hi) >> 1;
        if (progress === 1 || reached(samples, mid, target)) i = mid;
        else hi = mid;
      }
      const at = samples[i];
      const values = { "--simulationTime": at.t, "--progress": progress, "--sampleIndex": i,
        "--selectedTrajectory": selected, "--intervention": Number(!!at.event), "--history": history,
        "--cameraProjection": camera, "--fieldVisibility": field, "--analysisProgress": analysis, "--traceRevision": revision };
      variables.forEach(({ name }, j) => {
        const key = /^[A-Za-z][\w-]*$/.test(name) ? name : j;
        values[`--state-${key}`] = at.x[j];
        values[`--initial-${key}`] = first.x[j];
      });
      for (const [name, v] of Object.entries(at.parameters ?? {})) values[`--parameter-${name}`] = v;
      return values;
    }
    const signals = { phaseClock: duration };
    for (const key of Object.keys(inputs({ t: 0 }))) signals[key.slice(2)] = { source: "input", key };
    const graph = {
      signals, inputs, stillMs: duration,
      render(frame) {
        const v = frame.values;
        if (!revision || v["--traceRevision"] !== revision) return;
        const index = v["--sampleIndex"], trace = traces[v["--selectedTrajectory"]];
        render?.({ frame, traces, trace, index, sample: trace.samples[index] });
      },
    };
    function seek(progress) {
      inspect = fraction(progress);
      controller().controlGraph("seek", progress * duration);
    }
    return {
      graph, replace, seek,
      pause() { controller().controlGraph("pause"); },
      play() { inspect = undefined; controller().controlGraph("resume"); },
      reset() { selected = 0; seek(0); },
      set(options) {
        selected = count(options.selected ?? selected, traces.length - 1, "selected", 0);
        history = count(options.history ?? history, 100001, "history");
        camera = fraction(options.camera ?? camera);
        field = fraction(options.field ?? field);
        analysis = fraction(options.analysis ?? analysis);
      },
    };
  }
  function interpolate(from, to, progress) {
    fraction(progress);
    return Object.fromEntries(Object.entries(from).map(([key, value]) => {
      check(Number.isFinite(value) && Number.isFinite(to[key]), `expected endpoints for ${key}`);
      return [key, (1 - progress) * value + progress * to[key]];
    }));
  }
  Object.assign(D, { playback, placement, interpolate });
})();
