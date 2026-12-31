/* global CracktroDeck */
import boards from "../third-party/boards.json" with { type: "json" };

CracktroDeck.slide({
  id: "microbit",
  scope: true,
  css: `
    header .jd-eyebrow + h1 { margin-top:20px; font-size:76px; }
    .endpoint { --grid-size:424px; position:relative; height:100%; display:grid; grid-template-columns:67% 1fr;
      align-items:center; background:#18352e; border-radius:24px; }
    .endpoint .jd-3d { grid-area:1 / 1 / 2 / 3; container-type:size; border:0; background:none; }
    .endpoint strong { position:absolute; top:10%; z-index:1; transform:translateX(-50%); font-size:34px; }
    .cable { position:absolute; z-index:1; left:50%; transform:translateX(-50%); width:200cqh; height:100%;
      pointer-events:none; }
    .cable text { fill:#ffda99; font-size:32px; font-weight:650; }
    .board-action { position:absolute; bottom:3%; width:100%; display:flex; gap:28px;
      align-items:center; justify-content:center; z-index:1; font-size:25px; color:#d5e5dc; }
    .endpoint[data-close=true] .board-action { width:67%; }
    :scope[data-cr-reframe] .board-action { display:none; }
    .ram-closeup { grid-area:1 / 2; z-index:1; display:grid; justify-items:center; gap:12px;
      font-size:26px; --cr-tween:opacity .45s ease-in; }
    .endpoint[data-close=false] .ram-closeup { opacity:0; pointer-events:none; }
    .ram-closeup b { color:#ffda99; font-size:48px; letter-spacing:-.04em; }
    .byte-grid { display:grid; grid-template-columns:repeat(8,1fr); width:var(--grid-size); aspect-ratio:1;
      background:#102322; border:4px solid #ffda99; padding:16px; gap:7px; border-radius:18px; }
    .byte-grid i { background:#ffda99; border-radius:4px; --cr-tween:transform .55s ease; }
    .endpoint[data-close=false] .byte-grid i { transform:scale(.45); }
    .chip-leader { position:absolute; top:53.7%; left:calc(50% + 7.15cqh);
      right:calc(16.5% + var(--grid-size) / 2); height:4px; background:#ffda99; z-index:1;
      opacity:var(--leader,0); }
    .endpoint[data-close=true] .cable { display:none; }
    .chip-leader::before { content:""; position:absolute; top:-6px; width:16px; height:16px;
      background:#ffda99; border-radius:50%; }
  `,
  build({ h, s, svgLabel, frame, stepper }) {
    const description = "The Jacdac cable carries data, power and ground.";
    const caption = h("p", {}, description);
    const flip = h("button", { type: "button", class: "jd-primary" });
    // Ten SVG units per scene unit, aligned to the two lower connector tabs.
    const cablePath = { d: "M390 143 V151 Q390 193 348 193 H-71 Q-115 193 -115 149 V104", fill: "none" };
    const trace = s("path", { ...cablePath, stroke: "#ffda99", "stroke-width": 8,
      pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1 });
    const cable = s("svg", { class: "cable", viewBox: "-560 -280 1120 560", role: "img",
      "aria-label": "Schematic: a button press travels over the Jacdac cable to the micro:bit adapter." },
    s("path", { ...cablePath, stroke: "#71968a", "stroke-width": 20 }), trace,
    s("rect", { x: 365, y: 131, width: 50, height: 25, rx: 5, fill: "#d5e5dc" }),
    s("rect", { x: -135, y: 94, width: 40, height: 25, rx: 5, fill: "#d5e5dc", transform: "rotate(4 -115 104)" }),
    s("path", { d: "M145 174 L112 193 L145 212 Z", fill: "#ffda99" }),
    svgLabel({ "text-anchor": "middle" })(137, 142, "Press event"));
    const adapterLabel = h("strong", {}, "micro:bit adapter");
    const buttonLabel = h("strong", {}, "Button module");
    const host = h("div", { class: "jd-3d" },
      adapterLabel, buttonLabel, cable, h("div", { class: "chip-leader" }),
      h("div", { class: "board-action" }, caption, flip));
    const memory = h("div", { class: "ram-closeup cr-motion" }, h("b", {}, "64 bytes of RAM"),
      h("div", { class: "byte-grid", role: "img", "data-cr-chart": "module-ram", "aria-label": "Module RAM: eight rows of eight bytes" },
        ...Array.from({ length: 64 }, () => h("i", { class: "cr-motion", "data-cr-chart-mark": "byte" }))), "Each square is one byte.");
    const graphic = h("div", { class: "endpoint" }, host, memory);
    const el = frame({ number: 1, topic: "PLUG / BBC MICRO:BIT   •   HISTORICAL JACDAC DESIGNS · NOT TO SCALE", title: "This button reports presses with 64 bytes of RAM",
      lead: "The micro:bit runs your app. The button’s own chip sends it a press event over Jacdac.",
      body: graphic,
      sources: [["Jacdac DDK models · CERN-OHL-P v2", boards.source],
        ["PADAUK RAM specifications", "https://github.com/jacdac/jacdac-padauk#requirements"]] });
    const steps = stepper(1, { el, describe: ["Flip the button over to locate its PMS150C and magnify its RAM"],
      onStep(step) {
        graphic.dataset.close = String(!!step);
        memory.setAttribute("aria-hidden", String(!step));
        flip.textContent = step ? "Show button face" : "Flip the module";
        caption.textContent = step ? "Under the button: U2, a PADAUK PMS150C." : description;
      },
    });
    flip.addEventListener("click", () => CracktroDeck.deck().step(steps.current() ? -1 : 1));
    return { el, group: "plug", ...steps,
      notes: "What: This button reports presses with 64 bytes of RAM.\nWhy: The micro:bit runs the app, but the button has its own processor.\nWhen: Trace the press to the adapter, then flip the button to find U2 and count its bytes.",
      graph: {
      signals: { report: { delay: 300, duration: 1550 } },
      scene3D: { host, objects: boards.objects, geometries: boards.geometries,
        camera: { type: "orthographic", height: 56, position: [0, 0, 80] }, light: [-.3, .55, 1],
        options: { update({ nodes }, { values }) {
          const close = values["--reveal-1"] ?? 0;
          const shield = nodes.get("shield"), button = nodes.get("button");
          shield.position[0] = -30 - 15 * close;
          button.position[0] = 39 * (1 - close);
          shield.rotation.set([-.52, .15, -.07]);
          button.rotation[0] = -.36 - (Math.PI - .36) * close;
          adapterLabel.style.left = `calc(50% + ${shield.position[0] / 56 * 100}cqh)`;
          buttonLabel.style.left = `calc(50% + ${button.position[0] / 56 * 100}cqh)`;
        } } },
      operators: { reveal: { op: "StepRise", params: { count: 1 } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 650, value: 1 }],
      } },
      stepMs: 650, stillMs: 1850,
      render({ values }) {
        const close = values["--reveal-1"] ?? 0;
        trace.setAttribute("stroke-dashoffset", 1 - values["--report"]);
        graphic.style.setProperty("--leader", Math.max(0, 20 * close - 19));
      },
    } };
  },
});
