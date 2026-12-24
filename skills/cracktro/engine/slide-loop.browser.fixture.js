const { h, create } = window.CracktroDeck;
document.documentElement.dataset.transport = crossOriginIsolated ? "sab" : "transfer";
const first = {
  id: "first", group: "demo",
  el: h("section", { class: "slide first" }, h("h1", {}, "First",
    h("i", { id: "badge", ambient: true, style: { transform: "rotate(13deg)", "--ambient-scale": "2" } }))),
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
  still() {
    this.el.dataset.exported = this.el.dataset.sample;
    this.el.dataset.scale = this.el.querySelector("i").style.getPropertyValue("--ambient-scale");
  },
};
first.el.style.setProperty("--reveal", "0.1");
CracktroDeck.slide({
  id: "legacy",
  build: () => ({
    group: "demo", el: h("section", { class: "slide legacy" }, h("h1", {}, "Legacy")),
    tick(t) { this.el.dataset.ticked = String(Number.isFinite(t)); },
  }),
});
CracktroDeck.slide({
  id: "first", graph: {
    signals: { reveal: 150, dial: { source: "input", key: "--value" } },
    inputs: () => ({ "--value": Number(first.el.dataset.dial ?? 0) }),
    stillMs: 75, ambient: "breathe",
    render(frame) {
      for (const part of [frame, frame.inputs, frame.domains, frame.nodes, frame.ambient.badge])
        if (!Object.isFrozen(part)) throw new Error("Mutable graph frame");
    },
  },
  build: () => first,
});
CracktroDeck.slide({
  id: "second",
  build: () => ({
    group: "demo", el: h("section", { class: "slide second" }, h("h1", {}, "Second")),
    tick(t, frame) {
      if (Math.fround(frame.t) !== frame.values["--seconds"]) throw new Error("Stale sample");
      this.el.dataset.seconds = frame.t;
      this.el.dataset.motion = frame.ambientTime;
    },
    graph: {
      ambient: { targets: { disk: "orbit" } },
      operators: { loop: { op: "Host", params: { host: true }, context: { "--seconds": "expr:t", "--reveal": "track:reveal" } } },
      tracks: { version: 1, bpm: 120, rowsPerBeat: 4, tracks: { reveal: [{ row: 0, value: 7 }] } },
      cycleMs: 101, stillMs: 250,
    },
  }),
});
let done = 0;
const stepped = {
  group: "demo", el: h("section", { class: "slide stepped" }, h("h1", {}, "Steps"),
    CracktroDeck.s("svg", {}, CracktroDeck.s("g", { id: "pendulum", ambient: "sway", style: { transformOrigin: "3px 7px" } },
      CracktroDeck.s("rect", { width: 32, height: 20 }))),
    CracktroDeck.evidence({ kind: "issue", title: "Fixture evidence", href: "https://github.com/acme/demo/issues/1",
      first: 1, lines: ["A bundled excerpt"] })),
  tick(t, frame) {
    this.el.dataset.motion = frame.ambientTime;
    this.el.dataset.score = frame.t;
    this.el.dataset.pivot = getComputedStyle(this.el.querySelector("g")).transformOrigin;
  },
  steps: () => [done, 2],
  onNext() { if (done === 2) return false; done++; return true; },
  onPrev() { if (!done) return false; done--; return true; },
  still() {
    this.el.dataset.exported = this.el.style.getPropertyValue("--reveal-2");
    this.el.dataset.angle = this.el.querySelector("g").style.getPropertyValue("--ambient-rz");
  },
};
CracktroDeck.slide({
  id: "stepped",
  graph: {
    operators: { rows: { op: "StepRise", params: { count: 2 } } },
    tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: { reveal: [{ row: 0, value: 0, interp: "linear" }, { row: 150, value: 1 }] } },
    stepMs: 150,
  },
  build: () => stepped,
});
CracktroDeck.slide({
  id: "meter", graph: 150,
  build: () => ({
    group: "demo", el: h("section", { class: "slide meter" }, h("h1", {}, "Meter")),
    tick(t, frame) { this.el.dataset.progress = frame.values["--progress"]; },
  }),
});
const deck = create({ animationLoops: 1, tours: { single: { slides: ["stepped"] } },
  frameAnimations: true,
  css: `
    @keyframes sample-in { from { opacity: .2; } to { opacity: 1; } }
    .first.active h1 { animation: sample-in 150ms linear both paused; --cr-tween: transform 500ms linear; }
    .first[data-clicked] h1 { transform: translateX(100px); }
  `,
  graphFor(slide) { if (slide.id !== "legacy") throw new Error("Explicit choice overridden"); } });
document.body.append(h("button", { id: "detour", onclick() { deck.tour("single"); deck.go("legacy"); } }, "Detour"));
const capture = h("button", { id: "snapshot", onclick: async () => {
  if (stepped.el.classList.contains("active")) return stepped.still();
  await first.still();
  capture.textContent = first.el.style.getPropertyValue("--reveal");
} }, "Snapshot");
document.body.append(capture);
// Headless pages can stay visible even while backgrounded. Keep rAF running
// to exercise the runtime's own visibility guard, not browser throttling.
document.body.append(h("button", { id: "visibility", onclick() {
  if (document.hidden) Reflect.deleteProperty(document, "hidden");
  else Object.defineProperty(document, "hidden", { value: true, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
} }, "Toggle hidden"));
