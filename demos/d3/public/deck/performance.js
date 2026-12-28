const heading = "Starting first doesn’t mean staying fastest";
const reveal = "Keep initialization visible. As data grew, Flash led on frame rate; D3 stayed ahead of Protovis.";

window.CracktroDeck.slide({
  id: "performance",
  scope: true,
  css: `
    .perf-board { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:24px 42px; }
    .perf-panel { display:grid; gap:19px; min-height:280px; padding:25px 30px; background:var(--surface);
      border:2px solid var(--rule); border-block-start:8px solid var(--pine); }
    .perf-panel:nth-child(2) { border-block-start-color:var(--rust); }
    .perf-metric { font:750 24px/1.2 var(--mono); letter-spacing:.05em; color:var(--muted); }
    .perf-winner { font:780 74px/1.05 var(--sans); letter-spacing:-.035em; }
    .perf-runner { font:660 30px/1.2 var(--sans); }
    .perf-context { grid-column:1 / -1; display:flex; align-items:center; gap:24px; padding:5px 0; }
    .perf-context span { font:570 27px/1.2 var(--sans); }
    .perf-marker { display:inline-block; vertical-align:.08em; margin-inline-end:12px; color:var(--pine); }
    .perf-fps { color:var(--rust); }
    .cr-still .perf-fps { animation:none; }
  `,
  build: ({ h, stepper, workbench }) => {
    const leader = h("strong", { class: "perf-winner" });
    const peers = h("p", { class: "perf-runner" });
    const visual = h("div", { class: "perf-board" },
      h("section", { class: "perf-panel" },
        h("h3", { class: "perf-metric" }, "01 / INITIALIZATION"),
        h("p", { class: "perf-winner" }, h("span", { class: "perf-marker", "aria-hidden": "true" }, "✓"), "D3 first"),
        h("p", { class: "perf-runner" }, "Ahead of Flash and Protovis")),
      h("section", { class: "perf-panel" },
        h("h3", { class: "perf-metric" }, "02 / FRAME RATE AS DATA GREW"),
        leader,
        peers),
      h("div", { class: "perf-context" },
        h("strong", { class: "perf-metric" }, "TWO WORKLOADS"),
        h("span", {}, "Brush and link a scatterplot matrix · Animate a stacked graph")));
    const el = workbench({
      id: "performance", kicker: "THE 2011 BENCHMARK", title: heading,
      lead: "The paper measured how soon the picture appeared and how often it updated.",
      visual, foot: "2011 tests · Chrome 11 beta · Flash 10.2 · Order only, not a modern ranking",
    });
    return {
      el, group: "benchmark",
      notes: "What: The two measured outcomes stay side by side. D3 initialized first; Flash led on frame rate as data grew, with D3 ahead of Protovis.\nWhy: Time until a view appears and sustained update speed are different measurements.\nWhen: Ask what the audience means by fast, and keep both comparisons tied to the two 2011 workloads.",
      ...stepper(1, { el, describe: [reveal], onStep(step) {
        leader.replaceChildren(step
          ? h("span", { class: "d3-slide-in cr-motion perf-fps", "data-cr-chart-mark": "" }, "Flash first")
          : "Same winner?");
        peers.textContent = step ? "Flash → D3 → Protovis" : "Predict which tool kept up as data grew";
      } }),
    };
  },
});
