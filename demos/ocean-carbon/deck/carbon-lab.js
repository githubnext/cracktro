window.CracktroDeck.slide({
  id: "carbon-lab",
  scope: true,
  css: `
    .oc-lab-yield, .oc-lab-status { font-size: 24px; }
    .oc-lab-yield {
      display: flex; flex-wrap: wrap; align-items: center; gap: .55em;
    }
    .oc-lab-yield button {
      min-width: 4em; padding: .3em .65em; color: inherit; background: transparent;
      border: 1px solid currentColor; border-radius: .35em; font: inherit;
      font-weight: 700; cursor: pointer;
    }
    .oc-lab-yield button[aria-pressed="true"] { color: #062726; background: #a9f6d5; }
    .oc-lab-yield button:focus-visible { outline: 3px solid #a9f6d5; outline-offset: 4px; }
    .oc-lab-status { margin: .45em 0 0; font-variant-numeric: tabular-nums; }
    .oc-lab-key { font-size: 29px; font-weight: 700; }
    .oc-lab-note { font-size: 25px; }
    .oc-lab-grid { opacity: .38; }
    .oc-lab-respiration {
      transform-box: fill-box; transform-origin: left center;
      transform: scaleX(var(--oc-lab-respiration, 0.1111111111));
      --cr-tween: transform 650ms cubic-bezier(.2,.7,.25,1);
    }
    .cr-still .oc-lab-respiration { --cr-tween: none; }
    @media (prefers-reduced-motion: reduce) {
      .oc-lab-respiration { --cr-tween: none; }
    }
  `,
  build({ h, s, frame, art, rect, text, label, line, dot }) {
    const id = "carbon-lab";
    const biomass = 10;
    const max = 100;
    const x = 70;
    const scale = 12.6;
    const mark = { "data-cr-chart-mark": "" };
    const respirationBar = rect(x + biomass * scale, 188, (max - biomass) * scale, 75,
      "amber oc-lab-respiration", 0, mark);
    const plot = s("g", { "data-cr-chart": "carbon-partition" },
      rect(x, 188, max * scale, 75, "plate"),
      ...[0, 20, 40, 60, 80, 100].flatMap(value => {
        const tick = x + value * scale;
        return [
          line(`M${tick} 172V282`, "rule oc-lab-grid"),
          label(tick, 314, String(value), "label fog", "middle"),
        ];
      }),
      rect(x, 188, biomass * scale, 75, "mint", 0, mark),
      respirationBar,
      line(`M${x} 282H${x + max * scale}`, "rule"));

    const graphic = art(
      "Stacked carbon budget on a fixed scale from zero to 100. The mint segment is the same 10 units of new biomass at either yield. The amber segment is carbon released by respiration.",
      [
        dot(80, 70, 9, "mint"),
        text(102, 80, "New biomass", "mint oc-lab-key"),
        dot(410, 70, 9, "amber"),
        text(432, 80, "Respiration", "amber oc-lab-key"),
        label(70, 148, "TOTAL DEMAND  /  THE TWO SEGMENTS ADDED TOGETHER", "label fog"),
        plot,
        label(700, 358, "CARBON UNITS", "label fog", "middle"),
        text(70, 423, "A lower yield means more carbon goes to respiration for the same new biomass.",
          "fog oc-lab-note"),
      ]);

    const high = h("button", { type: "button", "aria-pressed": "true" }, "50%");
    const low = h("button", { type: "button", "aria-pressed": "false" }, "10%");
    const status = h("p", { class: "oc-lab-status", role: "status", "aria-atomic": "true" });
    const controls = h("div", {},
      h("div", { class: "oc-lab-yield", role: "group", "aria-label": "Growth yield" },
        h("span", { "aria-hidden": "true" }, "Growth yield"), high, low),
      status);

    function setYield(yieldFraction) {
      const demand = biomass / yieldFraction;
      const respiration = demand - biomass;
      respirationBar.style.setProperty("--oc-lab-respiration", respiration / (max - biomass));
      high.setAttribute("aria-pressed", String(yieldFraction === 0.5));
      low.setAttribute("aria-pressed", String(yieldFraction === 0.1));
      const summary = `${demand} demand · ${biomass} biomass · ${respiration} respiration`;
      if (status.textContent !== summary) status.textContent = summary;
    }

    const slide = frame({
      id, tag: "Carbon budget lab", group: "The carbon split",
      title: "Same growth. Different carbon bill.",
      lead: "Make 10 new units of bacterial biomass. How much carbon does it take at each yield?",
      graphic, controls, source: "PDF p. 8 · Synthetic example, not a population forecast",
      steps: ["Compare at 10% yield"],
      onStep: n => setYield(n === 0 ? 0.5 : 0.1),
    });
    high.addEventListener("click", () => {
      if (slide.steps()[0] !== 0) window.CracktroDeck.deck().step(-1);
    });
    low.addEventListener("click", () => {
      if (slide.steps()[0] !== 1) window.CracktroDeck.deck().step(1);
    });
    return slide;
  },
});
