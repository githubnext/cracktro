// One slow run stands out
window.CracktroDeck.slide({
  id: "feature-data-story",
  css: `
    .ct-data-board { display: grid; grid-template-columns: 1.25fr 1fr; gap: 32px; padding: 34px; }
    .ct-chart { min-height: 480px; display: grid; grid-template-rows: auto 1fr auto; gap: 20px; padding: 24px; border: 1px solid #30363d; border-radius: 16px; background: #151b23; }
    .ct-chart-plot { display: grid; grid-template-columns: 36px 1fr; gap: 14px; min-height: 340px; padding-top: 30px; }
    .ct-chart-y { display: flex; flex-direction: column; justify-content: space-between; color: #9198a1; font: 500 18px var(--mono); text-align: right; }
    .ct-chart-bars { position: relative; display: flex; align-items: end; gap: 16px; border-bottom: 2px solid #8b949e; }
    .ct-chart-bar { position: relative; display: flex; flex: 1; height: 100%; flex-direction: column; justify-content: end; text-align: center; }
    .ct-chart-bar b { color: #c9d1d9; font: 500 18px var(--mono); padding-bottom: 5px; }
    .ct-chart-bar i { display: block; height: var(--h); border-radius: 6px 6px 0 0; background: #6e7681; transform-origin: bottom; }
    .ct-chart-bar.focus i { background: #5fed83; }
    .ct-chart-bar.focus b { color: #bfffd1; }
    @media (prefers-reduced-motion: no-preference) {
      .slide.active.ct-heading-loop .ct-chart-bar i {
        transform: scaleY(var(--bar-progress));
        opacity: var(--bar-progress);
      }
    }
    .ct-chart-line { position: absolute; left: 0; right: 0; border-top: 2px dashed #c9d1d9; pointer-events: none; }
    .ct-chart-line.median { border-color: #9198a1; }
    .ct .ct-chart-line.cr-reveal-item { outline: none; transform: none; }
    .ct .ct-chart-line.cr-reveal-item.cr-reveal-future { opacity: 0; }
    .ct-chart-line span { position: absolute; right: 0; bottom: 5px; padding: 2px 6px; background: #151b23; color: #e6edf3; font: 500 17px var(--mono); }
    .ct-chart-line.target span { right: auto; left: 0; }
    .ct-chart-axis { display: flex; justify-content: space-between; color: #9198a1; font: 500 18px var(--mono); }
    .ct-data-details { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-content: start; }
    .ct-data-metric { padding: 24px; border: 1px solid #30363d; border-radius: 16px; background: #151b23; }
    .ct-data-metric strong { display: block; margin: 14px 0 8px; color: #bfffd1; font: 700 50px/1 var(--display); }
    .ct-data-metric p { margin: 0; color: #c9d1d9; font-size: 23px; }
  `,
  build: ({ h, runDurations, runTable, head, em, at, steps, entryGraph }) => {
    const values = runDurations;
    const y = CracktroPlot.linear([0, 16], [0, 100]);
    const signals = {};
    const bars = values.map((value, i) => {
      const cue = `bar-${i}`;
      signals[cue] = { delay: i * 55, duration: 650, bezier: [0, 0, .58, 1] };
      return h(
        "span",
        { class: `ct-chart-bar${i === values.length - 1 ? " outlier" : ""}`, "--h": `${y.position(value)}%`, "--bar-progress": `var(--${cue}, 0)` },
        h("b", {}, String(value)),
        h("i", { "data-cr-chart-mark": "" })
      );
    });
    const line = (kind, { value, position }, label) =>
      h("div", { class: `ct-chart-line ${kind}`, style: { bottom: `${position}%` } }, h("span", {}, `${value} MIN · ${label}`));
    const chart = h(
      "div",
      { class: "ct-chart", role: "img", "data-cr-chart": "" },
      h("div", { class: "ct-demo-label" }, "SYNTHETIC · run time in minutes"),
      h(
        "div",
        { class: "ct-chart-plot", "aria-hidden": "true" },
        h(
          "div",
          { class: "ct-chart-y" },
          y.ticks(4).reverse().map(({ value }) => h("span", {}, String(value)))
        ),
        h("div", { class: "ct-chart-bars" }, bars, at(1, line("target", y.reference(8), "EXAMPLE GUIDE")), at(2, line("median", y.reference(5.5), "MEDIAN")))
      ),
      h("div", { class: "ct-chart-axis", "aria-hidden": "true" }, h("span", {}, "RUN 1"), h("span", {}, "RUN 8"))
    );
    const el = h(
      "section",
      { class: "slide ct features" },
      head("Features · data story", ["One slow run ", em("stands out")], "Eight fictional runs; press → to build the comparison."),
      h(
        "div",
        { class: "ct-demo ct-data-board" },
        chart,
        h(
          "div",
          { class: "ct-data-details" },
          at(0, h("div", { class: "ct-data-metric" }, h("div", { class: "ct-demo-label" }, "Sample"), h("strong", {}, "8 runs"), h("p", {}, "synthetic durations"))),
          at(1, h("div", { class: "ct-data-metric" }, h("div", { class: "ct-demo-label" }, "Example guide"), h("strong", {}, "8 min"), h("p", {}, "fictional reference"))),
          at(2, h("div", { class: "ct-data-metric" }, h("div", { class: "ct-demo-label" }, "Median"), h("strong", {}, "5.5 min"), h("p", {}, "half above, half below"))),
          at(3, h("div", { class: "ct-data-metric" }, h("div", { class: "ct-demo-label" }, "Longest run"), h("strong", {}, "14 min"), h("p", {}, "6 min above the guide"))),
          h("p", { class: "ct-data-note" }, "Illustrative data and reference; not a measured result.")
        )
      )
    );
    const paint = () => {
      const step = Number(el.dataset.step);
      bars[bars.length - 1].classList.toggle("focus", step >= 3);
      chart.setAttribute(
        "aria-label",
        `Illustrative bar chart of eight run durations in minutes, on a zero to 16 minute scale: ${values.join(", ")}.${step >= 1 ? " The fictional reference is 8 minutes." : ""}${step >= 2 ? " The median is 5.5 minutes." : ""}${step >= 3 ? " The longest run is 14 minutes, 6 above the reference." : ""}`
      );
    };
    const st = steps(el, 3, { onStep: paint });
    return {
      id: "feature-data-story",
      group: "features",
      reading: { blocks: [
        { type: "text", text: "Which run exceeds the eight-minute guide? In this fictional example, only run 8 does. It takes 14 minutes, six more than the guide. Run 7 meets the guide exactly." },
        { type: "text", text: "To build this comparison in your deck, start all bars at zero. Add a line for the guide, then one for the median. Here the two middle durations are 5 and 6 minutes, so the median is 5.5 minutes. Finally, highlight run 8 and label the six-minute difference." },
        runTable,
      ] },
      notes:
        "What: Eight synthetic run durations share a zero baseline. Reveal a fictional eight-minute guide, the 5.5-minute median, and the 14-minute outlier.\nWhy: The reference and summary make the comparison legible; the highlighted run is six minutes above the example guide. None of these values is measured.\nWhen: Step through the layers with the right arrow, then adapt the pattern to sourced data and a real question.",
      el,
      graph: entryGraph(el, signals),
      enter(dir) {
        st.enter(dir);
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
