window.CracktroDeck.slide({
  id: "contention",
  experience: { soundtrack: false },
  build({ h, art, text, mono, rect, path, at, draw, see, range, frame }) {
    const strategies = ["Odyssey", "Laissez-faire", "Blind optimism"];
    const drops = [1018, 2249, 5320];
    const fidelity = ["0.25", "0.39", "0.80"];
    const colors = ["teal", "orange", "ink"];
    const count = new Intl.NumberFormat("en-US");
    const segments = [3, 1, 1, 1, 1, 1, 1, 4, 2];
    const unit = 57;
    let trace = "M459 20";
    segments.forEach((minutes, i) => {
      if (i) trace += `V${i % 2 ? 52 : 20}`;
      trace += `h${minutes * unit}`;
    });
    const route = art("The exact synthetic schedule was 120 and 40 kilobytes per second, alternating for 3, 1, 1, 1, 1, 1, 1, 4, and 2 minutes.", [
      rect(0, 4, 1440, 68, "mint", 9),
      mono(18, 30, "15-MINUTE SYNTHETIC URBAN TRACE"), mono(18, 55, "3 APPS ON ONE EMULATED LINK"),
      mono(439, 25, "120", "end"), mono(439, 58, "40", "end"),
      mono(1333, 39, "KB/s"), path(trace, "teal-line", { style: { strokeWidth: 6 } }),
    ], {}, "0 0 1440 76");
    const plot = art("Video frame drops compare three strategies; bar widths start at zero and use the same scale.", [
      mono(9, 34, "VIDEO FRAMES DROPPED"), mono(1020, 34, "VIDEO FIDELITY", "end"),
      path("M245 51v311h546", "thin"),
      [0, 2000, 4000, 6000].map((tick, i) => at(245 + i * 182, 0,
        path("M0 51v311", "thin dash"), mono(0, 390, count.format(tick), "middle"))),
      strategies.map((strategy, i) => {
        const y = 97 + i * 105;
        const width = 546 * drops[i] / 6000;
        return [
          text(9, y + 13, strategy), rect(245, y - 28, 546, 52, "cream", 5),
          see(1, [
            rect(245, y - 28, width, 52, `${colors[i]} drop-bar`, 3, { "data-cr-chart-mark": "" }),
            text(260 + width, y + 12, count.format(drops[i]), "number"),
            text(1019, y + 12, fidelity[i], "number", "end"),
          ]),
        ];
      }),
    ], { "data-cr-chart": "video-drops", "data-ody-summary": "Video frame drops: Odyssey 1,018; laissez-faire 2,249; blind optimism 5,320. Video fidelity in that order was 0.25, 0.39 and 0.80. Trial means." }, "0 0 1030 406");
    const other = [
      ["Web · seconds", "0.54", "0.95", "1.20"],
      ["Web · fidelity", "0.47", "0.93", "1.00"],
      ["Speech · seconds", "1.00", "1.21", "1.26"],
    ];
    const visual = h("div", { class: "ody-contest" }, route, plot,
      h("aside", { class: "ody-ledger", "aria-label": "Concurrent workload tradeoffs" },
        h("div", range(0, 0),
          h("h3", {}, "Capacity isn’t a share"),
          h("p", {}, "Laissez-faire: apps adapt independently. Blind optimism: apps hear the nominal link rate.")),
        h("div", range(1, 1),
          h("h3", {}, "Fewer misses, softer pictures"),
          h("p", {}, "Odyssey used lower video and Web fidelity. Its Web mean was 0.54 s, above the 0.4 s goal.")),
        h("div", range(2, Infinity),
          h("h3", {}, "Web and speech"),
          h("table", { "aria-label": "Measured means: Odyssey, laissez-faire, blind optimism" },
            h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Mean"),
              ["Ody.", "L-F", "Blind"].map((label, i) => h("th", { scope: "col", title: strategies[i] }, label)))),
            h("tbody", {}, other.map(([name, ...values]) =>
              h("tr", {}, h("th", { scope: "row" }, name), values.map(value => h("td", {}, value)))))),
          h("p", { class: "ody-ledger-warning" }, "Web still missed 0.4 s."))));
    return frame("The shared link", "06 / Three apps at once", "Coordination keeps more frames on time",
      "With three apps competing, shared estimates reduced video drops by choosing lower fidelity.", visual,
      "Authors’ measured means · five trials per condition · fidelity scales are application-specific", 2);
  },
});
