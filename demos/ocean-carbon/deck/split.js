window.CracktroDeck.slide({
  id: "split",
  scope: true,
  css: `
    .ocean svg path.split-route { stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; fill: none; }
    .split-route.cyan { stroke: var(--cyan, #78d9f6); }
    .split-route.mint { stroke: var(--mint, #80ebbd); }
    .split-route.amber { stroke: var(--amber, #ffc185); }
    .ocean svg .split-reading.big { font-size: 32px; }
  `,
  build({ s, frame, art, rect, text, label, line, dot, reveal }) {
    const graphic = art(
      "Dissolved organic carbon, or DOC, is taken up by bacteria. The upper mint route shows carbon incorporated into new bacterial biomass, which can feed grazers. The presenter reveal adds a lower amber route: through respiration, bacteria return carbon to the water as dissolved inorganic carbon, or DIC, not directly to the air. Route widths do not indicate amounts.",
      [
        rect(30, 21, 1340, 426, "plate", 28),
        s("g", { "data-pool": "doc" }, [
          label(76, 131, "BACTERIAL FOOD", "cyan"),
          text(76, 197, "DOC", "big cyan"),
          text(76, 228, "Dissolved organic carbon", "fog"),
        ]),
        line("M324 207H407 M392 196L408 207L392 218", "split-route cyan"),
        s("g", { "data-process": "uptake" }, [
          rect(420, 153, 222, 108, "ink", 28),
          dot(457, 207, 9, "cyan"),
          text(485, 216, "Bacteria", "big fog split-reading"),
        ]),
        s("g", { "data-pathway": "biomass" }, [
          line("M642 193C719 193 715 120 798 120H844 M829 109L845 120L829 131", "split-route mint"),
          dot(866, 120, 9, "mint"),
          label(897, 95, "GROWTH · ORGANIC CARBON", "mint"),
          text(897, 134, "New bacterial biomass", "big mint split-reading"),
          text(897, 167, "Can feed grazers", "fog"),
        ]),
        reveal(1, [
          s("g", { "data-pathway": "respiration" }, [
            line("M642 221C719 221 715 328 798 328H844 M829 317L845 328L829 339", "split-route amber"),
            dot(866, 328, 9, "amber"),
            label(897, 303, "RESPIRATION · INORGANIC CARBON", "amber"),
            text(897, 342, "Dissolved inorganic carbon", "big amber split-reading"),
            text(897, 375, "DIC stays in the water at this step", "fog"),
          ]),
        ]),
      ],
    );
    return frame({
      id: "split",
      tag: "01 / Follow the carbon",
      title: "Carbon has two exits",
      lead: "Bacteria take up dissolved organic carbon (DOC). Some of that carbon becomes new cells.",
      graphic,
      source: "Duarte 2010 · PDF pp. 8–9",
      steps: ["Trace respiration: carbon returns to the water as dissolved inorganic carbon."],
      group: "The carbon split",
    });
  },
});
