window.CracktroDeck.slide({
  id: "filter",
  scope: true,
  css: `
    .phase-box { stroke: var(--fog, #b5c7d4); stroke-width: 2; stroke-dasharray: 9 10; }
    .ocean svg path.detour { stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; fill: none; }
    .detour.cyan { stroke: var(--cyan, #78d9f6); }
    .detour.mint { stroke: var(--mint, #80ebbd); }
    .detour.amber { stroke: var(--amber, #ffc185); }
    .ocean svg .filter-reading.big { font-size: 29px; }
  `,
  build({ s, frame, art, rect, text, label, line, dot, flow, reveal }) {
    const graphic = art(
      "Simplified diagram of a particulate-only snapshot, not a physical barrier or a method used by all measurements. A dashed boundary includes phytoplankton, other particles and new bacterial biomass, which can still be counted. On reveal, some carbon leaves particles as dissolved organic carbon. Microbes take it up and may produce bacterial biomass inside the counted phase or return it to dissolved inorganic carbon in the water. The return may be direct through bacterial respiration or indirect through consumers that later respire. A tally of particles alone may miss the dissolved detour.",
      [
        rect(30, 21, 1340, 426, "plate", 28),
        s("g", { "data-boundary": "particulate-phase" }, [
          rect(72, 81, 1256, 134, "ink phase-box", 20),
          label(73, 62, "PARTICULATE PHASE · INCLUDED IN THIS SNAPSHOT", "fog"),
          dot(113, 149, 12, "cyan"),
          text(142, 157, "Phytoplankton", "big fog filter-reading"),
          dot(516, 149, 9, "fog"),
          text(540, 157, "Other particles", "big fog filter-reading"),
          dot(899, 149, 10, "mint"),
          text(926, 151, "Bacterial biomass", "big mint filter-reading"),
          text(926, 183, "Can still be counted", "fog"),
        ]),
        label(73, 257, "DISSOLVED PHASE · OUTSIDE THIS TALLY", "fog"),
        reveal(1, [
          s("g", { "data-pathway": "dissolved-detour" }, [
            flow("M257 176V292Q257 325 295 325H392"),
            line("M377 315L393 325L377 335", "detour cyan"),
            label(94, 376, "RELEASE TO WATER", "cyan"),
            text(94, 405, "Dissolved organic carbon", "fog"),
            rect(405, 294, 332, 61, "ink", 17),
            text(571, 334, "Microbial processing", "big cyan filter-reading", "middle"),
            flow("M737 307C815 307 810 149 876 149", "mint"),
            line("M862 139L877 149L862 159", "detour mint"),
            flow("M737 331H938", "amber"),
            line("M923 321L939 331L923 341", "detour amber"),
            label(962, 312, "RETURN THROUGH RESPIRATION", "amber"),
            text(962, 346, "Dissolved inorganic carbon", "big amber filter-reading"),
            text(962, 379, "Directly or via consumers", "fog"),
          ]),
        ]),
      ],
    );
    return frame({
      id: "filter",
      tag: "02 / Check what was counted",
      title: "A particle tally misses the detour",
      lead: "A snapshot of particles tells you what is in that phase, not all the forms carbon passed through.",
      graphic,
      source: "Duarte 2010 · PDF pp. 24–26",
      steps: ["Trace dissolved carbon into microbes and back to the water, with some carbon still counted as bacterial biomass."],
      group: "What the sampler misses",
    });
  },
});
