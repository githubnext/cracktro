/* global Cracktro3D */
import { effects } from "./shader-effects.browser.fixture.js";

const query = new URLSearchParams(location.search);
const shaders = query.get("study") === "shaders";
const infrastructure = query.get("study") === "infrastructure";
const host = document.querySelector("#host");
const result = document.querySelector("#result");
const event = (el, type) => new Promise(resolve => el.addEventListener(type, resolve, { once: true }));
function check(value, message) { if (!value) throw new Error(message); }
function pixel(gl, x, y) {
  const rgba = new Uint8Array(4);
  gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  return [...rgba].join(",");
}

function resources() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 100;
  const scene = new Cracktro3D.Scene({
    camera: { type: "orthographic", height: 4, position: [0,0,3] },
    objects: [{ id: "pair", geometry: "plane", material: "unlit", color: "#ffffff", instances: 2 },
      { id: "particle", geometry: "points", color: "#0000ff" }],
  });
  const pair = scene.nodes.get("pair"), particle = scene.nodes.get("particle").geometry;
  pair.count = 2;
  pair.instance(0, [-1,0,0], [1,0,0]);
  pair.instance(1, [1,0,0], [0,1,0]);
  let framebuffer, texture, passBuffer, passArray, passProgram;
  const pass = {
    setup({ gl }) {
      check(gl.isEnabled(gl.DEPTH_TEST) && !gl.getParameter(gl.ARRAY_BUFFER_BINDING), "setup inherited mesh state");
      framebuffer = gl.createFramebuffer(); texture = gl.createTexture(); passBuffer = gl.createBuffer();
      passArray = gl.createVertexArray(); passProgram = gl.createProgram();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.bindBuffer(gl.ARRAY_BUFFER, passBuffer);
    },
    draw({ gl, frame, snapshot }) {
      check(frame.t === 2 && snapshot.state.x === 1, "missing pass inputs");
      check(!gl.getParameter(gl.ARRAY_BUFFER_BINDING), "pass inherited a mesh buffer");
      gl.readBuffer(gl.NONE);
      gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.bindVertexArray(passArray); gl.viewport(0,0,1,1);
      gl.enable(gl.RASTERIZER_DISCARD); gl.enable(gl.SCISSOR_TEST);
      gl.colorMask(false,false,false,false); gl.depthMask(false);
      gl.depthFunc(gl.NEVER); gl.frontFace(gl.CW); gl.blendEquation(gl.FUNC_SUBTRACT);
    },
    dispose({ gl }) {
      gl.deleteFramebuffer(framebuffer); gl.deleteTexture(texture); gl.deleteBuffer(passBuffer);
      gl.deleteVertexArray(passArray); gl.deleteProgram(passProgram);
    },
  };
  const renderer = new Cracktro3D.Renderer(canvas, scene, { pass });
  const { gl } = renderer, mesh = renderer.meshes.get(pair);
  const render = () => renderer.render({ t: 2 }, { state: { x: 1 } });
  render();
  check(pixel(gl,25,50) === "255,0,0,255" && pixel(gl,75,50) === "0,255,0,255", "instance colors");
  check(pixel(gl,50,50) === "0,0,255,255", "particle");
  const angle = Math.PI / 3;
  renderer.render({ t: 2, ambient: { pair: {
    strength: 1, x: 0, y: .2, z: 0, rx: 0, ry: 0, rz: angle, scale: 1, intensity: 1,
  } } }, { state: { x: 1 } });
  // Compare the rasterized edge midpoint to the CPU projection, within one pixel.
  const y = Math.floor(50 + 25 * (.2 + Math.sin(angle)));
  const xs = Array.from({ length: 100 }, (_, i) => i).filter(x => pixel(gl,x,y) === "0,255,0,255");
  check(Math.abs((xs[0] + xs.at(-1) + 1) / 2 - (50 + 25 * Math.cos(angle))) <= 1, "GPU instance pose");
  particle.positions[1] = 1; particle.version++;
  pair.instance(0, [-1,0,0], [1,1,0]);
  render();
  check(pixel(gl,25,50) === "255,255,0,255" && pixel(gl,50,75) === "0,0,255,255", "state leaked into second draw");
  check(pixel(gl,50,50) === "0,0,0,0" && !gl.getError(), "transparent clear or GL error");
  renderer.dispose(); renderer.dispose();
  check(!gl.isProgram(mesh.program.handle) && !gl.isBuffer(mesh.buffers.indices) && !gl.isBuffer(mesh.instances) &&
    !gl.isVertexArray(mesh.vao) && !gl.isBuffer(passBuffer) && !gl.isFramebuffer(framebuffer) &&
    !gl.isTexture(texture) && !gl.isVertexArray(passArray) && !gl.isProgram(passProgram), "GPU resource leak");
  const broken = new Cracktro3D.Scene({ materials: { custom: { program: "bad" } }, objects: [{ id: "x", material: "custom" }] });
  let diagnostic;
  try { new Cracktro3D.Renderer(canvas, broken, { programs: new Map([["bad", { vertex: "invalid", fragment: "invalid" }]]) }); }
  catch (error) { diagnostic = error.message; }
  check(diagnostic?.includes("bad vertex"), "missing shader diagnostic");

  const shared = new Cracktro3D.Scene({
    materials: { plain: { program: "tone" }, bright: { program: "tone", uniforms: { gain: 1 } } },
    objects: [{ id: "base", geometry: "plane", material: "plain" },
      { id: "overlay", geometry: "plane", material: "bright", bind: { visible: "--show" } }],
  });
  const tone = new Cracktro3D.Renderer(canvas, shared, { programs: new Map([["tone", {
    vertex: `#version 300 es
      layout(location=0) in vec3 p;
      void main() { gl_Position = vec4(p, 1.); }`,
    fragment: `#version 300 es
      precision highp float;
      uniform float gain;
      out vec4 pixel;
      void main() { pixel = vec4(gain, 0., 0., 1.); }`,
  }]]) });
  tone.render({ values: { "--show": 1 } });
  tone.render({ values: { "--show": 0 } });
  check(pixel(gl,50,50) === "0,0,0,255", "a hidden material leaked its uniform across a seek");
  tone.dispose();
}

function illustrations() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  host.append(canvas);
  const scene = new Cracktro3D.Scene({
    camera: { type: "orthographic", height: 2, position: [0,0,4] },
    materials: { ink: { program: "unlit", color: "#ffffff", illustration: {
      brush: "ink", hatch: "none", paper: "#ffffff", stroke: "#000000", density: 10,
    } } },
    objects: [
      { id: "plate", material: "ink", bind: { "illustration.mode": "--mode", "illustration.hidden": "--hidden" } },
      { id: "cover", position: [0,0,1.1], scale: [1.25,1.25,1], material: "unlit", color: "#ffffff", visible: false },
    ],
  });
  const renderer = new Cracktro3D.Renderer(canvas, scene, { antialias: false });
  const { gl } = renderer, plate = scene.nodes.get("plate"), style = plate.illustration;
  const buffer = renderer.meshes.get(plate).buffers.positions;
  const pixels = new Uint8Array(96*96*4);
  function render(mode = 1, hidden = 0, x = 48) {
    renderer.render({ values: { "--mode": mode, "--hidden": hidden } });
    gl.readPixels(x,48,96,96,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    check(!gl.getError(), "illustration GL error");
    return pixels.filter((v,i) => i%4 === 0 && v < 240).length;
  }
  const outline = render();
  check(outline > 500 && pixel(gl,96,96) === "255,255,255,255", "missing contour or spurious coplanar crease");
  check(render(0) > outline && render(2) === 0 && render() === outline, "wire, shaded or sketch replay");
  scene.nodes.get("cover").visible = 1;
  check(render() === 0 && render(1,.65) > 100 && render() === 0, "hidden edges must test the complete depth buffer");
  scene.nodes.get("cover").visible = 0;
  style.brush = "graphite"; style.hatch = "hatch";
  const hatch = render();
  style.hatch = "crosshatch";
  const cross = render(), initial = canvas.toDataURL(), beforePan = pixels.slice();
  check(cross > hatch && hatch > outline, "missing object-space hatching");
  scene.camera.position[0] = scene.camera.target[0] = .25;
  render(1,0,24);
  const changed = pixels.filter((v,i) => Math.abs(beforePan[i]-v) > 3).length;
  check(renderer.anchor("plate")[0] === 72 && changed < 100, "camera pan detached the hatch or anchor");
  scene.camera.target[0] = 0; scene.camera.position[0] = 3;
  style.hatch = "none"; style.brush = "ink";
  const folded = render();
  style.crease = 0;
  check(render() < folded, "crease missing on rotated face");
  style.crease = 1.2; style.hatch = "crosshatch"; style.brush = "graphite";
  scene.camera.position[0] = 0;
  render();
  check(canvas.toDataURL() === initial, "camera rewind changed graphite marks");
  renderer.dispose(); canvas.remove();
  check(!gl.isBuffer(buffer), "illustration buffer leaked");
}

function iconPlanes() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 100;
  const scene = new Cracktro3D.Scene({
    camera: { type: "orthographic", height: 4, position: [0,0,3] },
    objects: [
      { id: "label", icon: "infra.server", position: [-1,0,0], color: "#ff0000" },
      { id: "panel", icon: "infra.server", position: [1,0,0], billboard: false, color: "#00ff00" },
    ],
  });
  const calls = [];
  const previous = window.CracktroDeck;
  window.CracktroDeck = { icons: { draw(ctx, name, x, y, size, opts) {
    calls.push([name, opts.mode, opts.state]);
    ctx.fillStyle = opts.color;
    ctx.fillRect(x, y, size, size / 2);
  } } };
  let renderer;
  try {
    renderer = new Cracktro3D.Renderer(canvas, scene);
    const { gl, meshes } = renderer;
    const texture = meshes.get(scene.nodes.get("label")).texture;
    check(texture === meshes.get(scene.nodes.get("panel")).texture, "tints should reuse the same icon texture");
    renderer.render();
    check(pixel(gl,25,55) === "255,0,0,255" && pixel(gl,75,55) === "0,255,0,255" &&
      pixel(gl,25,45) === "0,0,0,0", "icon orientation, transparency or tint");
    scene.camera.position.set([3,0,0]);
    renderer.render();
    check(pixel(gl,50,55) === "255,0,0,255", "billboard must face the camera; fixed panel must turn edge-on");
    scene.add({ id: "other", icon: "infra.server", state: "failure" });
    renderer.prepare();
    check(calls.length === 2 && calls[0][0] === "infra.server" && calls[0][1] === "spatial" &&
      calls[1][2] === "failure" && !gl.getError(), "unexpected texture rebuild or missing state");
    renderer.dispose();
    check(!gl.isTexture(texture), "icon texture leaked");
  } finally {
    renderer?.dispose();
    window.CracktroDeck = previous;
  }
}

async function lifecycle() {
  let draws = 0, starts = 0, ends = 0;
  const hooks = Cracktro3D.slide(host, {
    camera: { position: [0,0,3] },
    objects: [{ id: "face", geometry: "plane", color: "#ff0000", material: "unlit", ambient: "pulse", bind: { "color.g": "--green" } }],
  }, { passes: [{
    setup() { starts++; },
    before({ gl }) {
      check(pixel(gl,50,50) === "0,0,0,0", "before did not follow the clear");
      gl.clearColor(0, 0, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.colorMask(false, false, false, false); gl.activeTexture(gl.TEXTURE3);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    },
    dispose() { ends++; },
  }, {
    before({ gl }) {
      check(gl.getParameter(gl.ACTIVE_TEXTURE) === gl.TEXTURE0 && gl.getParameter(gl.UNPACK_ALIGNMENT) === 4, "pass state");
    },
    after({ gl }, frame) {
      check(frame?.values["--green"] === 1 && pixel(gl,50,50) === "191,191,0,255" && pixel(gl,0,0) === "0,0,255,255",
        "before/mesh/after ordering");
      draws++;
    },
  }] });
  hooks.enter(); hooks.enter();
  const canvas = host.querySelector("canvas"), gl = canvas.getContext("webgl2");
  check(host.querySelectorAll("canvas").length === 1 && canvas.getAttribute("aria-hidden") === "true", "repeated entry");
  const sample = Object.freeze({ values: Object.freeze({ "--green": 1 }), ambient: { face: {
    strength: 1, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1, intensity: .75,
  } } });
  hooks.tick(1, sample);
  check(draws === 1 && host.hasAttribute("data-rendered"), "rendering failed before the first graph sample");
  const before = draws;
  hooks.tick(2, sample);
  check(draws === before, "unchanged frame redrawn");
  const loss = gl.getExtension("WEBGL_lose_context");
  const lost = event(canvas, "webglcontextlost");
  loss.loseContext();
  await lost;
  check(!host.hasAttribute("data-rendered") && ends === starts, "context loss did not release passes");
  const restored = event(canvas, "webglcontextrestored");
  // Chrome permits restoration only after the loss event finishes dispatching.
  await new Promise(resolve => setTimeout(resolve, 0));
  loss.restoreContext();
  await restored;
  check(pixel(gl,50,50) === "191,191,0,255" && starts === ends + 1 && draws === before + 1, "restore lost passes or ambient sample");
  host.style.width = "160px";
  window.dispatchEvent(new Event("cracktro:scheme"));
  hooks.tick(3, sample);
  check(canvas.width === 160 && pixel(gl,80,50) === "191,191,0,255", "scheme/resize");
  hooks.leave();
  const end = draws;
  hooks.tick(4, sample); hooks.still();
  check(draws === end && starts === ends && !host.querySelector("canvas") && host.textContent === "Fallback diagram", "work after leave");
}

async function deckChecks(fallback) {
  const iframe = document.createElement("iframe");
  iframe.width = "1280"; iframe.height = "720";
  iframe.src = shaders ? "../shaders/examples/" : "../cracktro3d/examples/" + (infrastructure ? "infrastructure.html" : "");
  const loaded = event(iframe, "load");
  document.body.prepend(iframe);
  await loaded;
  const win = iframe.contentWindow, doc = win.document, deck = win.CracktroDeck.deck();
  const settle = () => deck.whenSettled({ timeout: 10000 });
  await settle();
  check(deck.motionState().reduced, "expected reduced motion");
  const host = () => doc.querySelector(shaders ? ".slide.active .plot" : ".slide.active .study-view");
  if (fallback) {
    for (let i = 0; i < (infrastructure ? 1 : 3); i++) {
      deck.go(i); await settle();
      check(!doc.querySelector("[data-rendered]") && host().getAttribute("aria-label") &&
        host().querySelector("p").offsetHeight > 0, "missing visible fallback");
    }
    return;
  }
  if (infrastructure) {
    for (const [step, label] of ["Gateway", "Two servers", "One database"].entries()) {
      if (step) { deck.step(1); await settle(); }
      const reading = doc.querySelector(".active .study-reading");
      check(host().hasAttribute("data-rendered") && reading.querySelector("svg") && reading.textContent.includes(label),
        `missing infrastructure icon or label at ${step}`);
    }
    return;
  }
  if (shaders) {
    for (const [index, reading] of ["80 / 100", "0.88 / 1.00", "0.00×"].entries()) {
      deck.go(index); await settle();
      check(host().hasAttribute("data-rendered") && doc.querySelector(".active .reading").textContent.includes(reading),
        `missing reduced graph frame ${index}: ${doc.querySelector(".active").textContent}`);
      check(host().querySelector("canvas").getAttribute("aria-hidden") === "true", "canvas exposed to AT");
      if (index < 2) check(!win.Cracktro3D, "standalone effect loaded 3D");
    }
    const relief = host().querySelector("canvas");
    const plan = relief.toDataURL();
    deck.step(1); await settle();
    const tilted = relief.toDataURL();
    check(plan !== tilted, "relief did not tilt");
    deck.step(1); await settle();
    check(tilted !== relief.toDataURL() && doc.querySelector(".active .reading").textContent.includes("1.00×"), "relief did not rise");
    deck.step(-1); await settle();
    check(tilted === relief.toDataURL(), "relief did not rewind");
    for (const index of [0,2,1,2,0]) deck.go(index, { restart: true });
    await settle();
    check(host().hasAttribute("data-rendered") && doc.querySelectorAll(".plate canvas").length === 1, "shader visit leaked");
    await captures(win, doc, deck, ["flow", "field", "relief"]);
    const parked = event(iframe, "load");
    iframe.src = `../ambient/examples/?bench#gpu-1000&view=${btoa(JSON.stringify({ s: ["gpu-1000"] }))}`;
    await parked;
    const study = iframe.contentWindow.CracktroDeck.deck();
    const swarm = () => iframe.contentDocument.querySelector(".active .art[data-rendered] canvas");
    await study.whenSettled();
    check(swarm(), "ambient material did not render");
    study.go("dom");
    await study.whenSettled();
    check(iframe.contentDocument.body.classList.contains("tour-ret"), "ambient slide not parked");
    study.go("gpu-1000");
    await study.whenSettled();
    check(swarm(), "ambient material did not resume with its graph");
    return;
  }
  check(host().hasAttribute("data-rendered"), "replicas did not render");
  check(host().clientWidth < host().parentElement.clientWidth, "expected embedded illustration");
  const initial = host().querySelector("canvas").toDataURL();
  deck.step(1); await settle();
  check(initial !== host().querySelector("canvas").toDataURL(), "step did not change pixels");
  deck.step(-1); await settle();
  check(initial === host().querySelector("canvas").toDataURL(), "reverse step did not restore pixels");
  for (const index of [1,2,0,1,2,1]) deck.go(index, { restart: true });
  await settle();
  check(doc.querySelectorAll(".study canvas").length === 1, "orphaned canvas after rapid navigation");
  for (const count of [13,33,57]) {
    if (count !== 13) { deck.step(1); await settle(); }
    check(doc.querySelector(".slide.active .study-reading").textContent.startsWith(`${count} waiting`), "wrong simulation step");
  }
  deck.go(2);
  await settle();
  const full = doc.querySelector(".slide.active > canvas"), bounds = full.getBoundingClientRect();
  const stage = doc.querySelector(".stage").getBoundingClientRect();
  check(full.width === 1920 && full.height === 1080 && bounds.width === stage.width && bounds.height === stage.height &&
    bounds.left === stage.left && bounds.top === stage.top, "canvas must cover the whole page");
  await captures(win, doc, deck, ["replicas", "backlog", "interference"]);
}

async function captures(win, doc, deck, ids) {
  for (const id of ids) {
    const shot = await deck.capture(id, { width: 320, height: 180 });
    check(shot.final === "still" && shot.image, `incomplete capture: ${id}`);
    const image = new Image();
    image.src = shot.image;
    await image.decode();
    const c = document.createElement("canvas");
    c.width = 320; c.height = 180;
    const ctx = c.getContext("2d");
    ctx.drawImage(image,0,0);
    const data = ctx.getImageData(140,30,170,120).data;
    let bright = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i+1] > 140 && data[i+2] > 110) bright++;
    check(bright > 100, `missing rendered pixels in ${id} capture: ${bright}`);
  }
  let pdf;
  const build = win.CracktroPdf.build;
  win.CracktroPdf.build = (...args) => pdf = build(...args);
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "s", bubbles: true }));
  const dialog = doc.querySelector("dialog.cr-shr");
  dialog.querySelector('input[value="pdf"]').click();
  const button = [...dialog.querySelectorAll("button")].find(b => b.textContent === "Download PDF");
  button.click();
  while (button.disabled) await new Promise(resolve => setTimeout(resolve, 50));
  check(pdf && /\/Type \/Pages \/Kids \[[^\]]+\] \/Count 3\b/.test(await pdf.text()), "missing three-page PDF");
}

async function run() {
  const fallback = query.has("fallback");
  if (!fallback && shaders) await effects(host, check, event);
  if (!fallback && infrastructure) iconPlanes();
  if (!fallback && !shaders && !infrastructure) { resources(); illustrations(); await lifecycle(); }
  await deckChecks(fallback);
}
run().then(() => { result.dataset.status = "ok"; }, error => { result.dataset.status = error.stack || String(error); });
