const { h, create } = window.CracktroDeck;
const first = {
  id: "first", group: "demo",
  el: h("section", { class: "slide first" }, h("h1", {}, "First")),
  enter(dir) { this.el.dataset.dir = dir; },
  leave() { this.el.dataset.left = "yes"; },
  tick() { throw new Error("Graph slide also ran its legacy tick"); },
  onNext() {
    if (this.el.dataset.clicked) return false;
    this.el.dataset.clicked = "yes";
    return true;
  },
  still() { this.el.dataset.exported = "yes"; },
};
first.el.style.setProperty("--reveal", "0.1");
CracktroDeck.slide({
  id: "legacy", loop: "legacy",
  build: () => ({
    group: "demo", el: h("section", { class: "slide legacy" }, h("h1", {}, "Legacy")),
    tick(t) { this.el.dataset.ticked = String(Number.isFinite(t)); },
  }),
});
CracktroDeck.slide({
  id: "first", loop: { cues: { reveal: { duration: 150 } }, stillMs: 75 },
  build: () => first,
});
CracktroDeck.slide({
  id: "second",
  build: () => ({
    group: "demo", el: h("section", { class: "slide second" }, h("h1", {}, "Second")),
    loop: {
      graph: {
        version: 1,
        operators: { loop: { op: "Loop", params: { host: true }, context: { "--seconds": "expr:t", "--reveal": "track:reveal" } } },
        slides: [{ id: "loop", root: "loop", start: 0, duration: 60 }],
      },
      tracks: { version: 1, bpm: 120, rowsPerBeat: 4, tracks: { reveal: [{ row: 0, value: 7 }] } },
      cycleMs: 101, stillMs: 250,
    },
  }),
});
create({ animationLoops: 1 });
const capture = h("button", { id: "snapshot", onclick: async () => {
  await first.still();
  capture.textContent = first.el.style.getPropertyValue("--reveal");
} }, "Snapshot");
document.body.append(capture);
