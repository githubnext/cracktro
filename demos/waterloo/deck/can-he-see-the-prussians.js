window.CracktroDeck.slide({
  id: "can-he-see-the-prussians",
  scope: true,
  css: `
    .sight-result { display: grid; gap: 12px; }
    .sight-result h3 { color: var(--gold); font-size: 30px; }
    .sight-result p { font-size: 27px; line-height: 1.3; }
    .sight-map { color: var(--gold); text-decoration: underline; }
  `,
  build({ h, C, diorama, parts }) {
    let distance = 7, slide;
    const buttons = [7, 8].map(km => h("button", {
      type: "button", "aria-pressed": String(km === 7),
      onclick: () => select(km),
    }, `${km} km`));
    const controls = h("div", { class: "wl-controls", role: "group", "aria-label": "Compare estimated distances" },
      h("span", {}, "Choose a distance:"), buttons);
    const hidden = h("div", {}, h("h3", {}, "7 km: hidden"),
      h("p", {}, "In this example, the intervening rise blocks the view."));
    const visible = h("div", { hidden: true }, h("h3", {}, "8 km: visible"),
      h("p", {}, "In this example, higher ground lifts the column above the rise."));
    const result = h("div", { role: "status", "aria-live": "polite" }, hidden, visible);
    const map = h("a", { class: "sight-map", target: "_blank", rel: "noopener noreferrer",
      href: "https://waterloo-sightlines.netlify.app/#route",
    }, "Compare both positions through a telescope (3D)");
    const side = h("div", { class: "wl-panel sight-result" }, result, map);
    function select(km) {
      distance = km;
      buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === km - 7)));
      hidden.hidden = km !== 7;
      visible.hidden = km !== 8;
      slide.redraw();
    }

    // Invented cross-section: these heights are designed to explain occlusion, not survey the route.
    const height = x => x < -5 ? 2 : x < 3 ? 2 + (x + 5) * .48 : x < 7 ? 5.84 - (x - 3) * 1.21 :
      x < 10 ? 1 : Math.min(7, 1 + (x - 10) * 1.2);
    slide = diorama({
      id: "can-he-see-the-prussians", group: "battle", kicker: "About 13:15 · disputed sighting",
      title: "Can you see the Prussians?", side, controls: [controls],
      foot: "Schematic reconstruction; distances and time are estimates, not a confirmed route or viewpoint.",
      alt: "An illustrative cutaway from a French observation point across a rise to a Prussian column. The heights are exaggerated and not surveyed.",
      beats: [{
        cam: { p: [0, 15, 49], t: [0, 3, 0], f: 42 },
        say: "A more distant column can appear above a rise that hides a nearer one. Try both distances.",
      }],
      labels: [
        { text: "French observation point", cls: "fr", pos: [-16, 5, 0] },
        { text: "Intervening rise", cls: "plain", pos: [2, 7, 0] },
        { text: "Prussian column", cls: "pr", pos: () => [distance === 7 ? 8 : 15, distance === 7 ? 4 : 10, 0] },
      ],
      layers: ["ground", "army"], capacity: { ground: 1200, army: 400 },
      statics({ ground }) {
        for (let x = -20; x <= 20; x++) {
          const top = height(x);
          for (let z = -3; z <= 3; z++) {
            ground.at(x, top / 2 - 1, z).box(0, 0, 0, 1.02, top + 2, 1.02, C.mudWet);
            ground.at(x, top + .04, z).box(0, 0, 0, 1.02, .16, 1.02, C.grass);
          }
        }
      },
      paint({ army }) {
        army.begin();
        const x = distance === 7 ? 8 : 15, y = height(x);
        army.soldier(-16, height(-16), 0, Math.PI / 2, { army: "french", scale: 1.2, lod: 1, pose: "none" });
        for (let z = -2; z <= 2; z += 1.3)
          army.soldier(x, y, z, -Math.PI / 2, { army: "prussian", scale: 1.1, lod: 1, pose: "none" });
        army.flag(x, y, 0, 0, "prussian", 1.1);
        const start = [-16, height(-16) + 2], end = [x, y + 1.7];
        for (let i = 0; i <= 50; i++) {
          const t = i / 50, px = start[0] + (end[0] - start[0]) * t, py = start[1] + (end[1] - start[1]) * t;
          if (py <= height(px) + .1) break;
          army.at(px, py, 3.5).box(0, 0, 0, .35, .18, .18, C.gold);
        }
        army.end();
      },
    });
    slide.graph.soundtrack = parts["hour-by-hour"];
    return slide;
  },
});
