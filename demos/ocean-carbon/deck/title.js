window.CracktroDeck.slide({
  id: "title",
  scope: true,
  css: `
    .ocean svg path.network-edge { stroke-width: 13; stroke-linecap: round; fill: none; }
    .network-edge.mint { stroke: var(--mint, #80ebbd); }
    .network-edge.cyan { stroke: var(--cyan, #78d9f6); }
    .network-edge.amber { stroke: var(--amber, #ffc185); }
    .network-guide { opacity: .44; stroke-dasharray: 4 9; }
    .network-ring { fill: none; stroke: var(--cyan, #78d9f6); stroke-width: 2; }
  `,
  build({ s, frame, art, rect, text, label, line, dot }) {
    const graphic = art(
      "A schematic branching network. An incoming thread of dissolved organic carbon enters a circular bacterial processing hub. One mint branch ends in a cluster representing new biomass. A second amber branch opens into separate dots representing carbon returned to the water. The branch shapes are not quantities. If two communities build the same biomass, must they take up the same amount of carbon?",
      [
        rect(30, 21, 1340, 426, "plate", 28),
        s("g", { "data-visual": "carbon-network", "aria-hidden": "true" }, [
          line("M80 234H1315 M639 62V401", "rule network-guide"),
          line("M139 234H557", "network-edge cyan"),
          line("M715 208C829 208 856 118 977 118H1124 M984 118Q1039 118 1064 87H1124 M984 118Q1039 118 1064 149H1124", "network-edge mint"),
          line("M715 260C829 260 856 350 977 350H1124 M984 350Q1039 350 1064 319H1124 M984 350Q1039 350 1064 381H1124", "network-edge amber"),
          dot(639, 234, 84, "ink"),
          dot(639, 234, 84, "network-ring"),
          dot(639, 234, 67, "network-ring network-guide"),
          dot(139, 234, 15, "cyan"),
          dot(1124, 87, 12, "mint"),
          dot(1124, 118, 12, "mint"),
          dot(1124, 149, 12, "mint"),
          dot(1124, 319, 12, "amber"),
          dot(1124, 350, 12, "amber"),
          dot(1124, 381, 12, "amber"),
          dot(1160, 338, 6, "amber"),
          dot(1177, 365, 4, "amber"),
          label(139, 196, "DISSOLVED ORGANIC CARBON", "cyan"),
          label(639, 240, "BACTERIA", "fog", "middle"),
          text(1166, 125, "New biomass", "mint"),
          text(1140, 420, "Back to the water", "amber", "middle"),
          label(75, 414, "PATHWAYS, NOT PROPORTIONS", "fog"),
        ]),
      ],
    );
    return frame({
      id: "title",
      tag: "Field notes / 2010",
      title: "The Hidden Carbon Bill",
      lead: "If two bacterial communities build the same biomass, do they take up the same amount of carbon?",
      graphic,
      source: "Duarte 2010 · PDF pp. 8–9",
      group: "Dive in",
      cover: true,
    });
  },
});
