window.CracktroDeck.slide({
  id: "close",
  scope: true,
  css: `
    .parcel-boundary { stroke: var(--cyan, #78d9f6); stroke-width: 2.5; stroke-dasharray: 10 8; }
    .ocean svg path.ledger-route { stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; fill: none; }
    .ledger-route.mint { stroke: var(--mint, #80ebbd); }
    .ledger-route.amber { stroke: var(--amber, #ffc185); }
    .ocean svg .ledger-reading.big { font-size: 32px; }
  `,
  build({ s, frame, art, rect, text, label, line, reveal }) {
    const graphic = art(
      "One organic carbon ledger for a defined water parcel. Production within the parcel and imports add to its organic carbon stock. Respiration converts organic carbon to inorganic carbon; export and burial remove organic carbon from the defined stock. The presenter reveal outlines the parcel and shows the budget readout: storage change equals inputs minus outputs when all terms use the same boundary, time window and units. Storage change is zero when the stock does not change over that window.",
      [
        rect(30, 21, 1340, 426, "plate", 28),
        reveal(1, [
          s("g", { "data-boundary": "organic-carbon-parcel" }, [
            rect(344, 78, 645, 213, "ink parcel-boundary", 26),
            label(370, 65, "ONE BOUNDARY · ONE TIME WINDOW · ONE SET OF UNITS", "cyan"),
          ]),
        ]),
        s("g", { "data-ledger": "inputs" }, [
          label(82, 122, "INPUT FROM OUTSIDE", "mint"),
          text(82, 165, "Imports", "big mint ledger-reading"),
          line("M214 155H493 M480 145L494 155L480 165", "ledger-route mint"),
          label(378, 253, "INPUT WITHIN PARCEL", "mint"),
          text(698, 267, "Production", "mint", "middle"),
          line("M698 237V208 M689 218L698 207L707 218", "ledger-route mint"),
        ]),
        s("g", { "data-ledger": "stock" }, [
          rect(512, 122, 318, 83, "plate", 14),
          text(671, 173, "Organic carbon stock", "big fog ledger-reading", "middle"),
        ]),
        s("g", { "data-ledger": "outputs" }, [
          label(1088, 94, "OUTPUTS", "amber"),
          line("M830 150H1060 M1047 140L1061 150L1047 160 M886 150V202H1060 M1047 192L1061 202L1047 212 M886 202V254H1060 M1047 244L1061 254L1047 264", "ledger-route amber"),
          text(1088, 158, "Respiration", "big amber ledger-reading"),
          text(1088, 210, "Export", "big amber ledger-reading"),
          text(1088, 262, "Burial", "big amber ledger-reading"),
        ]),
        reveal(1, [
          s("g", { "data-ledger": "storage-change" }, [
            line("M81 321H1318", "rule"),
            label(83, 355, "ACCOUNTING EXTENSION", "cyan"),
            text(83, 408, "Storage change = inputs − outputs", "big fog"),
            text(1001, 408, "Zero if the stock is steady", "fog"),
          ]),
        ]),
      ],
    );
    return frame({
      id: "close",
      tag: "03 / Make the terms comparable",
      title: "Close the boundary before the budget",
      lead: "Before comparing a carbon budget, match the boundary, time window, and units.",
      graphic,
      source: "Duarte 2010 · PDF pp. 49, 60",
      steps: ["Set the boundary and balance the ledger: any net gain or loss changes the stock."],
      group: "Close the ledger",
    });
  },
});
