/* global CracktroSim */
import { loadShaderLayer } from "./shaders.js";
import { createProgram, prepareShader } from "./shader-program.js";
import { Renderer, Scene } from "./cracktro3d.js";
import { presets } from "./shader-presets.js";
import { slideLoop } from "./loop.js";

function pixels(gl) {
  const data = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
  gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, data);
  return data;
}

export async function effects(host, check, event) {
  const layer = await loadShaderLayer(host, { shader: "flow", bind: { intensity: "--load" } });
  const canvas = host.querySelector("canvas"), gl = canvas.getContext("webgl");
  const seek = t => layer.tick(999999, { t, values: { "--load": t } });
  seek(.75);
  const direct = pixels(gl);
  const same = () => pixels(gl).every((value, i) => Math.abs(value-direct[i]) <= 2);
  seek(0);
  check(!same(), "flow did not respond to graph sample");
  seek(.25); seek(.5); seek(.75);
  check(same(), "sequential playback differed from direct seek");
  const loss = gl.getExtension("WEBGL_lose_context");
  const lost = event(canvas, "webglcontextlost");
  loss.loseContext(); await lost;
  check(!host.hasAttribute("data-rendered"), "shader loss hid fallback");
  await new Promise(resolve => setTimeout(resolve, 0));
  const restored = event(canvas, "webglcontextrestored");
  loss.restoreContext(); await restored;
  check(host.hasAttribute("data-rendered") && same(), "restore did not replay applied sample");
  layer.dispose(); layer.dispose();
  check(!host.querySelector("canvas"), "shader not released");

  const worker = CracktroSim.create({ model: "../sim/work-queue.js", seed: 7,
    config: { workers: 3, arrivalRate: 3, serviceRate: .5 } });
  try {
    await worker.ready;
    const delivered = new Promise(resolve => worker.subscribe(s => { if (s.position.step === 40) resolve(s); }));
    await worker.seek({ step: 40 });
    const accepted = await delivered;
    const state = accepted.state;
    let snapshot;
    const view = await loadShaderLayer(host, { shader: { fragment: "./shader-snapshot.frag" },
      params: { stats: [0,0], recent: [0,0,0], u_ambientTime: 0 } }, {
      snapshot: () => snapshot,
      adapt: ({ state }, frame) => ({ stats: [state.queued, frame.ambient.marker.strength],
        recent: state.queueHistory.slice(-3), u_ambientTime: frame.ambientTime }),
    });
    let weight = .25, failure;
    const marker = document.createElement("i");
    const loop = slideLoop(host, {
      cues: { enter: { duration: 500 } },
      ambient: { intensity: "normal", targets: { marker: { type: "pulse", bind: { weight: "--idle" } } } },
    }, { captureFrame: true, reducedMotion: () => false, onError: error => { failure = error; },
      ambientElements: new Map([["marker", marker]]), ambientInputs: () => ({ "--idle": weight }) });
    async function applied(ms) {
      for (let i = 0; i < 120; i++) {
        const sample = loop.tick(ms);
        if (failure) throw failure;
        if (sample?.ambientTime === ms / 1000) return sample;
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
      throw new Error(`Missing applied ambient frame at ${ms} ms`);
    }
    try {
      const sample = await applied(1000);
      view.tick(0, sample);
      check(!host.hasAttribute("data-rendered"), "missing observation displayed as data");
      snapshot = accepted;
      const context = host.querySelector("canvas").getContext("webgl");
      function verify(frame, green, alpha) {
        view.tick(0, frame);
        const rgba = pixels(context);
        const strength = Number(marker.style.getPropertyValue("--ambient-strength"));
        check(Math.abs(rgba[1]-255*strength) <= 1, "DOM and shader displayed different ambient frames");
        check(frame.t === .5 && Math.abs(rgba[0]-255*state.queued/32) <= 1 && Math.abs(rgba[1]-green) <= 1 &&
          Math.abs(rgba[2]-255*state.queueHistory.at(-3)/32) <= 1 && Math.abs(rgba[3]-alpha) <= 1 &&
          worker.position.step === 40, "snapshot or adapter mismatch");
      }
      verify(sample, 64, 159);
      weight = .75;
      loop.tick(2000);
      // Hold the presenter between ticks while the next worker reply arrives.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      verify(sample, 64, 159);
      verify(await applied(2000), 191, 191);
      verify(await loop.still(), 0, 128);
    } finally { loop.destroy(); view.dispose(); }
  } finally { await worker.close(); }

  const target = document.createElement("canvas");
  const ctx = target.getContext("webgl2", { preserveDrawingBuffer: true });
  for (const shader of Object.keys(presets)) {
    const bind = shader === "surface" ? { elevation: "--height" } : {};
    const sources = await prepareShader({ shader, bind }, { material: true });
    const scene = new Scene({ camera: { position: [0,0,3] }, materials: { paint: { program: shader } },
      objects: [{ id: "face", geometry: "plane", material: "paint", instances: 1 }] });
    scene.nodes.get("face").instance(0, [0,0,0]);
    scene.nodes.get("face").count = 1;
    const renderer = new Renderer(target, scene, { programs: new Map([[shader, sources]]) });
    const program = renderer.programs.get(shader);
    check(program.attributes.get("position").location === 0 && program.uniforms.get("world").type === ctx.FLOAT_MAT4,
      "reflection missing");
    renderer.render({ t: .25, values: { "--height": .1 } });
    const rgba = pixels(ctx), error = ctx.getError();
    check(!error && rgba.some((x, i) => i%4 === 1 && x > 50), `material failed: ${shader}, GL ${error}`);
    if (shader === "surface") {
      renderer.render({ t: .25, values: { "--height": .4 } });
      const next = pixels(ctx);
      check(next.some((x, i) => i%4 === 3 && x !== rgba[i]), "vertex displacement left the silhouette unchanged");
      for (const value of [NaN, Infinity, [1,2]]) {
        let message;
        try { program.set(sources.names.elevation, value); }
        catch (error) { message = error.message; }
        check(message?.includes("finite float"), "invalid scalar uniform accepted");
      }
    }
    renderer.dispose();
    check(!ctx.isProgram(program.handle), "material program leaked");
  }
  const sources = await prepareShader({ shader: "surface" }, { material: true });
  for (const [fragment, expected] of [
    [sources.fragment.replace("sin(", "unknownFunction("), "terrain fragment node wave"],
    [sources.fragment.replace("300 es", "100"), "expected GLSL ES 300 es"],
    [sources.fragment.replaceAll("uv", "unmatched"), "terrain link"],
  ]) {
    let diagnostic;
    try { createProgram(ctx, { ...sources, fragment }, "terrain", "300 es"); }
    catch (error) { diagnostic = error.message; }
    check(diagnostic?.includes(expected), `missing ${expected}: ${diagnostic}`);
  }
}
