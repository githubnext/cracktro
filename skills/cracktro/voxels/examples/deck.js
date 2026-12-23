/* global CracktroDeck */
import { compile } from "../../engine/voxels.js";

function viaduct() {
  const cells = [];
  for (let x = 0; x < 64; x++) for (let y = 0; y < 26; y++) for (let z = 0; z < 12; z++) {
    const pier = x % 20 < 4, edge = z < 2 || z >= 10;
    const arch = Math.hypot((x % 20) - 11.5, y-10);
    if (y >= 22 && y < 24) cells.push([x,y,z,"deck",240]);
    else if (y >= 24 && edge) cells.push([x,y,z,"rail",255]);
    else if (y < 22 && (pier || (y >= 10 && arch > 8)))
      cells.push([x,y,z,pier ? "support" : edge && arch < 10 ? "rim" : "wall",pier ? 0 : (y-9)*18]);
  }
  return { id: "bridge", size: [64,26,12], cellSize: .09, source: { type: "cells", cells },
    palette: { support: { color: "#ffaa6a" }, wall: { color: "#549abd" }, rim: { color: "#9cdaf4" },
      deck: { color: "#71ebcf" }, rail: { color: "#baffec" } },
    channels: ["material","story"], bind: { reveal: "--reveal-1" }, render: { ao: true } };
}

CracktroDeck.slide({
  id: "supports",
  graph: {
    operators: { build: { op: "StepRise", params: { count: 1 } } },
    tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
      reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 850, value: 1 }],
    } },
    stepMs: 850, stillMs: 0,
  },
  build({ h }) {
    const explanation = "Each end needs one pier. The two middle piers each support two spans.";
    const host = h("div", { class: "model", role: "img", "aria-label": "Three arches share four orange piers." },
      h("p", {}, "Four piers carry three arches. The two middle piers are shared."));
    const el = h("section", { class: "slide study" }, host,
      h("div", { class: "copy" }, h("small", {}, "STRUCTURES   /   SHARED SUPPORTS"),
        h("h1", {}, "Three spans.", h("em", {}, "Four piers.")), h("p", {}, explanation)));
    const { scene, options } = compile({
      scene: { camera: { type: "orthographic", height: 6, position: [4,4,8] }, light: [.35,.8,1] },
      volumes: [viaduct()],
    }, { host });
    const view = CracktroDeck.scene3D(el, scene, options);
    const steps = CracktroDeck.stepper(1, { el, describe: ["Join the four piers with three spans."],
      onStep: i => host.setAttribute("aria-label", i ? "Three arches share four orange piers." : "Four piers before spanning.") });
    return { el, group: "dark", ...view, ...steps,
      enter(dir) { steps.enter(dir); return view.enter(dir); },
      still() { steps.still(); return view.still(); } };
  },
});
CracktroDeck.slide({
  id: "clearance",
  build({ h }) {
    const host = h("div", { class: "model", role: "img", "aria-label": "Orange towers cross the height limit." },
      h("p", {}, "The transparent plane marks the limit. Orange towers extend past it."));
    const el = h("section", { class: "slide study" }, host,
      h("div", { class: "copy" }, h("small", {}, "ZONING   /   SYNTHETIC HEIGHTS"),
        h("h1", {}, "The limit is", h("em", {}, "36 cells.")),
        h("p", {}, "The orange towers cross the plane. Every other roof stays at or below it.")));
    const { scene, options } = compile({
      scene: { camera: { type: "orthographic", height: 7.8, position: [5,5,8] },
        materials: { limit: { program: "unlit", color: "#acdcff", opacity: .18 } },
        objects: [{ id: "limit", material: "limit", scale: [5.9,.01,5.9], position: [0,.672,0] }] },
      volumes: [{
        id: "city", size: [96,48,96], cellSize: .056,
        palette: { structure: { color: "#609aca" }, roof: { color: "#84ead1" }, over: { color: "#ff985c", emission: .12 } },
        source: { type: "generator", program: "city", seed: 42, params: { height: 48, risk: .75 } },
        render: { ao: true },
      }],
    }, { host });
    return { el, group: "dark", ...CracktroDeck.scene3D(el, scene, options) };
  },
});
CracktroDeck.create({ scheme: "dark", css: `
  .study { color:#f1f6ff;background:radial-gradient(ellipse at 75% 50%,#173451,#071624 70%);font:38px/1.42 system-ui }
  .study .model { position:absolute;inset:0 0 0 41% }
  .study .model p { margin:35% 10% }
  .study .model[data-rendered] p { display:none }
  .study .copy { position:absolute;left:6%;top:50%;width:35%;transform:translateY(-50%) }
  .study small { font:600 24px monospace;letter-spacing:2px;color:#8febda;white-space:pre }
  .study h1 { margin:55px 0;font:700 102px/1.04 system-ui;letter-spacing:-5px }
  .study em { display:block;color:#ffb980;font:italic 114px/1.14 Georgia,serif }
  .study .copy p { color:#d8e7f4;max-width:590px }
` });
