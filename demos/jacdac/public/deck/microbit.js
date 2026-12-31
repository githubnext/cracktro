/* global CracktroDeck */
CracktroDeck.slide({
  id: "microbit",
  build({ h, frame, stepper }) {
    const description = "Illustrative micro:bit and module. A cable carries power, ground and shared data.";
    const caption = h("p", {}, description);
    const host = h("div", { class: "jd-3d", role: "img", "aria-label": description }, caption);
    const left = h("div", { class: "jd-card" }, h("h3", {}, "The first connection"),
      h("p", {}, "The BBC micro:bit is the brain. With a Jacdac adapter, it can connect to modules without wiring each sensor pin by pin."),
      h("p", {}, "Advance to inspect the shared connection. Then plug in your first module on the bench."));
    const el = frame({ number: 1, topic: "PLUG / BBC MICRO:BIT", title: "A Distributed System in 64 Bytes",
      lead: "A micro:bit can host the bus; one historical module ran its side of the protocol in 64 bytes of RAM.",
      body: h("div", { class: "jd-split" }, left, host), graphic: host,
      sources: [["2022 physical computing paper", "https://www.microsoft.com/en-us/research/publication/plug-and-play-physical-computing-with-jacdac/"],
        ["PADAUK firmware", "https://github.com/microsoft/jacdac-padauk"]] });
    const block = (id, position, scale, color) => ({ id, position, scale, color });
    const objects = [
      block("brain", [-1.6, 0, 0], [2.4, .18, 1.7], "#4f9a69"),
      block("module", [1.65, 0, 0], [1.75, .18, 1.65], "#69c68c"),
      block("socket-a", [-.57, .19, 0], [.35, .22, .55], "#e7e1cc"),
      block("socket-b", [.91, .19, 0], [.35, .22, .55], "#e7e1cc"),
      block("chip", [1.75, .18, 0], [.66, .18, .66], "#26333c"),
      ...Array.from({ length: 3 }, (_, i) =>
        block(`conductor-${i}`, [.17, .19, (i - 1) * .15], [1.48, .055, .055], ["#f8cb7e", "#d0e7ef", "#f7a8a4"][i])),
      ...Array.from({ length: 25 }, (_, i) =>
        block(`pixel-${i}`, [-1.78 + (i % 5 - 2) * .16, .15, (Math.floor(i / 5) - 2) * .16],
          [.10, .09, .10], i % 2 ? "#f8cb7e" : "#27483c")),
    ];
    return { el, group: "plug", ...stepper(1, { el, describe: ["Inspect the cable's three conductors"],
      onStep(step) { caption.textContent = step ? "Three conductors: data, supply and ground. Schematic, not a pinout." : description; },
    }), graph: {
      scene3D: { host, objects, camera: { type: "orthographic", height: 5.2 },
        options: { update({ camera }, { values }) {
          const close = values["--reveal-1"] ?? 0;
          camera.position.set([3.2 * (1 - close), 4.1 + close, 6 - 2 * close]);
        } } },
      operators: { reveal: { op: "StepRise", params: { count: 1 } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 650, value: 1 }],
      } },
      stepMs: 650, stillMs: 0,
    } };
  },
});
