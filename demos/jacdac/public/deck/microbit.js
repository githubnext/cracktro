/* global CracktroDeck */
import boards from "../third-party/boards.json" with { type: "json" };

CracktroDeck.slide({
  id: "microbit",
  scope: true,
  css: `
    header .jd-eyebrow + h1 { margin-top:20px; }
    .endpoint { position:relative; height:100%; display:grid; grid-template-columns:67% 1fr;
      align-items:center; background:#18352e; border-radius:24px; }
    .endpoint .jd-3d { container-type:size; border:0; background:none; }
    .endpoint strong { position:absolute; top:10%; z-index:1; transform:translateX(-50%); font-size:34px; }
    .endpoint p { left:0; width:100%; bottom:10%; text-align:center; font-size:27px; }
    .endpoint button { position:absolute; bottom:2%; left:50%; transform:translateX(-50%); z-index:1; }
    .ram-closeup { display:grid; justify-items:center; gap:12px; font-size:26px; }
    .ram-closeup b { color:#ffda99; font-size:48px; letter-spacing:-.04em; }
    .byte-grid { display:grid; grid-template-columns:repeat(8,1fr); width:424px; aspect-ratio:1;
      background:#102322; border:4px solid #ffda99; padding:16px; gap:7px; border-radius:18px; }
    .byte-grid i { background:#ffda99; border-radius:4px; --cr-tween:transform .55s ease; }
    .endpoint[data-close=false] .byte-grid i { transform:scale(.45); }
    .chip-leader { position:absolute; top:53.7%; left:calc(50% + 50cqh); right:0; height:4px;
      background:#ffda99; z-index:1; --cr-tween:opacity .2s ease; }
    .endpoint[data-close=false] .chip-leader { opacity:0; }
    .chip-leader::before { content:""; position:absolute; top:-6px; width:16px; height:16px;
      background:#ffda99; border-radius:50%; }
  `,
  build({ h, frame, stepper }) {
    const description = "A Jacdac cable carries data, power and ground between the boards.";
    const caption = h("p", {}, description);
    const flip = h("button", { type: "button", class: "jd-primary" });
    const host = h("div", { class: "jd-3d" },
      h("strong", { style: { left: "29%" } }, "micro:bit adapter"),
      h("strong", { style: { left: "74%" } }, "Button module"),
      h("div", { class: "chip-leader cr-motion" }), caption, flip);
    const graphic = h("div", { class: "endpoint" }, host,
      h("div", { class: "ram-closeup" }, h("b", {}, "64 bytes of RAM"),
        h("div", { class: "byte-grid", role: "img", "data-cr-chart": "module-ram", "aria-label": "Module RAM: eight rows of eight bytes" },
          ...Array.from({ length: 64 }, () => h("i", { class: "cr-motion", "data-cr-chart-mark": "byte" }))), "Each square is one byte."));
    const el = frame({ number: 1, topic: "PLUG / BBC MICRO:BIT   •   HISTORICAL JACDAC DESIGNS · NOT TO SCALE", title: "One Jacdac module, 64 bytes of RAM",
      lead: "A micro:bit runs the app. The button’s own PADAUK chip listens and answers on the shared cable.",
      body: graphic,
      sources: [["Jacdac DDK models · CERN-OHL-P v2", boards.source],
        ["PADAUK RAM specifications", "https://github.com/jacdac/jacdac-padauk#requirements"]] });
    const steps = stepper(1, { el, describe: ["Flip the button over to locate its PMS150C and magnify its RAM"],
      onStep(step) {
        graphic.dataset.close = String(!!step);
        flip.textContent = step ? "Show button face" : "Flip the module";
        caption.textContent = step ? "Under the button: U2, a PADAUK PMS150C. All 64 bytes belong to that chip." : description;
      },
    });
    flip.addEventListener("click", () => CracktroDeck.deck().step(steps.current() ? -1 : 1));
    return { el, group: "plug", ...steps,
      notes: "What: A button handled Jacdac with 64 bytes of RAM.\nWhy: The adapter connects the micro:bit to a separate processor.\nWhen: Flip the module to locate U2, then count the squares.",
      graph: {
      scene3D: { host, objects: boards.objects, geometries: boards.geometries,
        camera: { type: "orthographic", height: 56, position: [0, 0, 80] }, light: [-.3, .55, 1],
        options: { update({ nodes }, { values }) {
          const close = values["--reveal-1"] ?? 0;
          nodes.get("shield").rotation.set([-.52, .15, -.07]);
          nodes.get("button").rotation[0] = -.36 - (Math.PI - .36) * close;
        } } },
      operators: { reveal: { op: "StepRise", params: { count: 1 } } },
      tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
        reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 650, value: 1 }],
      } },
      stepMs: 650, stillMs: 0,
    } };
  },
});
