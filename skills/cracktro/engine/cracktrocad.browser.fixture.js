// A cold deck: only runtime.js is on the page, so graph.scene3D must load the CAD compiler itself.
const parts = [
  { id: "base", shape: "housing", size: [90, 26, 60], wall: 2.5, radius: 8, color: "#7f9db5", cutouts: [
    { side: "front", at: [-18, 2], size: [16, 8], radius: 2 }, { side: "front", at: [14, 2], radius: 4 },
    { side: "right", at: [0, 2], size: [18, 8] }] },
  { id: "board", shape: "box", size: [70, 2, 42], position: [0, -6, 0], explode: [0, 26, 0], color: "#3f8f63", parts: [
    { id: "motor", shape: "cylinder", radius: 7, height: 12, position: [18, 7, 0], color: "#c98b4b" },
    { id: "gear", shape: "gear", teeth: 16, module: 1.4, depth: 4, bore: 2.5, position: [-14, 5, 0], rotation: [90, 0, 0],
      color: "#d8b45a", bind: { "rotation.y": { signal: "--open", from: 0, to: 90 } } }] },
  { id: "lid", shape: "box", size: [90, 3, 60], radius: 8, position: [0, 14.5, 0], explode: [0, 60, 0], color: "#aebfcd",
    holes: [{ at: [-36, 0], radius: 2 }, { at: [36, 0], radius: 2 }] },
];
const dimensions = [{ part: "base", axis: "x" }, { part: "base", axis: "z" }];
for (const [id, view] of Object.entries({
  blueprint: { mode: "blueprint" },
  isometric: { mode: "isometric" },
  perspective: { mode: "perspective" },
})) CracktroDeck.slide({
  id,
  build({ h }) {
    const el = h("section", { class: "slide" }, h("h2", { style: "position:absolute;left:40px;top:24px;margin:0" }, id));
    return { group: "cad", el, graph: { signals: { open: 400 },
      scene3D: { cad: { view, parts, dimensions, explosion: "--open" } } } };
  },
});
// The same assembly with Sketch marks and a shader finish, all on the slide's one graph.
const finishes = {
  base: { shader: "flow", params: { speed: 0, density: 4 }, bind: { intensity: "--open" } },
  lid: { shader: "heatmap", face: "top", params: { density: 6, color: "#ff7043" }, strength: "--open" },
};
const styled = parts.map(part => finishes[part.id] ? { ...part, finish: finishes[part.id] } : part);
CracktroDeck.slide({
  id: "styled",
  build({ h }) {
    const el = h("section", { class: "slide" }, h("h2", { style: "position:absolute;left:40px;top:24px;margin:0" }, "styled"));
    return { group: "cad", el, graph: { signals: { open: 400 },
      scene3D: { cad: { parts: styled, view: { mode: "perspective", fit: 1.5 }, explosion: "--open", annotations: [
        { kind: "callout", part: "motor", at: [0, 6, 0], text: "Motor", offset: [260, -40], progress: "--open" },
        { kind: "circle", part: "gear", color: "#e5484d", brush: "marker" },
        { kind: "measurement", part: "base", at: [-45, 13, 30], to: "lid", toAt: [-45, -1.5, 30], text: "Lift" },
      ] } } } };
  },
});
CracktroDeck.create({});
