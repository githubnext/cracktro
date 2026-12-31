/* global CracktroDeck */
CracktroDeck.slide({
  id: "microbit",
  scope: true,
  css: `
    header .jd-eyebrow + h1 { margin-top:20px; }
    .endpoint { position:relative; height:100%; display:grid; grid-template-columns:67% 1fr;
      align-items:center; background:#18352e; border-radius:24px; }
    .endpoint .jd-3d { border:0; background:none; }
    .endpoint strong { position:absolute; top:10%; z-index:1; transform:translateX(-50%); font-size:34px; }
    .endpoint p { left:0; width:100%; bottom:9%; text-align:center; font-size:27px; }
    .ram-closeup { display:grid; justify-items:center; gap:12px; font-size:26px; }
    .ram-closeup b { color:#ffda99; font-size:48px; letter-spacing:-.04em; }
    .byte-grid { display:grid; grid-template-columns:repeat(8,1fr); width:424px; aspect-ratio:1;
      background:#102322; border:4px solid #ffda99; padding:16px; gap:7px; border-radius:18px; }
    .byte-grid i { background:#ffda99; border-radius:4px; --cr-tween:transform .55s ease; }
    .endpoint[data-close=false] .byte-grid i { transform:scale(.45); }
    .chip-leader { position:absolute; top:48%; left:51%; right:28%; height:4px; background:#ffda99; z-index:1; }
    .chip-leader::before { content:""; position:absolute; top:-10px; width:24px; height:24px;
      background:#ffda99; border:4px solid #26333c; border-radius:50%; }
  `,
  build({ h, frame, stepper }) {
    const description = "A Jacdac adapter connects the host to a module with its own chip.";
    const caption = h("p", {}, description);
    const host = h("div", { class: "jd-3d" },
      h("strong", { style: { left: "26%" } }, "micro:bit host"),
      h("strong", { style: { left: "75%" } }, "PADAUK module"), caption);
    const graphic = h("div", { class: "endpoint" }, host, h("div", { class: "chip-leader" }),
      h("div", { class: "ram-closeup" }, h("b", {}, "64 bytes of RAM"),
        h("div", { class: "byte-grid", role: "img", "data-cr-chart": "module-ram", "aria-label": "Module RAM: eight rows of eight bytes" },
          ...Array.from({ length: 64 }, () => h("i", { class: "cr-motion", "data-cr-chart-mark": "byte" }))), "Each square is one byte."));
    const el = frame({ number: 1, topic: "PLUG / BBC MICRO:BIT", title: "One Jacdac module, 64 bytes of RAM",
      lead: "A micro:bit can run the app. This PADAUK chip ran the module’s end of the protocol.",
      body: graphic,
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
    return { el, group: "plug",
      notes: "What: One PADAUK endpoint had 64 bytes of RAM.\nWhy: The host and module each run their own code.\nWhen: Trace the cable, then point to the module chip and count the squares.",
      ...stepper(1, { el, describe: ["Inspect the conductors and magnify the module’s memory"],
        onStep(step) {
          graphic.dataset.close = String(!!step);
          caption.textContent = step ? "Shared data, power and ground travel together. Schematic, not a pinout." : description;
        },
      }), graph: {
      scene3D: { host, objects, camera: { type: "orthographic", height: 3.8 },
        options: { update({ camera }, { values }) {
          const close = values["--reveal-1"] ?? 0;
          camera.position.set([0, 4.1 + close, 6 - 2 * close]);
        } } },
      operators: { reveal: { op: "StepRise", params: { count: 1 } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 650, value: 1 }],
      } },
      stepMs: 650, stillMs: 0,
    } };
  },
});
