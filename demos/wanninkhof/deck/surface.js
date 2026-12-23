window.CracktroDeck.slide({
  id: "surface",
  scope: true,
  css: `
    .surface-section { position: absolute; inset: 0; display: grid; grid-template-columns: 450px 1fr; gap: 36px; }
    .surface-copy { display: grid; align-content: center; gap: 16px; }
    .surface-copy b, .surface-wind { font: 700 21px ui-monospace, monospace; color: var(--foam); }
    .surface-copy strong { display: block; font-size: 39px; line-height: 1.1; }
    .surface-copy .surface-outcome { border-top: 2px solid var(--rule); padding-top: 16px; min-height: 124px; }
    .surface-view { position: relative; min-height: 0; background: var(--deep); border-radius: 18px; overflow: hidden; }
    .surface-wind { position: absolute; bottom: 20px; left: 0; right: 0; text-align: center; }
    .surface-wind span { display: inline-block; width: 40%; }
    .surface-wind span + span { color: var(--lime); }
  `,
  build({ hbib, h, slide, sea }) {
    const descriptions = [
      "Air has higher CO₂ partial pressure than water. Where does the net CO₂ go?",
      "The cutaway shows net uptake by the ocean, from higher to lower partial pressure.",
      "Now water has higher CO₂ partial pressure. The same wind accompanies net release into the air.",
      "At the same pressure gap and solubility, stronger wind gives more net release, not a reversal.",
    ];
    const air = h("strong", {}), water = h("strong", {});
    const outcome = h("p", { class: "surface-outcome" });
    const wind = h("div", { class: "surface-wind" });
    const host = h("div", { class: "surface-view", role: "img" }, wind);
    const visual = h("div", { class: "surface-section" },
      h("div", { class: "surface-copy" },
        h("div", {}, h("b", {}, "AIR"), air),
        h("div", {}, h("b", {}, "WATER"), water), outcome),
      host);
    const controls = slide({
      tag: "01 / Across the surface", title: "Wind sets speed, not direction.",
      lead: "The CO₂ partial-pressure gap sets direction. Wind changes how much crosses the surface.", visual,
      source: [hbib("wanninkhof-1992", "WANNINKHOF 1992"), " · APPENDIX EQS. A1–A2 · SCHEMATIC"],
      steps: descriptions.slice(1),
      onStep(n) {
        air.textContent = n < 2 ? "Higher pCO₂" : "Lower pCO₂";
        water.textContent = n < 2 ? "Lower pCO₂" : "Higher pCO₂";
        outcome.textContent = [
          "Which way does CO₂ cross the surface on balance?",
          "Net uptake by the ocean. The arrow points into the water.",
          "Net release into the air. Only the pressure order changed.",
          "Same gap and solubility: stronger wind means more net release.",
        ][n];
        host.setAttribute("aria-label", descriptions[n]);
        wind.replaceChildren(h("span", {}, "REFERENCE WIND"));
        if (n === 3) wind.append(h("span", {}, "STRONGER WIND"));
      },
    });
    const foam = "#60dcc8", lime = "#e9fa6c";
    const slab = (id, z) => ({ id, position: [0, 0, z], children: [
      { id: `${id}-water`, position: [0, -1.05, 0], scale: [8, 2.1, 2], color: "#217899" },
      { id: `${id}-surface`, position: [0, 0, 0], scale: [8, .055, 2], color: "#3688a4", material: "unlit" },
      ...Array.from({ length: 14 }, (_, i) => ({
        id: `${id}-ripple${i}`, position: [(i * 2.3 % 6.8) - 3.4, .045, (i * .53 % 1.8) - .9],
        scale: [.55, .025, .055], color: "#cdfff8", material: "unlit",
      })),
    ] });
    const flux = (id, color, width) => ({
      id, position: [0, 0, 0], children: [
        { id: `${id}-shaft`, position: [0, -.37, 0], scale: [width, 2.55, .12], color, material: "unlit" },
        { id: `${id}-head`, geometry: "tip", scale: [width + .65, 1, 1], color },
      ],
    });
    const scene = {
      camera: { type: "orthographic", height: 5.9, position: [4, 6, 12] },
      geometries: { tip: { positions: [-.5, .9, 0, .5, .9, 0, 0, 1.75, 0] } },
      objects: [slab("back", -1.1), slab("front", 1.1), flux("reference", foam, .24), flux("strong", lime, .72)],
    };
    function update({ camera, nodes }, { values }) {
      const peel = values["--reveal-1"] ?? 0;
      const reverse = values["--reveal-2"] ?? 0;
      const compare = values["--reveal-3"] ?? 0;
      // Remove the near half of the water column; the interface stays at y = 0.
      nodes.get("front").position[1] = -3.8 * peel;
      camera.target[1] = -1.32 + .97 * peel;
      camera.position.set([4 * (1 - peel), 6 - 4.6 * peel, 12]);
      const reference = nodes.get("reference"), strong = nodes.get("strong");
      reference.position[0] = -2.35 * compare;
      reference.scale[1] = 2 * reverse - 1;
      strong.position[0] = 2.35;
      strong.scale[0] = compare;
      strong.visible = compare > 0;
    }
    const view = window.CracktroDeck.scene3D(controls.el, scene, { host, update });
    return {
      ...controls, ...view,
      describe: step => descriptions[step],
      enter(dir) { controls.enter(dir); return view.enter(dir); },
      still() { controls.still(); return view.still(); },
      experience: {
        soundtrack: sea,
        graph: {
          operators: { section: { op: "StepRise", params: { count: 3 } } },
          tracks: { version: 1, bpm: 60, rowsPerBeat: 1000, tracks: {
            reveal: [{ row: 0, value: 0, interp: "smooth" }, { row: 950, value: 1 }],
          } },
          stepMs: 950, stillMs: 0,
        },
      },
      group: "The wind at the surface",
      notes: [
        "What: The net arrow follows the sign of water-minus-air CO₂ partial pressure, not the wind.",
        "Why: Peel away the near water to see the arrow, then swap the pressures. At equal partial pressures, the bulk model gives zero net flux.",
        "When: Hold solubility and the pressure gap fixed in the final comparison; arrow widths are schematic, not a measured ratio.",
      ].join("\n"),
    };
  },
});
