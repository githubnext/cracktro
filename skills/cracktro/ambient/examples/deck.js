/* global CracktroDeck, CracktroSim */
import { ambientUniforms, applyAmbient2D } from "../../engine/loop.js";
import { ambientInstance } from "../../engine/operators/Ambient.js";

const { h, s, stepper, scene3D } = CracktroDeck;
const colors = ["#a4a4fe", "#74edcd", "#ffc079"];
const bench = new URLSearchParams(location.search).has("bench");
const idle = ["breathe", "hover", "glance"].map(type => ({ type, bind: { intensity: "--gain", weight: "--idle" } }));
function study(id, number, title, accent, copy, description) {
  const art = h("div", { class: "art", role: "img", "aria-label": description });
  const status = h("output");
  const intensity = h("input", { type: "range", min: 0, max: 100, value: 65 });
  const el = h("section", { class: "slide standby" },
    h("header", {}, h("span", {}, "On standby   /   Motion studies"), `0${number}   /   ${id.replaceAll("-", " ")}`),
    h("div", { class: "copy" }, h("h1", {}, title, h("em", {}, accent)), h("p", {}, copy), status), art,
    h("footer", {}, h("label", {}, "Intensity", intensity), "Q   /   Toggle all motion"));
  const signals = { "--gain": .65, "--idle": 1 };
  intensity.oninput = () => { signals["--gain"] = +intensity.value / 100; };
  const slide = { id, group: "dark", el, ambient: { seed: 42, intensity: "normal" }, ambientInputs: () => signals };
  return { art, status, slide, signals };
}

function waiting(spatial) {
  const { slide, art, status, signals } = study(spatial ? "waiting-3d" : "waiting-svg", spatial ? 2 : 1,
    "Waiting", "for work.", spatial ? "The same gestures, now on groups of solid shapes. The camera stays still."
      : "Three agents share one clock. Each takes a breath at a different moment.",
    "Three floating agents with different colors, each above its own docking station.");
  const steps = stepper(1, { el: slide.el, onStep(i) {
    signals["--idle"] = 1 - i;
    status.textContent = i ? "Assigned  /  holding position" : "Idle  /  press → to assign";
  } });
  slide.graph = { operators: { lift: { op: "StepRise" } }, stepMs: 600,
    tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
      reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 600, value: .38 }],
    } } };
  if (!spatial) {
    art.append(s("svg", { viewBox: "0 0 1080 720" }, colors.map((fill,i) =>
      s("g", { transform: `translate(${180 + 360*i} 345)` },
        s("ellipse", { cy: 204, rx: 145, ry: 34, fill: "#0c1621", stroke: fill, "stroke-width": 3 }),
        s("g", { style: { translate: "0 calc(-38px * var(--reveal-1, 0) / .38)" } },
          s("g", { id: `agent${i}`, ambient: idle, fill, style: { transformOrigin: "50% 85%" } },
            s("path", { d: "M0 -145V-191", stroke: fill, "stroke-width": 10 }),
            s("circle", { cy: -197, r: 18 }),
            s("rect", { x: -82, y: 32, width: 164, height: 106, rx: 50 }),
            s("rect", { x: -142, y: -157, width: 284, height: 216, rx: 84 }),
            s("rect", { x: -115, y: -119, width: 230, height: 134, rx: 64, fill: "#122032" }),
            [-43,43].map(cx => s("rect", { x: cx-12, y: -79, width: 24, height: 55, rx: 12 })),
            s("circle", { cy: 96, r: 12, fill: "#142335" })))))));
    return { ...slide, ...steps };
  }
  art.append(h("p", {}, art.getAttribute("aria-label")));
  const objects = colors.flatMap((color,i) => {
    const x = (i-1)*3.55;
    return [
      { id: `dock${i}`, geometry: "cylinder", position: [x,-1.95,0], scale: [2.8,.11,2.8], color },
      { id: `agent${i}`, ambient: idle, position: [x,0,0], pivot: [0,-1,0], bind: { "position.y": "--reveal-1" },
        children: [
          { id: `head${i}`, geometry: "sphere", scale: [3,2.45,2.35], position: [0,.36,0], color },
          { id: `visor${i}`, geometry: "sphere", scale: [2.34,1.64,1], position: [0,.36,.74], color: "#152638" },
          ...[-.42,.42].map(dx => ({ id: `eye${i}:${dx}`, geometry: "sphere", position: [dx,.38,1.2], scale: [.24,.58,.23], color, material: "unlit" })),
          { id: `mast${i}`, geometry: "cylinder", scale: [.09,.54,.09], position: [0,1.75,0], color },
          { id: `lamp${i}`, geometry: "sphere", scale: [.35,.35,.35], position: [0,2,0], color },
          { id: `body${i}`, geometry: "sphere", scale: [1.68,1.4,1.52], position: [0,-.82,0], color },
        ] },
    ];
  });
  const view = scene3D(slide.el, { objects, camera: { type: "orthographic", position: [0,2,10], height: 7.4 } }, { host: art });
  return { ...slide, ...steps, ...view, enter(dir) { steps.enter(dir); return view.enter(dir); } };
}

function factory() {
  const { art, status, slide, signals } = study("factory", 3, "Load", "shows up.",
    "Step through a simulated queue. Busy machines vibrate. The counts come from the model, not the motion.",
    "Three machines. Green means occupied; grey means idle.");
  const machines = colors.map((_,i) => {
    const bind = { intensity: "--gain", weight: `--busy-${i}` };
    signals[bind.weight] = 0;
    return h("i", { id: `motor${i}`, ambient: { type: "vibrate", bind } },
      h("b", { id: `lamp${i}`, ambient: { type: "pulse", amplitude: .12, bind } }));
  });
  art.append(h("div", { class: "machine" }, machines));
  const checkpoints = [0, 2, 40];
  let queue, pending;
  function fail(error) {
    status.textContent = "Queue unavailable";
    pending?.resolve();
    console.error(error);
  }
  function seek(i) {
    if (!queue) return;
    status.textContent = "Sampling queue…";
    pending = Promise.withResolvers();
    const current = queue;
    queue.seek({ step: checkpoints[i] }).catch(error => { if (current === queue) fail(error); });
  }
  const steps = stepper(2, { el: slide.el, onStep: seek });
  return CracktroSim.attach({ ...slide, ...steps,
    enter(dir) {
      queue = undefined;
      pending = Promise.withResolvers();
      status.textContent = "Sampling queue…";
      steps.enter(dir);
    },
    leave() { queue = undefined; pending.resolve(); },
    remaining: () => status.textContent === "Sampling queue…" ? 1 : 0,
    still: () => pending.promise,
  }, { autostart: false, sims: { line: { model: new URL("../../sim/work-queue.js", import.meta.url).href,
    seed: 7, config: { workers: 3, arrivalRate: 3, serviceRate: .5 } } },
    ready({ line }) {
      if (line.status === "FAILED") return fail(line.error);
      queue = line;
      line.onFrame(({ state, position, runId }) => {
        if (line !== queue || runId !== line.runId || position.step !== checkpoints[steps.current()]) return;
        machines.forEach((el,i) => {
          el.dataset.on = String(i < state.busy);
          signals[`--busy-${i}`] = +(i < state.busy);
        });
        status.textContent = `${state.busy} busy  /  ${state.queued} waiting`;
        pending.resolve();
      });
      seek(steps.current());
    },
  });
}

function population(gpu = false, count = 2400) {
  const { slide, art, status } = study(gpu ? `gpu-${count}` : "population", 4, "A living", "population.",
    "One orbit drives the whole field. Each dot turns that shared motion in its own direction.",
    "A decorative spiral of violet, mint and amber particles.");
  status.textContent = `${count.toLocaleString("en-US")} particles  /  ${gpu ? "WebGL2" : "Canvas"}`;
  slide.ambient.targets = { field: { type: "orbit", amplitude: .04, bind: { intensity: "--gain" } } };
  let points;
  function field(pose) {
    return points ??= Array.from({ length: count }, (_, i) => {
      const angle = i*2.399963, radius = Math.sqrt(i/count);
      const { phase, gain } = ambientInstance(pose, `spiral-${i}`);
      return { x: radius*Math.cos(angle), y: radius*Math.sin(angle), phase, gain,
        c: gain*Math.cos(phase), s: gain*Math.sin(phase) };
    });
  }
  if (gpu) {
    const vertex = `#version 300 es
      layout(location=2) in mat4 instance;
      uniform mat4 viewProjection;
      uniform float dx, dy;
      out vec3 tint;
      void main() {
        vec2 offset = mat2(instance)*vec2(dx,dy);
        gl_Position = viewProjection*(instance[3]+vec4(offset,0.,0.));
        gl_PointSize = 5.;
        tint = vec3(.5,.9,.8);
      }`;
    const fragment = `#version 300 es
      precision highp float;
      in vec3 tint;
      out vec4 pixel;
      void main() { pixel=vec4(tint,1.); }`;
    art.append(h("p", {}, "Instancing requires WebGL2."));
    return { ...slide, ...scene3D(slide.el, {
      camera: { type: "orthographic", position: [0,0,3], height: 2.2 },
      materials: { dots: { program: "swarm", uniforms: { dx: 0, dy: 0 } } },
      objects: [{ id: "dots", geometry: "points", instances: count, material: "dots" }],
    }, { host: art, programs: new Map([["swarm", { vertex, fragment }]]),
      update({ nodes }, frame) {
        const dots = nodes.get("dots");
        if (!dots.count) {
          field(frame.ambient.field).forEach(({x,y,phase,gain},i) =>
            dots.instance(i, [x*1.4,y,0], undefined, [gain,gain,1], [0,0,phase]));
          dots.count = count;
        }
        [dots.uniforms.dx, dots.uniforms.dy] = ambientUniforms(frame, "field").u_offset;
      } }) };
  }
  const canvas = h("canvas", { width: 1080, height: 720 });
  art.append(canvas);
  const ctx = canvas.getContext("2d");
  return { ...slide, tick(t, frame) {
    ctx.clearRect(0,0,1080,720);
    const p = frame.ambient.field;
    ctx.save();
    applyAmbient2D(ctx, p, 0);
    const particles = field(p);
    colors.forEach((color,i) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let j = i; j < count; j += 3) {
        const { x,y,c,s } = particles[j], r = 2 + j%5*.55;
        const u = 540 + 484*x + 330*(p.x*c - p.y*s), v = 360 - 314*y - 330*(p.x*s + p.y*c);
        ctx.moveTo(u+r,v);
        ctx.arc(u,v,r,0,2*Math.PI);
      }
      ctx.fill();
    });
    ctx.restore();
  } };
}

function grid(svg, count) {
  const { slide, art } = study(svg ? "svg" : "dom", 1, "In", "motion.", `${count} independent agents.`, "Motion benchmark");
  const attrs = i => ({ id: `node${i}`, ambient: idle.slice(0,2) });
  art.append(svg ? s("svg", { viewBox: "0 0 1000 700" }, Array.from({ length: count }, (_,i) =>
    s("circle", { ...attrs(i), cx: i%10*100+50, cy: Math.floor(i/10)*70+35, r: 25, fill: colors[i%3] })))
    : h("div", { class: "nodes" }, Array.from({ length: count }, (_,i) => h("i", attrs(i)))));
  return slide;
}
CracktroDeck.create({ scheme: "dark", slides: bench
  ? [grid(false,20), grid(true,100), population(false,1000), population(true,1000), population(true,10000)]
  : [waiting(false), waiting(true), factory(), population()] });
