const { h, create } = window.CracktroDeck;
document.documentElement.dataset.transport = crossOriginIsolated ? "sab" : "transfer";
const first = {
  id: "first", group: "demo",
  el: h("section", { class: "slide first" }, h("h1", {}, "First")),
  enter(dir) { this.el.dataset.dir = dir; },
  leave() { this.el.dataset.left = "yes"; },
  tick(t, frame) {
    if (!Number.isFinite(t) || !Object.isFrozen(frame.values) || frame.nodes[0] !== frame.values) throw new Error("Invalid graph tick");
    this.el.dataset.sample = frame.values["--reveal"];
  },
  onNext() {
    if (this.el.dataset.clicked) return false;
    this.el.dataset.clicked = "yes";
    return true;
  },
  still() { this.el.dataset.exported = this.el.dataset.sample; },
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
    tick(t, frame) {
      if (Math.fround(frame.t) !== frame.values["--seconds"]) throw new Error("Stale sample");
      this.el.dataset.seconds = frame.t;
    },
    graph: {
      operators: { loop: { op: "Loop", params: { host: true }, context: { "--seconds": "expr:t", "--reveal": "track:reveal" } } },
      tracks: { version: 1, bpm: 120, rowsPerBeat: 4, tracks: { reveal: [{ row: 0, value: 7 }] } },
      cycleMs: 101, stillMs: 250,
    },
  }),
});
create({ animationLoops: 1, loopFor() { throw new Error("Explicit choice overridden"); } });
const capture = h("button", { id: "snapshot", onclick: async () => {
  await first.still();
  capture.textContent = first.el.style.getPropertyValue("--reveal");
} }, "Snapshot");
document.body.append(capture);
