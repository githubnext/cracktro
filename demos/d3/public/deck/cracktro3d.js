const phases = [
  { view: "01 / FRONT", title: "Only C is visible.", detail: "Did B leave the scene, or is C in the way?" },
  { view: "02 / OBLIQUE", title: "B never left.", detail: "C was in front. The check is still on B, and neither card moved." },
];

function frontSketch(s) {
  return s("svg", { class: "depth-front", viewBox: "-240 0 480 450", "aria-hidden": "true" },
    s("path", { d: "M-132 337h264v18h-264z", fill: "#38535f" }),
    s("path", { d: "M-102 317h204v21h-204z", fill: "#24414c" }),
    s("path", { d: "M-93 92h186v224H-93z", fill: "#af9a75" }),
    s("path", { d: "M-81 105h162v12H-81z", fill: "#15343a" }),
    s("path", { d: "M30 139h-57v82h57", fill: "none", stroke: "#10292e", "stroke-width": 10 }),
    s("path", { d: "M-82 300h8m148 0h8", stroke: "#40585a", "stroke-width": 7 }));
}

function inspectionScene(host) {
  const box = (id, position, scale, color) => ({ id, position, scale, color });
  const stroke = (id, [x1, y1], [x2, y2], color, width = .095, z = .135) => ({
    ...box(id, [(x1 + x2) / 2, (y1 + y2) / 2, z], [Math.hypot(x2 - x1, y2 - y1) + width, width, .024], color),
    rotation: [0, 0, Math.atan2(y2 - y1, x2 - x1)],
  });
  const card = (key, depth, color, letter) => ({
    id: key, position: [0, 1.36, depth],
    children: [
      box(`${key}-plate`, [0, 0, 0], [1.86, 2.24, .24], color),
      box(`${key}-lip`, [0, .93, .132], [1.62, .12, .024], "#173f42"),
      ...letter.map(([from, to], i) => stroke(`${key}-stamp-${i}`, from, to, "#102d35")),
      ...[-.78, .78].map((x, i) => box(`${key}-rivet-${i}`, [x, -.94, .138], [.075, .075, .035], "#567477")),
      ...(key === "B" ? [
        box("check-badge", [0, -.62, .137], [.91, .42, .045], "#145845"),
        stroke("check-short", [-.21, -.59], [-.08, -.72], "#fafff6", .065, .169),
        stroke("check-long", [-.08, -.72], [.21, -.47], "#fafff6", .065, .169),
      ] : []),
    ],
  });
  return {
    host,
    light: [-.5, 1, .8],
    camera: { type: "orthographic", height: 4.5, position: [0, 1.15, 12], target: [0, 1.15, 0] },
    objects: [
      box("base", [0, -.06, 0], [2.65, .18, 4.9], "#486674"),
      ...[-1.22, 1.22].map((x, i) => box(`rail-${i}`, [x, .065, 0], [.12, .08, 4.62], "#88b0b6")),
      ...[-1.65, 1.65].map((z, i) => box(`socket-${i}`, [0, .125, z], [2.04, .21, .72], "#274957")),
      card("C", 1.65, "#f3d8a7", [
        [[.3, .65], [-.27, .65]], [[-.27, .65], [-.27, -.17]], [[-.27, -.17], [.3, -.17]],
      ]),
      card("B", -1.65, "#9be1be", [
        [[-.29, -.17], [-.29, .65]], [[-.29, .65], [.17, .65]], [[.17, .65], [.3, .54]],
        [[.3, .54], [.3, .35]], [[.3, .35], [.17, .24]], [[-.29, .24], [.17, .24]],
        [[.17, .24], [.3, .13]], [[.3, .13], [.3, -.06]], [[.3, -.06], [.17, -.17]], [[.17, -.17], [-.29, -.17]],
      ]),
    ],
    options: { maxRenderSize: 1280, update({ camera }, { values }) {
      const turn = (values["--reveal-1"] ?? 0) * .76;
      camera.position.set([12 * Math.sin(turn), 1.15 + 3.65 * turn, 12 * Math.cos(turn)]);
    } },
  };
}

window.CracktroDeck.slide({
  id: "cracktro3d", scope: true,
  css: `
    .depth-lab { display:grid; grid-template-columns:minmax(0,1fr) 420px; min-height:430px; }
    .depth-stage { position:relative; isolation:isolate; display:grid; place-items:center; overflow:hidden;
      background:radial-gradient(ellipse at 55% 45%, #244754, #142936 73%); color:#cbe3df; }
    .depth-stage::after { content:""; position:absolute; inset:17px; border:1px solid #a9d7d563; pointer-events:none; }
    .depth-stage small { position:absolute; inset:33px auto auto 34px; font:650 20px/1 var(--mono); letter-spacing:.1em; }
    .depth-stage p { font:620 25px/1.2 var(--sans); }
    .depth-front { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
    .depth-stage[data-rendered] :is(.depth-front,p), [data-step="0"] .depth-stage p,
    [data-step="1"] .depth-front { display:none; }
    .depth-readout { display:grid; align-content:center; gap:19px; background:var(--surface);
      border:2px solid var(--rule); border-left:none; padding:32px 38px; }
    .depth-readout .d3-status { color:var(--pine); letter-spacing:.08em; }
    .depth-readout h3 { font:780 54px/1 var(--sans); letter-spacing:-.035em; }
    .depth-readout p { color:var(--muted); font-size:30px; line-height:1.18; text-wrap:pretty; }
    @media (forced-colors:active) {
      .depth-stage { border:2px solid CanvasText; }
    }
  `,
  build({ h, s, stepper, workbench }) {
    const stage = h("div", { class: "depth-stage", "aria-hidden": "true" },
      frontSketch(s), h("small", {}, "INSPECTION BAY"), h("p", {}, "See the view readout for the result."));
    const view = h("span", { class: "d3-status" });
    const answer = h("h3", {});
    const detail = h("p", {});
    const foot = h("span", {});
    const el = workbench({
      id: "cracktro3d", kicker: "CRACKTRO3D / SYNTHETIC MODEL", title: "Did the checked B disappear?",
      lead: "A view can hide a card without removing it.",
      visual: h("div", { class: "depth-lab" }, stage, h("div", { class: "depth-readout" }, view, answer, detail)),
      previewVisual: stage,
      foot,
    });
    const stepMs = 900;
    return {
      el, group: "spatial-reveal",
      ...stepper(1, { el, describe: [phases[1].detail], onStep(step) {
        view.textContent = phases[step].view;
        answer.textContent = phases[step].title;
        detail.textContent = phases[step].detail;
        foot.textContent = step ? "Same objects. Different view." : "Press Right to look from the side.";
      } }),
      graph: {
        scene3D: inspectionScene(stage),
        operators: { turn: { op: "StepRise", params: { count: 1 } } },
        tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
          reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: stepMs, value: 1 }],
        } },
        stepMs, stillMs: 0,
      },
      notes: "What: The front card hides the checked B in a synthetic 3D scene.\nWhy: A change in visibility is not a change in identity or membership.\nWhen: Press Right to turn the camera, then hold on the check. Press Left to restore the front view.",
    };
  },
});
