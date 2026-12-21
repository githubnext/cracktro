// Same runs, three drawings: one set of minute units morphs between three visualization concepts
window.CracktroDeck.slide({
  id: "feature-visual-concepts",
  css: `
    .ct-vz-board { display: grid; grid-template-columns: 1000px 1fr; gap: 32px; padding: 24px 34px; }
    .ct-vz { position: relative; height: 470px; border: 1px solid #30363d; border-radius: 16px; background: #151b23; overflow: hidden; }
    .ct-vz-plot { position: absolute; left: 20px; top: 44px; width: 960px; height: 410px; }
    .ct-vz-u { position: absolute; left: 0; top: 0; width: 22px; height: 22px; border-radius: 3px; background: #6e7681; transition: transform .8s cubic-bezier(.65, 0, .35, 1), border-radius .8s; transition-delay: calc(var(--r) * 45ms); }
    .ct-vz-u.hot { background: #5fed83; }
    .ct-vz[data-view="bar"] .ct-vz-u { transform: translate(var(--bx), var(--by)); }
    .ct-vz[data-view="dot"] .ct-vz-u { transform: translate(var(--dx), var(--dy)) scale(1.3); border-radius: 50%; }
    .ct-vz[data-view="unit"] .ct-vz-u { transform: translate(var(--ux), var(--uy)) scale(1.6); }
    .ct-vz-l { position: absolute; color: #9198a1; font: 500 18px var(--mono); white-space: nowrap; opacity: 0; transition: opacity .4s; pointer-events: none; }
    .ct-vz-l.hot { color: #bfffd1; }
    .ct-vz-l.big { color: #e6edf3; font: 600 26px var(--mono); }
    .ct-vz-l.rule { width: 0; height: 280px; border-left: 2px dashed #9198a1; }
    .ct-vz-l.gap { height: 0; border-top: 2px solid #bfffd1; }
    .ct-vz[data-view="bar"] .v-bar, .ct-vz[data-view="dot"] .v-dot, .ct-vz[data-view="unit"] .v-unit { opacity: 1; transition-delay: .5s; }
    .ct-vz-cap { position: absolute; left: 24px; top: 16px; }
    .ct-vz-side { display: grid; gap: 14px; align-content: start; }
    .ct-vz-card { display: grid; grid-template-columns: 1fr auto; gap: 4px 16px; padding: 16px 22px; border: 1px solid #30363d; border-radius: 14px; background: #151b23; opacity: .4; transition: opacity .4s, border-color .4s; }
    .ct-vz-card.cur { opacity: 1; border-color: #5fed83; }
    .ct-vz-card b { color: #f0f6fc; font: 700 26px var(--display); }
    .ct-vz-card code { align-self: center; color: #8cf2a6; font: 500 18px var(--mono); }
    .ct-vz-card span { grid-column: 1 / -1; color: #c9d1d9; font-size: 22px; }
    .ct-vz-side .ct-code { margin: 0; padding: 16px 20px; font-size: 18px; }
    .ct .ct-vz-side .ct-code.cr-reveal-item.cr-reveal-future { display: none; }
    .ct-vz-side.rec .ct-vz-card { padding: 10px 22px; }
    .ct-vz-side.rec .ct-vz-card span, .ct-vz-side.rec .ct-data-note { display: none; }
    @media (prefers-reduced-motion: reduce) { .ct-vz-u, .ct-vz-l, .ct-vz-card { transition: none; } }
  `,
  build: ({ h, current, runDurations, runTable, head, em, card, at, steps }) => {
    const values = runDurations;
    const total = values.reduce((a, b) => a + b, 0);
    const slow = values.length - 1;
    const x = CracktroPlot.linear([0, 16], [60, 920]);
    const median = x.reference(5.5);
    const next = x.reference(values[slow - 1]);
    const longest = x.reference(values[slow]);
    const units = [];
    let n = 0;
    values.forEach((value, r) => {
      const tie = values.indexOf(value) !== r ? 1 : values.lastIndexOf(value) !== r ? -1 : 0;
      for (let k = 0; k < value; k++, n++) {
        const cx = 70 + r * 112;
        const pos = { bx: cx - 11, by: 370 - (k + 1) * 24 + 2, dx: x.position(value) - 11, dy: 210 + tie * 20 - 11, ux: 194 + (n % 13) * 44 + 11, uy: 70 + Math.floor(n / 13) * 44 + 11 };
        units.push(h("i", { class: `ct-vz-u${r === slow ? " hot" : ""}`, "data-cr-chart-mark": "", "--r": r, ...Object.fromEntries(Object.entries(pos).map(([key, v]) => [`--${key}`, `${v}px`])) }));
      }
    });
    const label = (views, style, text, extra = "") => h("span", { class: `ct-vz-l ${views.split(" ").map(v => `v-${v}`).join(" ")} ${extra}`, style }, text);
    const labels = [
      ...values.map((value, r) => label("bar", { left: `${70 + r * 112}px`, top: `${370 - value * 24 - 28}px`, transform: "translateX(-50%)" }, String(value), r === slow ? "hot" : "")),
      ...values.map((_, r) => label("bar", { left: `${70 + r * 112}px`, top: "380px", transform: "translateX(-50%)" }, `R${r + 1}`)),
      ...x.ticks(4).map(({ value, position }) => label("dot", { left: `${position}px`, top: "380px", transform: "translateX(-50%)" }, value === 16 ? "16 MIN" : `${value}`)),
      label("dot", { left: `${median.position}px`, top: "70px" }, "", "rule"),
      label("dot", { left: `${median.position + 10}px`, top: "70px" }, `${median.value} MIN · MEDIAN`),
      label("dot", { left: `${next.position + 18}px`, top: "250px", width: `${longest.position - next.position - 36}px` }, "", "gap"),
      label("dot", { left: `${(next.position + longest.position) / 2}px`, top: "262px", transform: "translateX(-50%)" }, `${longest.value - next.value}-MINUTE GAP`, "hot"),
      label("unit", { left: "194px", top: "262px" }, `${values[slow]} of ${total} minutes · ${Math.round((values[slow] / total) * 100)}% of all run time`, "big hot"),
      label("unit", { left: "194px", top: "306px" }, "■ = 1 minute · one run of eight"),
    ];
    const view = h("div", { class: "ct-vz", role: "img", "data-cr-chart": "", "data-view": "bar" }, h("div", { class: "ct-demo-label ct-vz-cap" }, "Illustrative · eight runs, minutes"), h("div", { class: "ct-vz-plot", "aria-hidden": "true" }, units, labels));
    const concepts = [
      ["bar", "Comparison", "bar-chart", "Which run is slow? R8 is the tallest bar."],
      ["dot", "Distribution", "strip-plot", "How far from the rest? Six minutes past the next run."],
      ["unit", "Part-to-whole", "unit-chart", "What does it cost? A quarter of all run time."],
    ];
    const cards = concepts.map(([, intent, technique, text]) => h("div", { class: "ct-vz-card" }, h("b", {}, intent), h("code", {}, technique), h("span", {}, text)));
    const record = at(
      3,
      h(
        "pre",
        { class: "ct-code" },
        h("i", {}, "# slides/<id>.md"),
        "\n#### Visualization\nslide-type: data\nanalytical-intent: comparison, distribution,\n  part-to-whole\nnarrative-pattern: transformation\ntechniques: ",
        h("b", {}, "bar-chart, strip-plot, unit-chart"),
        "\ncomposition: sequential\nanimation: morph"
      )
    );
    const side = h("div", { class: "ct-vz-side" }, cards, record, h("p", { class: "ct-data-note" }, "Illustrative data; not a measured result."));
    const el = h(
      "section",
      { class: "slide ct features" },
      head("Features · visualization", ["Same runs, ", em("three drawings")], "One synthetic dataset, three materially different concepts. Each answers a different question; press → to morph."),
      h("div", { class: "ct-demo ct-vz-board" }, view, side)
    );
    const aria = {
      bar: `Illustrative bar chart built from one square per minute: eight runs of ${values.join(", ")} minutes; run 8 is the tallest.`,
      dot: "Illustrative strip plot of the same eight runs on a zero to 16 minute axis: seven runs sit between 3 and 8 minutes around a 5.5 minute median; run 8 sits alone at 14, six minutes past the next.",
      unit: `Illustrative unit chart of the same runs: ${total} squares, one per minute; the slowest run's ${values[slow]} squares are ${Math.round((values[slow] / total) * 100)}% of all run time.`,
    };
    const paint = () => {
      const step = Number(el.dataset.step);
      const current = concepts[Math.min(step, 2)][0];
      view.setAttribute("data-view", current);
      view.setAttribute("aria-label", aria[current]);
      cards.forEach((card, i) => card.classList.toggle("cur", i === Math.min(step, 2) || step === 3));
      side.classList.toggle("rec", step === 3);
    };
    const st = steps(el, 3, { onStep: paint });
    return {
      id: "feature-visual-concepts",
      group: "features",
      reading: { blocks: [
        { type: "text", text: `Bars compare each duration from zero. A strip plot groups the shorter runs and shows the six-minute gap to run 8. A unit chart shows run 8 accounts for ${values[slow]} of ${total} minutes, about ${Math.round(values[slow] / total * 100)}% of the total.` },
        runTable,
      ] },
      notes:
        "What: The same eight synthetic runs morph through three visualization concepts: a bar chart for comparison, a strip plot for distribution and a unit chart for part-to-whole.\nWhy: Each encoding answers a different question, so explore several materially different concepts and pick the one that carries your takeaway; a new palette is not a new concept. None of these values is measured.\nWhen: Ask the skill for a data slide; it records the concepts in the story dossier and the shipped choice in the slide's Visualization field (visual-language.md).",
      el,
      enter(dir) {
        st.enter(dir);
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
